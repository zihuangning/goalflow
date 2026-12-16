# 停服：默认仅停 Docker 本地栈；可选结束本机 GoalFlow API 进程
param(
  [switch] $Docker,
  [switch] $HostProcess,
  [switch] $Volumes
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'goalflow-api-common.ps1')

if (-not $Docker -and -not $HostProcess) {
  $Docker = $true
}

if ($Docker) {
  if ($Volumes) {
    & (Join-Path $PSScriptRoot 'goalflow-api-docker-down.ps1') -Volumes
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  } else {
    & (Join-Path $PSScriptRoot 'goalflow-api-docker-down.ps1')
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  }
}

if ($HostProcess) {
  $conns = @(Get-NetTCPConnection -LocalPort 8091 -State Listen -ErrorAction SilentlyContinue)
  foreach ($c in $conns) {
    $procId = $c.OwningProcess
    if (-not $procId -or $procId -le 0) { continue }
    $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
    if (-not $proc) { continue }
    $path = ''
  try { $path = (Get-CimInstance Win32_Process -Filter "ProcessId=$procId").ExecutablePath } catch { }
    $nameOk = $proc.ProcessName -match 'goalflow-api'
    $pathOk = $path -and ($path -like '*\goalflow-api.exe' -or $path -like '*\go.exe')
    if (-not $nameOk -and -not $pathOk) {
      Write-Warning "跳过非 GoalFlow 进程 PID=$procId ($($proc.ProcessName))"
      continue
    }
    Write-Host "结束 GoalFlow API 进程 PID=$procId ($($proc.ProcessName))" -ForegroundColor Yellow
    Stop-Process -Id $procId -Force -ErrorAction Stop
  }
}