# 一键 Story Pack：截图 + 探针前后对比 + HTML/Markdown 报告
# 产出：artifacts/story-pack/<runId>/
#   index.html   用户流程、关键证据与覆盖缺口；steps.html 展开操作明细
#   REPORT.md    文本摘要
#   shots/移动端_019_晚总结-未完成改期_第04步_确认改期_000123_操作后.png
#   desktop|mobile/001-story-xxx/step-*-metrics.json
#
#   .\scripts\goalflow-story-pack-run.ps1
#   .\scripts\goalflow-story-pack-run.ps1 -DesktopOnly
#   .\scripts\goalflow-story-pack-run.ps1 -Suite journeys
#   .\scripts\goalflow-story-pack-run.ps1 -ShotMode failures
param(
  [string]$RunId = "",
  [string]$Suite = "",
  [switch]$DesktopOnly,
  [switch]$MobileOnly,
  [ValidateSet('key', 'compact', 'full', 'failures')]
  [string]$ShotMode
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "ps-utf8.ps1")
Initialize-RepoConsoleUtf8

$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$args = @()
if ($RunId) { $args += "--run-id=$RunId" }
if ($Suite) { $args += "--suite=$Suite" }
if ($DesktopOnly) { $args += "--desktop-only" }
if ($MobileOnly) { $args += "--mobile-only" }
if ($ShotMode) { $args += "--shot-mode=$ShotMode" }

Push-Location $root
try {
  & node (Join-Path $root "scripts/qa/story-pack-run.cjs") @args
  exit $LASTEXITCODE
} finally {
  Pop-Location
}