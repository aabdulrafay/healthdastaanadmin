# Turns on the repository Git hooks for this clone only (Windows PowerShell).
# Usage: powershell -ExecutionPolicy Bypass -File scripts\setup-git-hooks.ps1
# Git for Windows runs the hooks with its own sh, so no other tools are needed.
$ErrorActionPreference = 'Stop'

$root = (git rev-parse --show-toplevel)
if ($LASTEXITCODE -ne 0) { throw 'Run this script inside the healthdastaanmobileapp clone.' }
Set-Location $root

git config --local core.hooksPath .githooks
if ($LASTEXITCODE -ne 0) { throw 'Could not set core.hooksPath.' }
Write-Output "core.hooksPath is now $(git config --local core.hooksPath) for this clone."

$email = (git config user.email)
if (-not $email) {
    Write-Output 'Warning: no user.email is set. Set it with: git config --local user.email "you@example.com"'
    exit 0
}

$allowed = Get-Content .githooks/allowed-identities.txt |
    Where-Object { $_ -notmatch '^\s*(#|$)' -and $_ -match '<([^>]*)>' } |
    ForEach-Object { ([regex]::Match($_, '<([^>]*)>')).Groups[1].Value.ToLower() }
if ($allowed -contains $email.ToLower()) {
    Write-Output "Your Git email $email is in .githooks/allowed-identities.txt."
} else {
    Write-Output "Warning: your Git email $email is not in .githooks/allowed-identities.txt, so commits will be rejected."
}
