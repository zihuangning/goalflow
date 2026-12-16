# GoalFlow API 部署（Docker · 单机 prod 冒烟栈）
param(
  [ValidateSet('prod-smoke')]
  [string] $Mode = 'prod-smoke',
  [switch] $Down,
  [switch] $Logs,
  [switch] $UseChinaMirror
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'goalflow-api-common.ps1')
Assert-GoalFlowServerDir

if ($Mode -ne 'prod-smoke') { throw "暂仅支持 -Mode prod-smoke" }
if (-not (Test-Path $GoalFlowProdEnv)) { throw "缺少 $GoalFlowProdEnv" }

if ($Down) {
  Invoke-GoalFlowCompose -ComposeArgs @('down') -ComposeFile $GoalFlowComposeProd -EnvFile $GoalFlowProdEnv
  Write-Host "goalflow-prod 已停止" -ForegroundColor Yellow
  exit 0
}

if (Test-GoalFlowChinaMirrorRequested -UseChinaMirror:$UseChinaMirror) {
  Enable-GoalFlowChinaDockerMirrors
  Write-Host "Docker 构建：中国镜像（DaoCloud + goproxy.cn + Alpine 阿里云）" -ForegroundColor Cyan
}

Invoke-GoalFlowCompose -ComposeArgs @('up', '-d', '--build') -ComposeFile $GoalFlowComposeProd -EnvFile $GoalFlowProdEnv
Write-Host "prod-smoke API: http://127.0.0.1:8091/healthz （SMS_ALLOW_NO_GATEWAY，勿对外引流）" -ForegroundColor Green

if ($Logs) {
  Invoke-GoalFlowCompose -ComposeArgs @('logs', '-f', 'api', '--tail=100') -ComposeFile $GoalFlowComposeProd -EnvFile $GoalFlowProdEnv
}