# 停止并移除 GoalFlow Docker 本地栈
param(
  [switch] $Volumes
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'goalflow-api-common.ps1')

$downArgs = @('down')
if ($Volumes) { $downArgs += '-v' }
Invoke-GoalFlowCompose -ComposeArgs $downArgs -ComposeFile $GoalFlowComposeLocal
Write-Host "goalflow-local 已停止" -ForegroundColor Yellow