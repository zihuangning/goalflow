# 仅根据已有 runId 重新生成 qa-report.md（对标 flutter-qa-report.ps1）
param(
  [Parameter(Mandatory = $true)][string]$RunId
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "ps-utf8.ps1")
Initialize-RepoConsoleUtf8

$root = Resolve-Path (Join-Path $PSScriptRoot "..")
Push-Location $root
try {
  & node (Join-Path $root "scripts/qa/generate-report.mjs") --run-id $RunId
  exit $LASTEXITCODE
} finally {
  Pop-Location
}