# GoalFlow · Skyvern 安装引导（外站自动化，不进 SPA 门禁）
# 用法：
#   .\scripts\goalflow-skyvern-setup.ps1 -Cloud
#   .\scripts\goalflow-skyvern-setup.ps1 -Docker
#   .\scripts\goalflow-skyvern-setup.ps1 -Pip
#   .\scripts\goalflow-skyvern-setup.ps1 -Smoke   # 需已设 SKYVERN_*
param(
  [switch]$Cloud,
  [switch]$Docker,
  [switch]$Pip,
  [switch]$Smoke
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

function Show-Header($t) { Write-Host "`n=== $t ===" -ForegroundColor Cyan }

if (-not ($Cloud -or $Docker -or $Pip -or $Smoke)) {
  Show-Header 'Skyvern 外站自动化'
  Write-Host @"
选一种安装（详见 docs/dev/skyvern-external-flows.md）：

  -Cloud   app.skyvern.com API Key（最快）
  -Docker  git clone skyvern + docker compose（含 Web UI / 录像）
  -Pip     pip install skyvern[server]（仅 API）
  -Smoke   node scripts/qa/skyvern/smoke-api.cjs
"@
  exit 0
}

if ($Cloud) {
  Show-Header 'Cloud'
  Write-Host '1. https://app.skyvern.com → Settings → API keys'
  Write-Host '2. $env:SKYVERN_BASE_URL = ''https://api.skyvern.com'''
  Write-Host '3. $env:SKYVERN_API_KEY = ''<你的 key>'''
  Write-Host '4. node scripts/qa/skyvern/smoke-api.cjs'
}

if ($Docker) {
  Show-Header 'Docker Compose'
  if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Warning '未找到 docker 命令，请先安装 Docker Desktop'
  } else {
    Write-Host '推荐在独立目录：'
    Write-Host '  git clone https://github.com/Skyvern-AI/skyvern.git'
    Write-Host '  cd skyvern && cp .env.example .env'
    Write-Host '  docker compose up -d'
    Write-Host 'UI http://localhost:8080 · API http://localhost:8000'
  }
}

if ($Pip) {
  Show-Header 'pip server'
  $py = Get-Command python -ErrorAction SilentlyContinue
  if (-not $py) { Write-Warning '未找到 python'; exit 1 }
  & python --version
  Write-Host '  pip install "skyvern[server]"'
  Write-Host '  skyvern quickstart --install-type server'
  Write-Host '  skyvern run server'
}

if ($Smoke) {
  Show-Header 'smoke-api'
  node (Join-Path $root 'scripts/qa/skyvern/smoke-api.cjs') @args
  exit $LASTEXITCODE
}