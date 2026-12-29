$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$promptedForDbPassword = $false
$generatedJwtSecret = $false

if (-not $env:DB_URL) {
    $env:DB_URL = "jdbc:postgresql://localhost:5433/careerpilot_db"
}
if (-not $env:DB_USERNAME) {
    $env:DB_USERNAME = "careerpilot_user"
}
if (-not $env:DB_PASSWORD) {
    $sec = Read-Host "Enter PostgreSQL password for $($env:DB_USERNAME)" -AsSecureString
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
    try {
        $env:DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
    }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
    $promptedForDbPassword = $true
}
if (-not $env:JWT_SECRET) {
    $env:JWT_SECRET = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
    $generatedJwtSecret = $true
}

Write-Host "Starting CareerPilot API on http://localhost:8080 ..." -ForegroundColor Cyan
try {
    .\mvnw.cmd spring-boot:run
}
finally {
    if ($promptedForDbPassword) {
        Remove-Item Env:DB_PASSWORD -ErrorAction SilentlyContinue
    }
    if ($generatedJwtSecret) {
        Remove-Item Env:JWT_SECRET -ErrorAction SilentlyContinue
    }
}
