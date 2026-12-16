# GoalFlow Go API（本机进程：go run 或已编译二进制）
param(
  [string] $ConfigFile = 'config/goalflow.local.json',
  [switch] $Binary,
  [switch] $BuildFirst,
  [string] $AppEnv = ''
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'goalflow-api-common.ps1')
Assert-GoalFlowServerDir

if ($BuildFirst) {
  & (Join-Path $PSScriptRoot 'goalflow-api-build.ps1')
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Set-Location $GoalFlowServerDir
if ($AppEnv) { $env:APP_ENV = $AppEnv }
$env:CONFIG_FILE = $ConfigFile
Write-Host "APP_ENV=$($env:APP_ENV) CONFIG_FILE=$env:CONFIG_FILE" -ForegroundColor Cyan

if ($Binary) {
  if (-not (Test-Path $GoalFlowApiBin)) {
    Write-Host "未找到 $GoalFlowApiBin，先执行 goalflow-api-build.ps1 或 -BuildFirst" -ForegroundColor Red
    exit 1
  }
  & $GoalFlowApiBin
} else {
  go run ./cmd/api
}
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }