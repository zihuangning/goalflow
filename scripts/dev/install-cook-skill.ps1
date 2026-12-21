# 本机安装 Leon Lin Cook skill（画廊级视觉长循环）
# 用法：仓库根 .\scripts\dev\install-cook-skill.ps1
# 官方：npx skills add Leonxlnx/cook

param(
  [switch]$GlobalOnly
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "..\ps-utf8.ps1")
Initialize-RepoConsoleUtf8

Write-Host "Cook skill — 画廊级落地页 / 参考图驱动长循环"
Write-Host "需要：Node 18+；成片可选 ffmpeg；配合本仓 @design-taste-frontend 效果更佳。"
Write-Host ""

if (-not $GlobalOnly) {
  $root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
  Push-Location $root
  try {
    Write-Host "[repo] npx skills add Leonxlnx/cook -y --copy"
    & npx --yes skills add Leonxlnx/cook -y --copy
    if ($LASTEXITCODE -ne 0) { throw "skills add failed: $LASTEXITCODE" }
  } finally {
    Pop-Location
  }
}

Write-Host "[global] npx skills add Leonxlnx/cook -g -y"
& npx --yes skills add Leonxlnx/cook -g -y
if ($LASTEXITCODE -ne 0) { throw "global skills add failed: $LASTEXITCODE" }

Write-Host ""
Write-Host "完成。Claude Code: /cook · 产出建议目录: demos/promo/<slug>/"
Write-Host "文档: docs/dev/ui-design-workflows.md"