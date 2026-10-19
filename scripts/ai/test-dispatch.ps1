<#
.SYNOPSIS
    Offline tests for dispatch.ps1, plus one opt-in live call.
.DESCRIPTION
    Every case runs the real dispatcher in a child pwsh process with a temporary quota ledger and stub
    CLIs, so no model is contacted. -Live adds a single fast-role call through the real Antigravity CLI.
#>

[CmdletBinding()]
param(
    [switch]$Live
)

$ErrorActionPreference = 'Stop'
$dispatchScript = Join-Path $PSScriptRoot 'dispatch.ps1'
$routesPath = Join-Path $PSScriptRoot 'routes.json'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$realLedgerPath = Join-Path $repoRoot '.planning\quota-ledger.json'
$exitOk = 0
$exitArgumentError = 1
$exitRoutesExhausted = 2
$exitWriteStopped = 3
$exitAuditIncomplete = 4
$agyPromptLimitOverflowChars = 30000
$cooldownHours = 1
$bypassFlagPattern = '--dangerously-skip-permissions|bypassPermissions|danger-full-access|--dangerously-bypass-approvals-and-sandbox|--allow-dangerously-skip-permissions'

$scratchDir = Join-Path ([System.IO.Path]::GetTempPath()) "dispatch-tests-$([guid]::NewGuid())"
New-Item -ItemType Directory -Path $scratchDir | Out-Null
$stubDir = Join-Path $scratchDir 'stubs'
New-Item -ItemType Directory -Path $stubDir | Out-Null
$failures = [System.Collections.Generic.List[string]]::new()
$realLedgerHashBefore = if (Test-Path $realLedgerPath) { (Get-FileHash $realLedgerPath).Hash } else { $null }

function New-Stub {
    param([string]$Name, [string[]]$Lines)
    $path = Join-Path $stubDir "$Name.cmd"
    (@('@echo off') + $Lines) | Set-Content -Path $path -Encoding ascii
    $path
}

$forbiddenMarker = Join-Path $scratchDir 'forbidden-invoked.txt'
$forbiddenStub = New-Stub 'forbidden' @("echo invoked>`"$forbiddenMarker`"", 'echo STUB_SHOULD_NOT_RUN', 'exit /b 0')

function New-TempLedger {
    param([string[]]$CoolingPools = @())
    $path = Join-Path $scratchDir "ledger-$([guid]::NewGuid()).json"
    if ($CoolingPools.Count -gt 0) {
        $until = (Get-Date).AddHours($cooldownHours).ToString('o')
        $ledger = @{}
        foreach ($pool in $CoolingPools) { $ledger[$pool] = @{ cooldown_until = $until; last_error = 'test' } }
        $ledger | ConvertTo-Json | Set-Content -Path $path -Encoding utf8
    }
    $path
}

function Invoke-Dispatch {
    param([string[]]$Arguments, [hashtable]$Stubs = @{})
    $env:DISPATCH_AGY_EXE = $Stubs.agy ?? $forbiddenStub
    $env:DISPATCH_CLAUDE_EXE = $Stubs.claude ?? $forbiddenStub
    $env:DISPATCH_CODEX_EXE = $Stubs.codex ?? $forbiddenStub
    $stderrPath = Join-Path $scratchDir "stderr-$([guid]::NewGuid()).txt"
    $stdout = & pwsh -NoProfile -NonInteractive -File $dispatchScript @Arguments 2> $stderrPath
    $exitCode = $LASTEXITCODE
    $stdoutText = ($stdout | Out-String).Trim()
    $json = $null
    if ($stdoutText.StartsWith('{')) { $json = $stdoutText | ConvertFrom-Json }
    @{ ExitCode = $exitCode; Stdout = $stdoutText; Stderr = (Get-Content $stderrPath -Raw) ?? ''; Json = $json }
}

function Assert-That {
    param([string]$Name, [bool]$Condition, [string]$Detail)
    if ($Condition) {
        Write-Host "  [OK] $Name"
    } else {
        Write-Host "  [FAIL] $Name :: $Detail" -ForegroundColor Red
        $failures.Add($Name)
    }
}

function Get-Outcomes {
    param($Run)
    @($Run.Json.attempts | ForEach-Object { $_.outcome })
}

try {
    Write-Host '=== routes.json ===' -ForegroundColor Cyan
    $routes = Get-Content $routesPath -Raw | ConvertFrom-Json
    foreach ($role in @('implement', 'architect', 'plan', 'refactor', 'review', 'review-of-gpt', 'debug', 'fast', 'filler')) {
        Assert-That "role '$role' is configured" ($null -ne $routes.PSObject.Properties[$role]) 'missing role'
        $authorArguments = if ($role -like 'review*') { @('-AuthorFamily', 'google') } else { @() }
        $dry = Invoke-Dispatch (@('-Role', $role, '-Prompt', 'x', '-Reserve', '-DryRun') + $authorArguments)
        Assert-That "every '$role' route parses to a known provider and family" ($dry.ExitCode -eq $exitOk) "$($dry.ExitCode) $($dry.Stderr)"
    }

    Write-Host '=== Command construction (dry run) ===' -ForegroundColor Cyan
    $workDir = Join-Path $scratchDir 'work dir'
    New-Item -ItemType Directory -Path $workDir | Out-Null
    $providerRoutes = @{
        agy    = @{ Route = 'agy:gemini-3.8-flash-medium'; Read = '--mode plan --sandbox'; Write = '--mode accept-edits'; Dir = '--add-dir' }
        claude = @{ Route = 'claude-personal:opus:high'; Read = '--permission-mode plan'; Write = '--permission-mode acceptEdits'; Dir = '--add-dir' }
        codex  = @{ Route = 'codex:gpt-6.1-sol:high'; Read = '--sandbox read-only'; Write = '--sandbox workspace-write'; Dir = '--cd' }
    }
    foreach ($provider in $providerRoutes.Keys) {
        $spec = $providerRoutes[$provider]
        foreach ($accessMode in @('read', 'write')) {
            $dry = Invoke-Dispatch @('-Role', 'implement', '-Prompt', 'x', '-ForceRoute', $spec.Route, '-Access', $accessMode, '-WorkDir', $workDir, '-DryRun')
            $expectedMode = if ($accessMode -eq 'read') { $spec.Read } else { $spec.Write }
            Assert-That "$provider $accessMode uses '$expectedMode'" ($dry.Stdout.Contains($expectedMode)) $dry.Stdout
            Assert-That "$provider $accessMode has no permission-bypass flag" (($dry.ExitCode -eq $exitOk) -and -not ($dry.Stdout -match $bypassFlagPattern)) $dry.Stdout
            Assert-That "$provider $accessMode is scoped to -WorkDir" ($dry.Stdout.Contains("$($spec.Dir) `"$workDir`"")) $dry.Stdout
        }
    }
    $claudeDry = Invoke-Dispatch @('-Role', 'implement', '-Prompt', 'x', '-ForceRoute', 'claude-personal:opus:high', '-DryRun')
    Assert-That 'claude personal passes the selected model and effort' ($claudeDry.Stdout.Contains('--model opus --effort high')) $claudeDry.Stdout

    Write-Host '=== Argument validation ===' -ForegroundColor Cyan
    $promptFile = Join-Path $scratchDir 'prompt.txt'
    'x' | Set-Content -Path $promptFile -Encoding utf8
    $both = Invoke-Dispatch @('-Role', 'fast', '-Prompt', 'x', '-PromptFile', $promptFile, '-DryRun')
    Assert-That '-Prompt and -PromptFile are mutually exclusive' (($both.ExitCode -ne $exitOk) -and ($both.Stderr -match 'Parameter set cannot be resolved')) "$($both.ExitCode) $($both.Stderr)"
    $fromFile = Invoke-Dispatch @('-Role', 'fast', '-PromptFile', $promptFile, '-DryRun')
    Assert-That '-PromptFile alone is accepted' ($fromFile.ExitCode -eq $exitOk) $fromFile.Stderr
    $reviewWrite = Invoke-Dispatch @('-Role', 'review', '-Prompt', 'x', '-AuthorFamily', 'anthropic', '-Access', 'write')
    Assert-That 'review with -Access write is rejected' (($reviewWrite.ExitCode -eq $exitArgumentError) -and ($reviewWrite.Stderr -match 'must run with -Access read')) "$($reviewWrite.ExitCode) $($reviewWrite.Stderr)"
    $reviewNoAuthor = Invoke-Dispatch @('-Role', 'review', '-Prompt', 'x')
    Assert-That 'review without -AuthorFamily is rejected' (($reviewNoAuthor.ExitCode -eq $exitArgumentError) -and ($reviewNoAuthor.Stderr -match 'requires -AuthorFamily')) "$($reviewNoAuthor.ExitCode) $($reviewNoAuthor.Stderr)"

    Write-Host '=== Cross-family review ===' -ForegroundColor Cyan
    $sameFamily = Invoke-Dispatch @('-Role', 'review', '-Prompt', 'x', '-AuthorFamily', 'openai', '-ForceRoute', 'codex:gpt-6.1-sol:medium', '-LedgerPath', (New-TempLedger))
    Assert-That 'forced same-family reviewer is rejected' (($sameFamily.ExitCode -eq $exitRoutesExhausted) -and ((Get-Outcomes $sameFamily) -join ',') -eq 'rejected_same_family') "$($sameFamily.ExitCode) $($sameFamily.Stdout)"
    Assert-That 'rejected reviewer CLI is never started' (-not (Test-Path $forbiddenMarker)) 'stub ran'
    $reviewOfGptDry = Invoke-Dispatch @('-Role', 'review-of-gpt', '-Prompt', 'x', '-AuthorFamily', 'anthropic', '-DryRun')
    Assert-That 'review-of-gpt drops Claude routes for Claude-authored work' (($reviewOfGptDry.ExitCode -eq $exitOk) -and -not ($reviewOfGptDry.Stdout -match 'family=anthropic') -and ($reviewOfGptDry.Stdout -match 'family=google')) $reviewOfGptDry.Stdout

    Write-Host '=== Usage-limit classification ===' -ForegroundColor Cyan
    $okMentioning429 = New-Stub 'ok-mentions-429' @('echo The API returned HTTP 429 and the quota was exceeded in this log excerpt.', 'exit /b 0')
    $ledger = New-TempLedger
    $run = Invoke-Dispatch @('-Role', 'fast', '-Prompt', 'x', '-LedgerPath', $ledger) @{ agy = $okMentioning429 }
    Assert-That 'successful output mentioning 429 is not a usage limit' (($run.ExitCode -eq $exitOk) -and $run.Json.status -eq 'ok' -and ((Get-Outcomes $run) -join ',') -eq 'ok') "$($run.ExitCode) $($run.Stdout)"
    Assert-That 'successful run writes no cooldown' (-not (Test-Path $ledger)) (Get-Content $ledger -Raw -ErrorAction SilentlyContinue)
    Assert-That 'model output is returned in results' ($run.Json.results[0].output -match 'HTTP 429') $run.Stdout

    $limitStub = New-Stub 'limit' @('echo RESOURCE_EXHAUSTED: 429 Too Many Requests 1>&2', 'exit /b 1')
    $ledger = New-TempLedger
    $run = Invoke-Dispatch @('-Role', 'fast', '-Prompt', 'x', '-LedgerPath', $ledger) @{ agy = $limitStub }
    $storedLedger = if (Test-Path $ledger) { Get-Content $ledger -Raw | ConvertFrom-Json -AsHashtable } else { @{} }
    Assert-That 'failed run with a provider limit message cools the pool down' (($run.ExitCode -eq $exitRoutesExhausted) -and $null -ne $storedLedger['agy-free']) "$($run.ExitCode) $($run.Stdout)"
    Assert-That 'same-pool fallback is skipped while cooling down' (((Get-Outcomes $run) -join ',') -eq 'rate_limited,cooldown') ((Get-Outcomes $run) -join ',')

    $genericFailure = New-Stub 'generic-failure' @('echo segmentation fault 1>&2', 'exit /b 1')
    $ledger = New-TempLedger
    $run = Invoke-Dispatch @('-Role', 'fast', '-Prompt', 'x', '-LedgerPath', $ledger) @{ agy = $genericFailure }
    Assert-That 'failure without a limit message falls back without a cooldown' ((((Get-Outcomes $run) -join ',') -eq 'failed,failed') -and -not (Test-Path $ledger)) ((Get-Outcomes $run) -join ',')

    $emptyStub = New-Stub 'empty' @('exit /b 0')
    $run = Invoke-Dispatch @('-Role', 'fast', '-Prompt', 'x', '-LedgerPath', (New-TempLedger)) @{ agy = $emptyStub }
    Assert-That 'empty output is a failure' (($run.ExitCode -eq $exitRoutesExhausted) -and $run.Json.status -eq 'failed' -and ((Get-Outcomes $run) -join ',') -eq 'empty_output,empty_output') "$($run.ExitCode) $($run.Stdout)"

    $ledger = New-TempLedger
    $run = Invoke-Dispatch @('-Role', 'fast', '-Prompt', 'x', '-SimulateLimit', '-LedgerPath', $ledger)
    Assert-That '-SimulateLimit writes cooldowns to the injected ledger' (($run.ExitCode -eq $exitRoutesExhausted) -and (Test-Path $ledger)) "$($run.ExitCode) $($run.Stdout)"

    Write-Host '=== Prompt length guard ===' -ForegroundColor Cyan
    $longPromptFile = Join-Path $scratchDir 'long-prompt.txt'
    ('x' * $agyPromptLimitOverflowChars) | Set-Content -Path $longPromptFile -Encoding utf8 -NoNewline
    $run = Invoke-Dispatch @('-Role', 'fast', '-PromptFile', $longPromptFile, '-LedgerPath', (New-TempLedger))
    Assert-That 'over-long Antigravity prompt fails clearly without starting the CLI' ((((Get-Outcomes $run) -join ',') -eq 'prompt_too_long,prompt_too_long') -and -not (Test-Path $forbiddenMarker)) "$($run.Stdout)"

    Write-Host '=== Write safety ===' -ForegroundColor Cyan
    $repoDir = Join-Path $scratchDir 'write-repo'
    New-Item -ItemType Directory -Path $repoDir | Out-Null
    & git -C $repoDir init --quiet
    'seed' | Set-Content -Path (Join-Path $repoDir 'seed.txt')
    $editThenFail = New-Stub 'edit-then-fail' @('echo edited>stub-edit.txt', 'echo RESOURCE_EXHAUSTED 1>&2', 'exit /b 1')
    $run = Invoke-Dispatch @('-Role', 'fast', '-Prompt', 'x', '-Access', 'write', '-WorkDir', $repoDir, '-LedgerPath', (New-TempLedger)) @{ agy = $editThenFail }
    Assert-That 'write task stops after a failed attempt changed the tree' (($run.ExitCode -eq $exitWriteStopped) -and $run.Json.status -eq 'write_stopped') "$($run.ExitCode) $($run.Stdout)"
    Assert-That 'write task is not re-run on the next model' (((Get-Outcomes $run) -join ',') -eq 'rate_limited') ((Get-Outcomes $run) -join ',')
    $failNoEdit = New-Stub 'fail-no-edit' @('echo boom 1>&2', 'exit /b 1')
    $run = Invoke-Dispatch @('-Role', 'fast', '-Prompt', 'x', '-Access', 'write', '-WorkDir', $repoDir, '-LedgerPath', (New-TempLedger)) @{ agy = $failNoEdit }
    Assert-That 'write task falls back when the tree is unchanged' (((Get-Outcomes $run) -join ',') -eq 'failed,failed') ((Get-Outcomes $run) -join ',')

    Write-Host '=== Dual audit ===' -ForegroundColor Cyan
    $dualDry = Invoke-Dispatch @('-Role', 'debug', '-Prompt', 'x', '-DualAudit', '-AuthorFamily', 'anthropic', '-DryRun')
    Assert-That 'dual audit uses two non-author families' (($dualDry.Stdout -match 'slot=1 family=openai') -and ($dualDry.Stdout -match 'slot=2 family=google') -and -not ($dualDry.Stdout -match 'family=anthropic')) $dualDry.Stdout
    Assert-That 'dual audit respects reserve gating' (-not ($dualDry.Stdout -match 'argon')) $dualDry.Stdout
    $dualReserveDry = Invoke-Dispatch @('-Role', 'debug', '-Prompt', 'x', '-DualAudit', '-AuthorFamily', 'anthropic', '-Reserve', '-DryRun')
    Assert-That 'dual audit includes reserve routes with -Reserve' ($dualReserveDry.Stdout -match 'argon') $dualReserveDry.Stdout
    $dualGptDry = Invoke-Dispatch @('-Role', 'review-of-gpt', '-Prompt', 'x', '-DualAudit', '-AuthorFamily', 'openai', '-DryRun')
    Assert-That 'dual audit never fills both slots from one family' (($dualGptDry.Stdout -match 'slot=1 family=anthropic') -and ($dualGptDry.Stdout -match 'slot=2 family=google') -and -not ($dualGptDry.Stdout -match 'slot=2 family=anthropic')) $dualGptDry.Stdout
    Assert-That 'dual audit slot keeps same-family fallbacks' (([regex]::Matches($dualGptDry.Stdout, 'slot=1 family=anthropic')).Count -eq 2) $dualGptDry.Stdout
    $dualNoAuthor = Invoke-Dispatch @('-Role', 'debug', '-Prompt', 'x', '-DualAudit')
    Assert-That 'dual audit requires -AuthorFamily' ($dualNoAuthor.ExitCode -eq $exitArgumentError) "$($dualNoAuthor.ExitCode)"

    $allPools = @('claude-personal', 'codex', 'agy-claude', 'agy-free', 'argon')
    $run = Invoke-Dispatch @('-Role', 'debug', '-Prompt', 'x', '-DualAudit', '-AuthorFamily', 'anthropic', '-Reserve', '-LedgerPath', (New-TempLedger -CoolingPools $allPools))
    Assert-That 'dual audit with every pool cooling down exits non-zero' (($run.ExitCode -eq $exitAuditIncomplete) -and $run.Json.status -eq 'failed' -and $run.Json.results.Count -eq 0) "$($run.ExitCode) $($run.Stdout)"

    $okStub = New-Stub 'ok' @('echo AUDIT_FINDINGS', 'exit /b 0')
    $ledger = New-TempLedger
    $run = Invoke-Dispatch @('-Role', 'debug', '-Prompt', 'x', '-DualAudit', '-AuthorFamily', 'anthropic', '-LedgerPath', $ledger) @{ codex = $limitStub; agy = $okStub }
    Assert-That 'dual audit with one failed slot exits non-zero and reports it' (($run.ExitCode -eq $exitAuditIncomplete) -and $run.Json.results.Count -eq 1 -and ((Get-Outcomes $run) -contains 'rate_limited')) "$($run.ExitCode) $($run.Stdout)"
    $storedLedger = if (Test-Path $ledger) { Get-Content $ledger -Raw | ConvertFrom-Json -AsHashtable } else { @{} }
    Assert-That 'dual audit persists the failed slot cooldown' ($null -ne $storedLedger['codex']) (Get-Content $ledger -Raw -ErrorAction SilentlyContinue)

    $run = Invoke-Dispatch @('-Role', 'debug', '-Prompt', 'x', '-DualAudit', '-AuthorFamily', 'anthropic', '-LedgerPath', (New-TempLedger)) @{ codex = $okStub; agy = $okStub }
    $auditFamilies = @($run.Json.results | ForEach-Object { $_.family }) -join ','
    Assert-That 'dual audit succeeds with two different families' (($run.ExitCode -eq $exitOk) -and $auditFamilies -eq 'openai,google') "$($run.ExitCode) $auditFamilies"

    if ($Live) {
        Write-Host '=== Live: fast role through Antigravity ===' -ForegroundColor Cyan
        $liveToken = 'DISPATCH_LIVE_OK'
        $realAgy = Join-Path $env:LOCALAPPDATA 'agy\bin\agy.exe'
        $run = Invoke-Dispatch @('-Role', 'fast', '-Prompt', "Reply with exactly $liveToken and nothing else.", '-LedgerPath', (New-TempLedger)) @{ agy = $realAgy }
        Write-Host $run.Stdout
        Write-Host $run.Stderr
        Assert-That 'live fast-role call returns the token' (($run.ExitCode -eq $exitOk) -and ($run.Json.results[0].output -match $liveToken)) "$($run.ExitCode)"
    }

    $realLedgerHashAfter = if (Test-Path $realLedgerPath) { (Get-FileHash $realLedgerPath).Hash } else { $null }
    Assert-That 'real quota ledger is untouched' ($realLedgerHashBefore -eq $realLedgerHashAfter) 'real ledger changed'
} finally {
    Remove-Item Env:DISPATCH_AGY_EXE, Env:DISPATCH_CLAUDE_EXE, Env:DISPATCH_CODEX_EXE -ErrorAction SilentlyContinue
    Remove-Item $scratchDir -Recurse -Force -ErrorAction SilentlyContinue
}

if ($failures.Count -gt 0) {
    Write-Host "`n$($failures.Count) dispatcher test(s) failed." -ForegroundColor Red
    exit 1
}
Write-Host "`nAll dispatcher tests passed." -ForegroundColor Green
