$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
Push-Location $projectRoot
try {
  $env:AI_MODE='demo'
  docker compose up -d --build
  if($LASTEXITCODE -ne 0){throw 'Docker startup failed'}
  Write-Output 'Backend: http://localhost:8080/swagger-ui.html'
  Write-Output 'Mobile: cd mobile; npm ci; npx expo start --lan'
  Write-Output 'Set mobile/.env EXPO_PUBLIC_API_URL to http://YOUR_LAN_IP:8080 for iPhone.'
} finally { Pop-Location }
