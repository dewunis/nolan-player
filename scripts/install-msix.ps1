
$ErrorActionPreference = "Stop"

Set-Location (Join-Path $PSScriptRoot "..")

$version = (Get-Content ".\package.json" -Raw | ConvertFrom-Json).version
$packageName = "KwassiHonoreAfanwoubo.NolanPlayer"

$sourceFile = ".\release\nolan-player_${version}_x64.msix"
$testFile = ".\release\nolan-player_${version}_x64_test.msix"
$certificate = ".\devcert.pfx"

# Validate required files
if (-not (Test-Path $sourceFile)) {
    throw "MSIX package not found. Run bun run build:msix first."
}

if (-not (Test-Path $certificate)) {
    throw "Development certificate not found."
}

Write-Host "Installing Nolan Player v$version..." -ForegroundColor Cyan

# Create test package
Write-Host "Preparing test package..." -ForegroundColor Cyan
Copy-Item $sourceFile $testFile -Force

# Sign test package
Write-Host "Signing MSIX package..." -ForegroundColor Cyan

winapp sign $testFile $certificate

if ($LASTEXITCODE -ne 0) {
    throw "MSIX signing failed."
}

# Stop running instances
Write-Host "Stopping Nolan Player instances..." -ForegroundColor Cyan

Get-Process -Name "nolan-player" -ErrorAction SilentlyContinue |
    Stop-Process -Force

# Remove existing package
$installedPackage = Get-AppxPackage -Name $packageName

if ($installedPackage) {
    Write-Host "Removing existing MSIX package..." -ForegroundColor Yellow
    $installedPackage | Remove-AppxPackage
}

# Install new package
Write-Host "Installing new MSIX package..." -ForegroundColor Cyan

Add-AppxPackage -Path $testFile

# Verify installation
$installedPackage = Get-AppxPackage -Name $packageName

if (-not $installedPackage) {
    throw "MSIX installation failed."
}

Write-Host ""
Write-Host "Nolan Player installed successfully!" -ForegroundColor Green
Write-Host "Version: $($installedPackage.Version)"
Write-Host "Architecture: $($installedPackage.Architecture)"
Write-Host "Status: $($installedPackage.Status)"

# Launch application
$app = Get-StartApps | Where-Object {
    $_.AppID -like "${packageName}_*"
} | Select-Object -First 1

if ($app) {
    Write-Host "Launching Nolan Player..." -ForegroundColor Cyan
    explorer.exe "shell:AppsFolder\$($app.AppID)"
}
