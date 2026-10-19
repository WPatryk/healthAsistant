<#
.SYNOPSIS
    Multi-Model AI Task Dispatcher for T3 Code & HealthAssistant project.
.DESCRIPTION
    Dispatches tasks across Antigravity (Claude/Gemini/GPT-OSS), Claude Personal, and OpenAI Codex,
    enforcing quota arbitrage, cross-family reviews, automated cooldown tracking, and optional dual-audit.
#>

[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$Role,

    [Parameter(Mandatory = $true)]
    [string]$PromptFile,

    [string]$Cwd = (Get-Location).Path,

    [ValidateSet('read', 'write')]
    [string]$Access = 'read',

    [switch]$Reserve,

    [switch]$DualAudit,

    [string]$ForceRoute,

    [switch]$SimulateLimit
)

$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = (Resolve-Path "$scriptDir\..\..").Path
$routesPath = Join-Path $scriptDir "routes.json"
$schemaPath = Join-Path $scriptDir "result.schema.json"
$planningDir = Join-Path $repoRoot ".planning"
$ledgerPath = Join-Path $planningDir "quota-ledger.json"

if (-not (Test-Path $planningDir)) {
    New-Item -ItemType Directory -Path $planningDir -Force | Out-Null
}

if (-not (Test-Path $routesPath)) {
    throw "Routes file not found at: $routesPath"
}
if (-not (Test-Path $PromptFile)) {
    throw "Prompt file not found at: $PromptFile"
}

$routesJson = Get-Content $routesPath -Raw | ConvertFrom-Json
$promptText = Get-Content $PromptFile -Raw

# Load or initialize Quota Ledger
$ledger = @{}
if (Test-Path $ledgerPath) {
    try {
        $raw = Get-Content $ledgerPath -Raw | ConvertFrom-Json -AsHashtable
        if ($raw) { $ledger = $raw }
    } catch {
        Write-Warning "Could not parse existing quota ledger, initializing clean ledger."
        $ledger = @{}
    }
}

function Save-Ledger {
    param([hashtable]$CurrentLedger)
    $CurrentLedger | ConvertTo-Json -Depth 5 | Set-Content -Path $ledgerPath -Encoding utf8
}

function Get-PoolName {
    param([string]$Provider, [string]$Model)
    if ($Provider -eq 'agy') {
        if ($Model -like 'claude-*') { return 'agy-claude' }
        if ($Model -like '*argon*') { return 'argon' }
        return 'agy-free'
    }
    if ($Provider -eq 'claude-personal') { return 'claude-personal' }
    if ($Provider -eq 'codex') { return 'codex' }
    return $Provider
}

function Invoke-SingleRoute {
    param(
        [string]$RouteSpec,
        [string]$Prompt,
        [string]$TargetDir,
        [string]$AccessMode
    )

    $provider, $model, $effort = $RouteSpec -split ':'
    if (-not $effort) { $effort = 'medium' }
    $pool = Get-PoolName -Provider $provider -Model $model

    # Check cooldown
    if ($ledger.ContainsKey($pool) -and $ledger[$pool].cooldown_until) {
        $cooldownDate = [datetime]$ledger[$pool].cooldown_until
        if ($cooldownDate -gt (Get-Date)) {
            Write-Verbose "Skipping route $RouteSpec - pool $pool is cooling down until $cooldownDate"
            return @{ Success = $false; Cooldown = $true; Pool = $pool; Error = "Pool in cooldown" }
        }
    }

    if ($SimulateLimit) {
        Write-Verbose "SimulateLimit switch active for $pool"
        return @{ Success = $false; Cooldown = $false; RateLimited = $true; Pool = $pool; Output = "Simulated 429 rate limit error" }
    }

    $agyPath = "$env:LOCALAPPDATA\agy\bin\agy.exe"
    $limitRegex = 'rate.?limit|quota|429|usage limit|session limit|exceeded|overloaded|unavailable'
    $output = ""
    $exitCode = 0

    Push-Location $TargetDir
    try {
        switch ($provider) {
            'agy' {
                if (-not (Test-Path $agyPath)) {
                    throw "Antigravity CLI not found at $agyPath"
                }
                $agyMode = if ($AccessMode -eq 'read') { 'plan' } else { 'accept-edits' }
                $tempPromptFile = [System.IO.Path]::GetTempFileName()
                Set-Content -Path $tempPromptFile -Value $Prompt -Encoding utf8
                try {
                    $output = & $agyPath --model $model --mode $agyMode --dangerously-skip-permissions -p "$(Get-Content $tempPromptFile -Raw)" 2>&1 | Out-String
                    $exitCode = $LASTEXITCODE
                } finally {
                    Remove-Item $tempPromptFile -Force -ErrorAction SilentlyContinue
                }
            }

            'claude-personal' {
                $oldConfig = $env:CLAUDE_CONFIG_DIR
                $env:CLAUDE_CONFIG_DIR = "$HOME\.claude_personal"
                $claudePerm = if ($AccessMode -eq 'read') { 'plan' } else { 'acceptEdits' }
                $tempPromptFile = [System.IO.Path]::GetTempFileName()
                Set-Content -Path $tempPromptFile -Value $Prompt -Encoding utf8
                try {
                    $output = & cmd /c "claude.cmd -p - --permission-mode $claudePerm < `"$tempPromptFile`"" 2>&1 | Out-String
                    $exitCode = $LASTEXITCODE
                } finally {
                    Remove-Item $tempPromptFile -Force -ErrorAction SilentlyContinue
                    if ($null -ne $oldConfig) { $env:CLAUDE_CONFIG_DIR = $oldConfig } else { Remove-Item Env:CLAUDE_CONFIG_DIR -ErrorAction SilentlyContinue }
                }
            }

            'codex' {
                $sandbox = if ($AccessMode -eq 'read') { 'read-only' } else { 'workspace-write' }
                $tempPromptFile = [System.IO.Path]::GetTempFileName()
                Set-Content -Path $tempPromptFile -Value $Prompt -Encoding utf8
                try {
                    $output = & cmd /c "codex.cmd exec - -m $model -s $sandbox -C `"$TargetDir`" -c `"model_reasoning_effort=\`"$effort\`"`" < `"$tempPromptFile`"" 2>&1 | Out-String
                    $exitCode = $LASTEXITCODE
                } finally {
                    Remove-Item $tempPromptFile -Force -ErrorAction SilentlyContinue
                }
            }

            default {
                throw "Unknown provider: $provider in route $RouteSpec"
            }
        }
    } finally {
        Pop-Location
    }

    $isRateLimited = ($output -match $limitRegex)
    if ($isRateLimited) {
        return @{
            Success = $false
            Cooldown = $false
            RateLimited = $true
            Pool = $pool
            Route = $RouteSpec
            Output = $output
            ExitCode = $exitCode
        }
    }

    if ($exitCode -ne 0) {
        return @{
            Success = $false
            Cooldown = $false
            RateLimited = $false
            Pool = $pool
            Route = $RouteSpec
            Output = $output
            ExitCode = $exitCode
        }
    }

    return @{
        Success = $true
        Pool = $pool
        Route = $RouteSpec
        Output = $output
        ExitCode = 0
    }
}

# Resolve candidate routes
$candidateRoutes = @()
if ($ForceRoute) {
    $candidateRoutes = @($ForceRoute)
} else {
    if (-not $routesJson.PSObject.Properties[$Role]) {
        throw "Role '$Role' is not defined in routes.json. Available: $($routesJson.PSObject.Properties.Name -join ', ')"
    }
    $candidateRoutes = @($routesJson.$Role)
}

if ($DualAudit) {
    Write-Host "[Dispatcher] Dual-Audit requested for role '$Role'. Gathering two distinct routes..." -ForegroundColor Cyan
    $validRoutes = @()
    foreach ($r in $candidateRoutes) {
        $cleanRoute = $r -replace '!reserve$', ''
        $prov, $mod, $eff = $cleanRoute -split ':'
        $p = Get-PoolName -Provider $prov -Model $mod
        if ($ledger.ContainsKey($p) -and $ledger[$p].cooldown_until) {
            if ([datetime]$ledger[$p].cooldown_until -gt (Get-Date)) { continue }
        }
        $validRoutes += $cleanRoute
        if ($validRoutes.Count -ge 2) { break }
    }

    if ($validRoutes.Count -lt 2) {
        Write-Warning "Could not find 2 available routes for DualAudit. Running with available route."
    }

    $results = @()
    foreach ($vr in $validRoutes) {
        Write-Host "[Dispatcher] Running audit stream: $vr" -ForegroundColor DarkCyan
        $res = Invoke-SingleRoute -RouteSpec $vr -Prompt $promptText -TargetDir $Cwd -AccessMode 'read'
        $results += @{ Route = $vr; Result = $res }
    }

    $combined = @{
        mode = "dual-audit"
        role = $Role
        audits = $results
        timestamp = (Get-Date).ToString("o")
    }

    $combined | ConvertTo-Json -Depth 6
    exit 0
}

# Standard single execution with fallback
foreach ($routeItem in $candidateRoutes) {
    $needsReserve = $routeItem.EndsWith('!reserve')
    $cleanRoute = $routeItem -replace '!reserve$', ''

    if ($needsReserve -and -not $Reserve) {
        Write-Verbose "Skipping $routeItem - requires -Reserve switch"
        continue
    }

    Write-Host "[Dispatcher] Attempting route: $cleanRoute ($Role)" -ForegroundColor DarkGray
    $runResult = Invoke-SingleRoute -RouteSpec $cleanRoute -Prompt $promptText -TargetDir $Cwd -AccessMode $Access

    if ($runResult.Cooldown) {
        continue
    }

    if ($runResult.RateLimited) {
        $pool = $runResult.Pool
        $until = if ($pool -eq 'argon') { (Get-Date).AddDays(3) } else { (Get-Date).AddHours(1) }
        $ledger[$pool] = @{
            cooldown_until = $until.ToString('o')
            last_error = "Rate limit / quota hit"
        }
        Save-Ledger -CurrentLedger $ledger
        Write-Warning "[Dispatcher] Pool '$pool' rate-limited. Cooldown set until $($until.ToString('HH:mm:ss')). Falling back to next route..."
        continue
    }

    if (-not $runResult.Success) {
        Write-Warning "[Dispatcher] Route '$cleanRoute' failed with exit code $($runResult.ExitCode). Output: $($runResult.Output). Falling back..."
        continue
    }

    # Success
    $responsePayload = @{
        status = "ok"
        role = $Role
        route = $cleanRoute
        pool = $runResult.Pool
        output = $runResult.Output
        timestamp = (Get-Date).ToString("o")
    }

    $responsePayload | ConvertTo-Json -Depth 6
    exit 0
}

Write-Error "[Dispatcher] All candidate routes for role '$Role' were exhausted or in cooldown."
exit 2
