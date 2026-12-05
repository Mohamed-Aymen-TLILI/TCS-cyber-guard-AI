param([string]$BaseUrl='http://localhost:8080')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$projectRoot=Split-Path -Parent $PSScriptRoot
$outputFolder=Join-Path $projectRoot '.tools'
New-Item -ItemType Directory -Force $outputFolder | Out-Null
$imagePath=Join-Path $outputFolder 'synthetic-ocr.png'
$bitmap=New-Object System.Drawing.Bitmap 1400,360
$graphics=[System.Drawing.Graphics]::FromImage($bitmap)
$font=New-Object System.Drawing.Font 'Arial',30
try {
  $graphics.Clear([System.Drawing.Color]::White)
  $graphics.DrawString('URGENT: PAY CHF 1.90',[System.Drawing.Font]$font,[System.Drawing.Brushes]::Black,40,40)
  $graphics.DrawString('https://parcel-demo.example/pay',$font,[System.Drawing.Brushes]::Black,40,120)
  $graphics.DrawString('Verify now to release your parcel.',$font,[System.Drawing.Brushes]::Black,40,200)
  $bitmap.Save($imagePath,[System.Drawing.Imaging.ImageFormat]::Png)
} finally { $graphics.Dispose();$bitmap.Dispose();$font.Dispose() }
$response=& curl.exe --fail-with-body --silent --show-error --max-time 90 -X POST "$BaseUrl/api/analyze/image" -F "image=@$imagePath;type=image/png" -F 'language=en' -F 'consent=true'
if($LASTEXITCODE -ne 0){throw 'OCR HTTP request failed'}
$result=$response | ConvertFrom-Json
if($result.risk -ne 'HIGH' -or -not $result.reportable){throw 'OCR did not recover the synthetic payment request and domain'}
Write-Output "OCR smoke test passed: risk=$($result.risk), source=$($result.source), reportable=$($result.reportable)"
