@echo off
setlocal
cd /d "%~dp0"
set PORT=4177
set KETZEV_DB=
powershell.exe -NoProfile -NonInteractive -Command "$url='http://127.0.0.1:4177'; function Test-KetzevReady { try { $reply=Invoke-RestMethod -Uri ($url+'/api/state') -TimeoutSec 2; return $null -ne $reply.now } catch { return $false } }; if (-not (Test-KetzevReady)) { $p=Start-Process -WindowStyle Hidden -PassThru -FilePath 'node.exe' -ArgumentList 'server/index.mjs' -WorkingDirectory (Get-Location).Path; for ($i=0; $i -lt 30; $i++) { Start-Sleep -Milliseconds 150; if (Test-KetzevReady) {break}; if ($p.HasExited) {break} } }; if (-not (Test-KetzevReady)) {exit 1}; if ($env:KETZEV_CHECK_ONLY -ne '1') {Start-Process ($url+'/')}"
if errorlevel 1 (
  echo Could not start Ketzev. Check that Node 24 is installed and port 4177 is available.
  pause
  exit /b 1
)
endlocal
