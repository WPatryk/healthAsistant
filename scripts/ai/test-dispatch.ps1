<#
.SYNOPSIS
    Automated test suite for Multi-Model Dispatcher.
.DESCRIPTION
    Validates route configuration, simulation of rate limits, cooldown tracking,
    and end-to-end execution.
#>

$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$dispatchScript = Join-Path $scriptDir "dispatch.ps1"
$routesPath = Join-Path $scriptDir "routes.json"
$testPrompt = Join-Path $scriptDir "test-prompt.tmp.txt"

Write-Host "=== TEST 1: Validate routes.json schema and roles ===" -ForegroundColor Cyan
$routes = Get-Content $routesPath -Raw | ConvertFrom-Json
$requiredRoles = @('implement', 'architect', 'plan', 'refactor', 'review', 'debug', 'fast')
foreach ($role in $requiredRoles) {
    if (-not $routes.PSObject.Properties[$role]) {
        throw "Missing required role: $role"
    }
    Write-Host "  [OK] Role '$role' configured with $($routes.$role.Count) fallback routes."
}

Write-Host "`n=== TEST 2: Validate Simulated Rate Limit & Cooldown Ledger ===" -ForegroundColor Cyan
"Test simulated fallback prompt" | Set-Content $testPrompt -Encoding utf8
$testLedger = Join-Path (Split-Path (Split-Path $scriptDir -Parent) -Parent) ".planning\quota-ledger.json"

try {
    # Run with -SimulateLimit to test failover logic
    $simResult = & pwsh -File $dispatchScript -Role "fast" -PromptFile $testPrompt -SimulateLimit 2>&1 | Out-String
    Write-Host "  [Output from SimulateLimit]:"
    Write-Host $simResult

    if (Test-Path $testLedger) {
        $ledgerContent = Get-Content $testLedger -Raw | ConvertFrom-Json
        Write-Host "  [OK] Quota ledger created and updated successfully."
        # Clean up simulated cooldown so live routes aren't blocked
        Remove-Item $testLedger -Force -ErrorAction SilentlyContinue
    } else {
        throw "Expected quota-ledger.json to be created during rate limit simulation."
    }
} finally {
    Remove-Item $testPrompt -Force -ErrorAction SilentlyContinue
}

Write-Host "`n=== TEST 3: Real Run Execution (Fast Role: Gemini 3.8 Flash) ===" -ForegroundColor Cyan
$realPromptFile = Join-Path $scriptDir "real-test-prompt.tmp.txt"
"Reply with the exact text: 'DISPATCH_VERIFIED_SUCCESS' and nothing else." | Set-Content $realPromptFile -Encoding utf8

try {
    $realOutput = & pwsh -File $dispatchScript -Role "fast" -PromptFile $realPromptFile 2>&1 | Out-String
    Write-Host "  [Output from Real Dispatch]:"
    Write-Host $realOutput
    if ($realOutput -match "DISPATCH_VERIFIED_SUCCESS") {
        Write-Host "  [OK] Real dispatch successfully executed and verified." -ForegroundColor Green
    } else {
        throw "Real dispatch did not contain expected verification string."
    }
} finally {
    Remove-Item $realPromptFile -Force -ErrorAction SilentlyContinue
}

Write-Host "`n=== All Dispatcher Tests Passed! ===" -ForegroundColor Green
