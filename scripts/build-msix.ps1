
$ErrorActionPreference = "Stop"

Set-Location (Join-Path $PSScriptRoot "..")

$version = (Get-Content ".\package.json" -Raw | ConvertFrom-Json).version
$buildDir = ".\build-msix"
$outputDir = ".\release"
$executable = "nolan-player.exe"
$outputFile = "$outputDir\nolan-player_${version}_x64.msix"
$mpvSource = ".\src-tauri\vendor\libmpv\windows\x86_64"

Write-Host "Building Nolan Player v$version..." -ForegroundColor Cyan

# Validate native dependencies
$requiredFiles = @(
    "libmpv-2.dll",
    "LICENSE.LGPL",
    "build-details.md"
)

foreach ($file in $requiredFiles) {
    if (-not (Test-Path (Join-Path $mpvSource $file))) {
        throw "Missing libmpv resource: $file"
    }
}

# Stop running instances before compilation
Write-Host "Stopping Nolan Player instances..." -ForegroundColor Cyan

Get-Process -Name "nolan-player" -ErrorAction SilentlyContinue |
    Stop-Process -Force

Start-Sleep -Seconds 2

# Compile Tauri
bun tauri build --no-bundle

if ($LASTEXITCODE -ne 0) {
    throw "Tauri build failed."
}

# Clean staging directory
if (Test-Path $buildDir) {
    Remove-Item $buildDir -Recurse -Force
}

New-Item -ItemType Directory -Force -Path $buildDir | Out-Null
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null

# Copy executable
Copy-Item ".\src-tauri\target\release\$executable" $buildDir

# Copy native playback engine and resources
Write-Host "Copying libmpv resources..." -ForegroundColor Cyan

$mpvDestination = Join-Path $buildDir "libmpv"

New-Item -ItemType Directory -Force -Path $mpvDestination | Out-Null

foreach ($file in $requiredFiles) {
    Copy-Item (Join-Path $mpvSource $file) $mpvDestination -Force
}

# Remove previous package
if (Test-Path $outputFile) {
    Remove-Item $outputFile -Force
}

# Generate MSIX
Write-Host "Generating MSIX package..." -ForegroundColor Cyan

winapp pack $buildDir --executable $executable --output $outputFile

if ($LASTEXITCODE -ne 0) {
    throw "MSIX packaging failed."
}

Write-Host ""
Write-Host "MSIX package generated successfully!" -ForegroundColor Green
Write-Host $outputFile -ForegroundColor Green
