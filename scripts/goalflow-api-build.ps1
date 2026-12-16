# 编译 GoalFlow Go API 二进制
# 用法：.\scripts\goalflow-api-build.ps1 [-Race $false] [-OutputPath ...]
param(
  [switch] $Race,
  [string] $OutputPath = ''
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'goalflow-api-common.ps1')
Assert-GoalFlowServerDir

$out = if ($OutputPath) { $OutputPath } else { $GoalFlowApiBin }
if (-not [System.IO.Path]::IsPathRooted($out)) {
  $out = Join-Path (Get-Location).Path $out
}
$binDir = Split-Path $out -Parent
if ($binDir -and -not (Test-Path $binDir)) { New-Item -ItemType Directory -Path $binDir | Out-Null }

Push-Location $GoalFlowServerDir
try {
  $args = @('build', '-trimpath', '-ldflags=-s -w', '-o', $out, './cmd/api')
  if ($Race) { $args = @('build', '-race', '-o', $out, './cmd/api') }
  Write-Host "go $($args -join ' ')" -ForegroundColor Cyan
  & go @args
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  Write-Host "OK -> $out" -ForegroundColor Green
} finally {
  Pop-Location
}