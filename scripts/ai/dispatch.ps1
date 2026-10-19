<#
.SYNOPSIS
    Role-based dispatcher that sends a prompt to local Claude personal, OpenAI Codex or Antigravity CLIs.
.DESCRIPTION
    Tries the routes listed for -Role in routes.json in order, records usage-limit cooldowns in a quota
    ledger, rejects reviewers from the author's model family and, with -DualAudit, runs two read-only
    audits from two different families one after the other. Prints one JSON result matching
    result.schema.json on stdout; progress goes to stderr.
#>

[CmdletBinding(DefaultParameterSetName = 'File')]
param(
    [Parameter(Mandatory = $true)]
    [string]$Role,

    [Parameter(Mandatory = $true, ParameterSetName = 'Inline')]
    [string]$Prompt,

    [Parameter(Mandatory = $true, ParameterSetName = 'File')]
    [string]$PromptFile,

    [string]$WorkDir,

    [ValidateSet('read', 'write')]
    [string]$Access = 'read',

    [ValidateSet('anthropic', 'openai', 'google')]
    [string]$AuthorFamily,

    [string]$LedgerPath,

    [switch]$Reserve,

    [switch]$DualAudit,

    [string]$ForceRoute,

    [switch]$SimulateLimit,

    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$routesPath = Join-Path $PSScriptRoot 'routes.json'
$schemaPath = Join-Path $PSScriptRoot 'result.schema.json'
if (-not $WorkDir) { $WorkDir = $repoRoot }
if (-not $LedgerPath) { $LedgerPath = Join-Path $repoRoot '.planning\quota-ledger.json' }
$LedgerPath = [System.IO.Path]::GetFullPath($LedgerPath, (Get-Location).Path)
$WorkDir = (Resolve-Path $WorkDir).Path

$reviewRoles = @('review', 'review-of-gpt')
$reserveSuffix = '!reserve'
$defaultEffort = 'medium'
$defaultCooldown = [timespan]::FromHours(1)
$weeklyCapCooldown = [timespan]::FromDays(3)
$maxAgyPromptChars = 24000
$maxErrorExcerptChars = 2000
$auditSlotCount = 2
$exitOk = 0
$exitRoutesExhausted = 2
$exitWriteStopped = 3
$exitAuditIncomplete = 4
$claudePersonalConfigDir = Join-Path $HOME '.claude_personal'
$agyExe = if ($env:DISPATCH_AGY_EXE) { $env:DISPATCH_AGY_EXE } else { Join-Path $env:LOCALAPPDATA 'agy\bin\agy.exe' }
$claudeExe = if ($env:DISPATCH_CLAUDE_EXE) { $env:DISPATCH_CLAUDE_EXE } else { 'claude' }
$codexExe = if ($env:DISPATCH_CODEX_EXE) { $env:DISPATCH_CODEX_EXE } else { 'codex' }
$limitPatternByProvider = @{
    'agy'             = 'RESOURCE_EXHAUSTED|\b429\b|quota (?:exceeded|exhausted)|rate limit(?:ed| exceeded)'
    'claude-personal' = 'usage limit reached|rate_limit_error|\b429\b|hit your (?:(?:usage|session) )?limit|limit will reset'
    'codex'           = 'usage limit|rate limit (?:reached|exceeded)|\b429\b|Too Many Requests'
}

function Write-DispatchLog {
    param([string]$Message)
    [Console]::Error.WriteLine("[dispatch] $Message")
}

if ($PSCmdlet.ParameterSetName -eq 'File') {
    if (-not (Test-Path $PromptFile)) { throw "Prompt file not found at: $PromptFile" }
    $Prompt = Get-Content $PromptFile -Raw
}
if ([string]::IsNullOrWhiteSpace($Prompt)) { throw 'Prompt is empty.' }

$isReviewTask = $DualAudit -or ($reviewRoles -contains $Role)
if ($isReviewTask -and $Access -eq 'write') {
    throw "Role '$Role' is a review task and must run with -Access read."
}
if ($isReviewTask -and -not $AuthorFamily) {
    throw "Role '$Role' is a review task and requires -AuthorFamily (anthropic|openai|google)."
}

$ledger = @{}
if (Test-Path $LedgerPath) {
    try {
        $storedLedger = Get-Content $LedgerPath -Raw | ConvertFrom-Json -AsHashtable
        if ($storedLedger) { $ledger = $storedLedger }
    } catch {
        Write-DispatchLog "Could not parse quota ledger at $LedgerPath; starting with an empty ledger."
    }
}

function Set-Cooldown {
    param([string]$Pool, [string]$Reason)
    $duration = if ($Pool -eq 'argon') { $weeklyCapCooldown } else { $defaultCooldown }
    $until = (Get-Date).Add($duration)
    $ledger[$Pool] = @{ cooldown_until = $until.ToString('o'); last_error = $Reason }
    $ledgerDir = Split-Path -Parent $LedgerPath
    if (-not (Test-Path $ledgerDir)) { New-Item -ItemType Directory -Path $ledgerDir -Force | Out-Null }
    $ledger | ConvertTo-Json -Depth 5 | Set-Content -Path $LedgerPath -Encoding utf8
    Write-DispatchLog "Pool '$Pool' hit a usage limit; cooling down until $($until.ToString('o'))."
}

function Find-CooldownUntil {
    param([string]$Pool)
    $entry = $ledger[$Pool]
    if (-not $entry -or -not $entry.cooldown_until) { return $null }
    $until = [datetime]$entry.cooldown_until
    if ($until -gt (Get-Date)) { return $until }
    return $null
}

function Get-RouteInfo {
    param([string]$RouteItem)
    $isReserve = $RouteItem.EndsWith($reserveSuffix)
    $route = if ($isReserve) { $RouteItem.Substring(0, $RouteItem.Length - $reserveSuffix.Length) } else { $RouteItem }
    $provider, $model, $effort = $route -split ':'
    if (-not $effort) { $effort = $defaultEffort }
    $family, $pool = switch ($provider) {
        'claude-personal' { 'anthropic', 'claude-personal' }
        'codex' { 'openai', 'codex' }
        'agy' {
            if ($model -like 'claude-*') { 'anthropic', 'agy-claude' }
            elseif ($model -like 'gemini-*argon*') { 'google', 'argon' }
            elseif ($model -like 'gemini-*') { 'google', 'agy-free' }
            elseif ($model -like 'gpt-oss-*') { 'openai', 'agy-free' }
            else { throw "Unknown Antigravity model family in route '$RouteItem'." }
        }
        default { throw "Unknown provider '$provider' in route '$RouteItem'." }
    }
    @{ Route = $route; Provider = $provider; Model = $model; Effort = $effort; IsReserve = $isReserve; Family = $family; Pool = $pool }
}

function Get-RouteCommand {
    param([hashtable]$Info, [string]$AccessMode)
    $isRead = $AccessMode -eq 'read'
    switch ($Info.Provider) {
        'agy' {
            $modeArguments = if ($isRead) { @('--mode', 'plan', '--sandbox') } else { @('--mode', 'accept-edits') }
            return @{
                Exe             = $agyExe
                Arguments       = @('--model', $Info.Model) + $modeArguments + @('--add-dir', $WorkDir)
                IsPromptOnStdin = $false
            }
        }
        'claude-personal' {
            $permissionMode = if ($isRead) { 'plan' } else { 'acceptEdits' }
            return @{
                Exe             = $claudeExe
                Arguments       = @('--print', '--model', $Info.Model, '--effort', $Info.Effort, '--permission-mode', $permissionMode, '--permission-prompts', 'none', '--add-dir', $WorkDir)
                IsPromptOnStdin = $true
            }
        }
        'codex' {
            $sandbox = if ($isRead) { 'read-only' } else { 'workspace-write' }
            return @{
                Exe             = $codexExe
                Arguments       = @('exec', '--model', $Info.Model, '--sandbox', $sandbox, '--cd', $WorkDir, '--config', "model_reasoning_effort=$($Info.Effort)", '--config', 'approval_policy=never', '-')
                IsPromptOnStdin = $true
            }
        }
    }
}

function Format-CommandLine {
    param([hashtable]$Command)
    $parts = @($Command.Exe) + $Command.Arguments | ForEach-Object { if ($_ -match '\s') { "`"$_`"" } else { $_ } }
    $promptPart = if ($Command.IsPromptOnStdin) { '< <prompt on stdin>' } else { '--print <prompt>' }
    "$($parts -join ' ') $promptPart"
}

function Find-WorkTreeFingerprint {
    try {
        if ([System.IO.File]::GetAttributes($WorkDir) -band [System.IO.FileAttributes]::ReparsePoint) { return $null }
        $entries = [System.Collections.Generic.List[string]]::new()
        $pending = [System.Collections.Generic.Stack[System.IO.DirectoryInfo]]::new()
        $pending.Push([System.IO.DirectoryInfo]::new($WorkDir))
        while ($pending.Count -gt 0) {
            foreach ($item in $pending.Pop().EnumerateFileSystemInfos()) {
                if ($item.FullName -eq (Join-Path $WorkDir '.git') -or $item.FullName -eq $LedgerPath) { continue }
                if ($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) { return $null }
                if ($item -is [System.IO.DirectoryInfo]) {
                    $entries.Add("d|$($item.FullName)")
                    $pending.Push($item)
                } else {
                    $stream = [System.IO.File]::Open($item.FullName, 'Open', 'Read', 'Read')
                    try { $hash = [System.Convert]::ToHexString([System.Security.Cryptography.SHA256]::HashData($stream)) }
                    finally { $stream.Dispose() }
                    $entries.Add("f|$($item.FullName)|$hash")
                }
            }
        }
        $entries.Sort([System.StringComparer]::Ordinal)
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($entries -join "`n")
        [System.Convert]::ToHexString([System.Security.Cryptography.SHA256]::HashData($bytes))
    } catch {
        Write-DispatchLog "Cannot fingerprint files under ${WorkDir}: $($_.Exception.Message)"
        return $null
    }
}

function New-Attempt {
    param([hashtable]$Info, [string]$Outcome, $ExitCode = $null, $ErrorText = $null)
    [ordered]@{ route = $Info.Route; family = $Info.Family; pool = $Info.Pool; outcome = $Outcome; exit_code = $ExitCode; error = $ErrorText }
}

function Get-Excerpt {
    param([string]$Text)
    if ($Text.Length -le $maxErrorExcerptChars) { return $Text }
    $Text.Substring($Text.Length - $maxErrorExcerptChars)
}

function Invoke-Route {
    param([hashtable]$Info, [string]$AccessMode)
    if ($SimulateLimit) {
        return @{ Attempt = (New-Attempt $Info 'rate_limited' $null 'Simulated usage limit') }
    }
    $command = Get-RouteCommand -Info $Info -AccessMode $AccessMode
    if (-not $command.IsPromptOnStdin -and $Prompt.Length -gt $maxAgyPromptChars) {
        $message = "Prompt has $($Prompt.Length) characters; Antigravity takes the prompt on the command line and the limit is $maxAgyPromptChars."
        return @{ Attempt = (New-Attempt $Info 'prompt_too_long' $null $message) }
    }

    $stderrPath = (New-TemporaryFile).FullName
    $previousConfigDir = $env:CLAUDE_CONFIG_DIR
    if ($Info.Provider -eq 'claude-personal') { $env:CLAUDE_CONFIG_DIR = $claudePersonalConfigDir }
    $exitCode = $null
    $invokeError = ''
    $stdout = $null
    Push-Location $WorkDir
    try {
        $exe = $command.Exe
        $arguments = $command.Arguments
        if ($command.IsPromptOnStdin) {
            $stdout = $Prompt | & $exe @arguments 2> $stderrPath
        } else {
            $stdout = & $exe @arguments --print $Prompt 2> $stderrPath
        }
        $exitCode = $LASTEXITCODE
    } catch {
        $invokeError = $_.Exception.Message
    } finally {
        Pop-Location
        if ($null -ne $previousConfigDir) { $env:CLAUDE_CONFIG_DIR = $previousConfigDir } else { Remove-Item Env:CLAUDE_CONFIG_DIR -ErrorAction SilentlyContinue }
    }
    $stdoutText = ($stdout | Out-String).Trim()
    $stderrText = (Get-Content $stderrPath -Raw) ?? ''
    Remove-Item $stderrPath -Force -ErrorAction SilentlyContinue

    $hasFailed = ($exitCode -ne 0) -or [string]::IsNullOrWhiteSpace($stdoutText)
    if (-not $hasFailed) {
        return @{ Attempt = (New-Attempt $Info 'ok' $exitCode); Output = $stdoutText }
    }
    $errorText = (@($invokeError, $stderrText, $stdoutText) -join "`n").Trim()
    $outcome = if ($errorText -match $limitPatternByProvider[$Info.Provider]) { 'rate_limited' }
    elseif ($exitCode -eq 0) { 'empty_output' }
    else { 'failed' }
    @{ Attempt = (New-Attempt $Info $outcome $exitCode (Get-Excerpt $errorText)) }
}

function Invoke-RouteChain {
    param([hashtable[]]$Infos, [string]$AccessMode)
    foreach ($info in $Infos) {
        $cooldownUntil = Find-CooldownUntil -Pool $info.Pool
        if ($cooldownUntil) {
            $attempts.Add((New-Attempt $info 'cooldown' $null "Pool '$($info.Pool)' cooling down until $($cooldownUntil.ToString('o'))"))
            continue
        }
        $isWrite = $AccessMode -eq 'write'
        $fingerprintBefore = if ($isWrite) { Find-WorkTreeFingerprint } else { $null }
        Write-DispatchLog "Trying $($info.Route) ($AccessMode)."
        $run = Invoke-Route -Info $info -AccessMode $AccessMode
        $fingerprintAfter = if ($isWrite) { Find-WorkTreeFingerprint } else { $null }
        $attempts.Add($run.Attempt)
        if ($run.Attempt.outcome -eq 'ok') {
            return @{ IsSuccess = $true; Result = [ordered]@{ route = $info.Route; family = $info.Family; pool = $info.Pool; output = $run.Output } }
        }
        Write-DispatchLog "Route $($info.Route) ended with '$($run.Attempt.outcome)': $($run.Attempt.error)"
        if ($run.Attempt.outcome -eq 'rate_limited') {
            Set-Cooldown -Pool $info.Pool -Reason "Usage limit on $($info.Route)"
        }
        if ($isWrite) {
            if ($run.Attempt.outcome -ne 'rate_limited' -or $null -eq $fingerprintBefore -or $null -eq $fingerprintAfter -or $fingerprintBefore -ne $fingerprintAfter) {
                return @{ IsWriteStopped = $true; Message = "Write route $($info.Route) ended with '$($run.Attempt.outcome)'; only a usage limit with proven unchanged file bytes under $WorkDir permits fallback. Changed or uncheckable files stop retries. Inspect $WorkDir before retrying." }
            }
        }
    }
    @{ IsSuccess = $false }
}

function Write-Result {
    param([string]$Status, [object[]]$Results, [string]$Message, [int]$ExitCode)
    $payload = [ordered]@{
        status        = $Status
        mode          = if ($DualAudit) { 'dual-audit' } else { 'single' }
        role          = $Role
        access        = $Access
        author_family = if ($AuthorFamily) { $AuthorFamily } else { $null }
        results       = @($Results)
        attempts      = @($attempts)
        message       = if ($Message) { $Message } else { $null }
        timestamp     = (Get-Date).ToString('o')
    }
    $json = $payload | ConvertTo-Json -Depth 6
    if (-not (Test-Json -Json $json -SchemaFile $schemaPath -ErrorAction SilentlyContinue)) {
        throw "Dispatcher result does not match $schemaPath."
    }
    $json
    exit $ExitCode
}

$routeItems = if ($ForceRoute) {
    @($ForceRoute)
} else {
    $routesJson = Get-Content $routesPath -Raw | ConvertFrom-Json
    if (-not $routesJson.PSObject.Properties[$Role]) {
        throw "Role '$Role' is not defined in routes.json. Available: $($routesJson.PSObject.Properties.Name -join ', ')"
    }
    @($routesJson.$Role)
}

$attempts = [System.Collections.Generic.List[object]]::new()
$eligible = foreach ($routeItem in $routeItems) {
    $info = Get-RouteInfo -RouteItem $routeItem
    if ($info.IsReserve -and -not $Reserve) {
        $attempts.Add((New-Attempt $info 'skipped_reserve' $null 'Reserve route; pass -Reserve to use it'))
        continue
    }
    if ($AuthorFamily -and $info.Family -eq $AuthorFamily) {
        $attempts.Add((New-Attempt $info 'rejected_same_family' $null "Same family as author ($AuthorFamily)"))
        continue
    }
    $info
}
$eligible = @($eligible)

$slots = [System.Collections.Generic.List[object]]::new()
if ($DualAudit) {
    $families = @($eligible | ForEach-Object { $_.Family } | Select-Object -Unique)
    if ($families.Count -lt $auditSlotCount) {
        Write-Result -Status 'failed' -Results @() -ExitCode $exitAuditIncomplete -Message "Dual audit needs routes from $auditSlotCount families other than '$AuthorFamily'; found: $($families -join ', ')."
    }
    foreach ($family in $families | Select-Object -First $auditSlotCount) {
        $slots.Add(@($eligible | Where-Object { $_.Family -eq $family }))
    }
} else {
    $slots.Add($eligible)
}

if ($DryRun) {
    if ($eligible.Count -eq 0) {
        '[DryRun] no eligible routes'
        exit $exitRoutesExhausted
    }
    $slotNumber = 0
    foreach ($slot in $slots) {
        $slotNumber++
        foreach ($info in $slot) {
            "[DryRun] slot=$slotNumber family=$($info.Family) route=$($info.Route) access=$Access cwd=$WorkDir"
            "  $(Format-CommandLine (Get-RouteCommand -Info $info -AccessMode $Access))"
        }
    }
    exit $exitOk
}

if ($DualAudit) {
    $results = @()
    foreach ($slot in $slots) {
        Write-DispatchLog "Audit slot for family '$($slot[0].Family)'."
        $chain = Invoke-RouteChain -Infos $slot -AccessMode 'read'
        if ($chain.IsSuccess) { $results += $chain.Result }
    }
    if ($results.Count -lt $auditSlotCount) {
        Write-Result -Status 'failed' -Results $results -ExitCode $exitAuditIncomplete -Message "Only $($results.Count) of $auditSlotCount audits succeeded; see attempts."
    }
    Write-Result -Status 'ok' -Results $results -ExitCode $exitOk
}

$chain = Invoke-RouteChain -Infos $eligible -AccessMode $Access
if ($chain.IsWriteStopped) {
    Write-Result -Status 'write_stopped' -Results @() -ExitCode $exitWriteStopped -Message $chain.Message
}
if (-not $chain.IsSuccess) {
    Write-Result -Status 'failed' -Results @() -ExitCode $exitRoutesExhausted -Message "All routes for role '$Role' were exhausted, cooling down or rejected; see attempts."
}
Write-Result -Status 'ok' -Results @($chain.Result) -ExitCode $exitOk
