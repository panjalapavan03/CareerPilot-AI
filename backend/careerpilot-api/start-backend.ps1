$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not $env:DB_URL) {
    $env:DB_URL = "jdbc:postgresql://localhost:5433/careerpilot_db"
}
if (-not $env:DB_USERNAME) {
    $env:DB_USERNAME = "careerpilot_user"
}
if (-not $env:DB_PASSWORD) {
    $sec = Read-Host "Enter PostgreSQL password for $($env:DB_USERNAME)" -AsSecureString
    $env:DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
        [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
    )
}
if (-not $env:JWT_SECRET) {
    $env:JWT_SECRET = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
}

Write-Host "Starting CareerPilot API on http://localhost:8080 ..." -ForegroundColor Cyan
.\mvnw.cmd spring-boot:run
