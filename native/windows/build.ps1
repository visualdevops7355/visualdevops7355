# Run from the repository root on an x64 Windows machine.
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$root = (Get-Location).Path
$target = Join-Path $root 'build\windows'
$package = Join-Path $target 'package'
$dest = Join-Path $package 'resources\app'
if (Test-Path $package) { throw 'Start from a clean build/windows/package directory.' }
node native/prepare.mjs windows
if ($LASTEXITCODE) { throw 'Failed to prepare UI' }
New-Item -ItemType Directory -Force out | Out-Null
$runtime = Join-Path $target 'electron.zip'
$source = 'https://github.com/electron/electron/releases/download/v45.8.3/electron-v45.8.3-win32-x64.zip'
curl.exe --fail --location --silent --show-error --retry 3 -o $runtime $source
if ($LASTEXITCODE -or (Get-FileHash $runtime).Hash -ne 'ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600') { throw 'Unexpected Electron archive' }
Expand-Archive -LiteralPath $runtime -DestinationPath $package
Remove-Item (Join-Path $package 'resources\default_app.asar')
Rename-Item (Join-Path $package 'electron.exe') 'Velora.exe'
New-Item -ItemType Directory -Force $dest | Out-Null
Copy-Item 'native\windows\main.cjs','native\windows\preload.cjs','native\windows\package.json' $dest
Copy-Item "$target\ui" $dest -Recurse

# Generate the application icon from Velora's vector mark.
Add-Type -AssemblyName System.Drawing
$bmp = [Drawing.Bitmap]::new(256,256)
$g=[Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode=[Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([Drawing.Color]::FromArgb(28,31,60))
$g.ScaleTransform(4,4)
$brush=[Drawing.Drawing2D.LinearGradientBrush]::new([Drawing.Rectangle]::new(0,0,64,64),[Drawing.Color]::FromArgb(211,248,255),[Drawing.Color]::FromArgb(156,124,251),55.0)
function Add-Polygon([int[]]$coords,[Drawing.Brush]$paint) {
  $points=for($i=0;$i -lt $coords.Length;$i+=2){[Drawing.Point]::new($coords[$i],$coords[$i+1])}
  $g.FillPolygon($paint,[Drawing.Point[]]$points)
}
Add-Polygon @(4,11,15,11,23,15,33,36,44,12,60,9,40,52,33,56,25,53) $brush
Add-Polygon @(33,3,35,9,41,12,35,14,33,21,30,14,24,12,30,9) ([Drawing.Brushes]::White)
$g.Dispose()
$png=[IO.MemoryStream]::new()
$bmp.Save($png,[Drawing.Imaging.ImageFormat]::Png)
$writer=[IO.BinaryWriter]::new([IO.File]::Create("$dest\velora.ico"))
$writer.Write([byte[]]@(0,0,1,0,1,0,0,0,0,0,1,0,32,0))
$writer.Write([int]$png.Length)
$writer.Write([int]22)
$writer.Write($png.ToArray())
$writer.Dispose()
$png.Dispose()
$bmp.Dispose()

# Sign with a temporary CurrentUser certificate. Never add it to a trust store.
$cert=New-SelfSignedCertificate -Type CodeSigningCert -Subject 'CN=Velora Preview Test Only' -CertStoreLocation 'Cert:\CurrentUser\My' -KeyExportPolicy NonExportable -NotAfter (Get-Date).AddMonths(6) -HashAlgorithm SHA256
function Sign-TestBuild([string]$filename){
  $null=Set-AuthenticodeSignature -FilePath $filename -Certificate $cert -HashAlgorithm SHA256
  $sig=Get-AuthenticodeSignature -FilePath $filename
  if (!$sig.SignerCertificate -or $sig.SignerCertificate.Thumbprint -ne $cert.Thumbprint -or $sig.Status -in @('HashMismatch','NotSigned')){throw "Cannot verify test signature on $filename"}
  Write-Host "Test signature present on $filename. Status $($sig.Status)"
}
try{
  Sign-TestBuild "$package\Velora.exe"
  $entries=Get-ChildItem -LiteralPath $package -Recurse | Sort-Object { $_.FullName.Length } -Descending
  $cleanup=foreach($e in $entries){
    $rel=$e.FullName.Substring($package.Length+1)
    $op=if($e.PSIsContainer){'RMDir'}else{'Delete'}
    $op+' "$INSTDIR\'+$rel+'"'
  }
  $cleanup | Set-Content -Encoding utf8BOM "$target\cleanup.nsh"
  $nsis='C:\Program Files (x86)\NSIS\makensis.exe'
  if(!(Test-Path $nsis)){ choco install nsis --no-progress -y }
  & $nsis /V2 /NOCD 'native\windows\installer.nsi'
  if ($LASTEXITCODE) { throw 'Could not assemble installer' }
  Sign-TestBuild "$root\out\Velora-0.24.0-Setup-x64.exe"
} finally {
  Remove-Item -Path "Cert:\CurrentUser\My\$($cert.Thumbprint)" -DeleteKey
}
