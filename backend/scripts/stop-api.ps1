$ErrorActionPreference = "Stop"
$stateRoot = Join-Path $env:LOCALAPPDATA "Pacawo"
$pidFile = Join-Path $stateRoot "api.pid"
if (-not (Test-Path $pidFile)) {
  Write-Output "No Pacawo API process started by start-api.ps1 was recorded."
  exit 0
}
$processId = [int](Get-Content $pidFile -Raw)
$process = Get-CimInstance Win32_Process -Filter "ProcessId = $processId" -ErrorAction SilentlyContinue
if ($process -and $process.Name -eq "node.exe" -and $process.CommandLine -like "*src/server.js*") {
  Stop-Process -Id $processId -Force
  Write-Output "Stopped Pacawo API (PID $processId)."
} else {
  Write-Output "The recorded process is no longer the Pacawo API; no process was stopped."
}
Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
