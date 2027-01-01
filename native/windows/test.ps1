# CI only. Use a fresh hosted Windows runner.
$ErrorActionPreference='Stop'
if($env:GITHUB_ACTIONS -ne 'true'){throw 'Use on a fresh CI runner only'}
function Run-Check($program,$options,$timeout){
  $p=Start-Process -FilePath $program -ArgumentList $options -PassThru
  if(!$p.WaitForExit($timeout)){throw "Timeout in $program"}
  if($p.ExitCode -ne 0){throw "$program returned exit code $($p.ExitCode)"}
}
$dir=Join-Path $env:LOCALAPPDATA 'Programs\VeloraPreview\0.24.0'
if(Test-Path $dir){throw 'Test requires a clean VM'}
Run-Check "$pwd\out\Velora-0.24.0-Setup-x64.exe" '/S' 90000
if ((Get-FileHash "$dir\Velora.exe").Hash -ne (Get-FileHash "build\windows\package\Velora.exe").Hash) {throw 'Installed executable does not match build'}
Run-Check "$dir\Velora.exe" '--smoke-test' 80000
$log=Get-ChildItem -Path $env:TEMP -Directory -Filter 'Velora-QA-*' | Where-Object {Test-Path (Join-Path $_.FullName 'velora-smoke.ok')}
if(!$log){throw 'Did not complete browser tests'}
Run-Check "$dir\RemoveVelora.exe" '/S' 30000
for($i=0;$i -lt 30 -and (Test-Path "$dir\Velora.exe");$i++){Start-Sleep -Seconds 1}
if(Test-Path "$dir\Velora.exe"){throw 'Uninstall incomplete'}
Write-Host 'PASS Windows install, HTTPS, renderer isolation, new tab, switch, home and uninstall'
