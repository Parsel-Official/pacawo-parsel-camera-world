$ErrorActionPreference = "Stop"
$backendRoot = Split-Path -Parent $PSScriptRoot
$logRoot = Join-Path $env:LOCALAPPDATA "Pacawo\logs"
$stateRoot = Join-Path $env:LOCALAPPDATA "Pacawo"
$pidFile = Join-Path $stateRoot "api.pid"

New-Item -ItemType Directory -Force -Path $logRoot | Out-Null
New-Item -ItemType Directory -Force -Path $stateRoot | Out-Null
Push-Location $backendRoot
try {
  docker compose --env-file .env -f compose.yaml up -d postgres --wait
  if ($LASTEXITCODE -ne 0) { throw "PostgreSQL could not be started. Check Docker Desktop." }

  try {
    $health = Invoke-RestMethod -Uri "http://127.0.0.1:4317/health/ready" -TimeoutSec 2
    Write-Output "Pacawo API is already ready at http://127.0.0.1:4317."
    exit 0
  } catch { }

  $listener = Get-NetTCPConnection -State Listen -LocalPort 4317 -ErrorAction SilentlyContinue
  if ($listener) { throw "Port 4317 is already occupied by another process; refusing to start a duplicate API." }

  $node = (Get-Command node -ErrorAction Stop).Source
  $stdout = Join-Path $logRoot "api.log"
  $stderr = Join-Path $logRoot "api-error.log"
  $process = Start-Process -FilePath $node -ArgumentList @("--env-file-if-exists=.env", "src/server.js") -WorkingDirectory $backendRoot -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru
  Set-Content -Path $pidFile -Value $process.Id -NoNewline

  for ($attempt = 0; $attempt -lt 20; $attempt++) {
    Start-Sleep -Seconds 1
    try {
      Invoke-RestMethod -Uri "http://127.0.0.1:4317/health/ready" -TimeoutSec 2 | Out-Null
      Write-Output "Pacawo API started (PID $($process.Id)); readiness check passed."
      Write-Output "Logs: $logRoot"
      exit 0
    } catch {
      if (-not (Get-Process -Id $process.Id -ErrorAction SilentlyContinue)) { break }
    }
  }

  Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
  throw "Pacawo API did not become ready. Inspect $stdout and $stderr."
} finally {
  Pop-Location
}
