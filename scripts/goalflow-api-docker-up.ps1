# 启动 GoalFlow Docker 本地栈（Redis + API :8091）
param(
  [switch] $Build,
  [switch] $Logs,
  [switch] $NoBuild,
  [switch] $UseChinaMirror
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'goalflow-api-common.ps1')

if (Test-GoalFlowChinaMirrorRequested -UseChinaMirror:$UseChinaMirror) {
  Enable-GoalFlowChinaDockerMirrors
  Write-Host "Docker 构建：中国镜像（DaoCloud + goproxy.cn + Alpine 阿里云）" -ForegroundColor Cyan
}

$upArgs = @('up', '-d')
if ($Build -or -not $NoBuild) { $upArgs += '--build' }

Invoke-GoalFlowCompose -ComposeArgs $upArgs -ComposeFile $GoalFlowComposeLocal
Write-Host "API: http://127.0.0.1:8091/healthz" -ForegroundColor Green

if ($Logs) {
  Invoke-GoalFlowCompose -ComposeArgs @('logs', '-f', 'api', '--tail=80') -ComposeFile $GoalFlowComposeLocal
}