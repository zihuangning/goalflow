# 一键跑完 48 Story：截图 + 探针前后对比 + HTML/Markdown 报告
# 产出：artifacts/story-pack/<runId>/
#   index.html   按序号浏览（左导航 + 前后截图并排 + 指标表）
#   REPORT.md    文本摘要
#   desktop|mobile/shots/001_story-id_01_before_000001_<UTC>.png  （全截图单目录）
#   desktop|mobile/001-story-xxx/step-*-metrics.json
#
#   .\scripts\goalflow-story-pack-run.ps1
#   .\scripts\goalflow-story-pack-run.ps1 -DesktopOnly
param(
  [string]$RunId = "",
  [string]$Suite = "",
  [switch]$DesktopOnly,
  [switch]$MobileOnly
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

Push-Location $root
try {
  & node (Join-Path $root "scripts/qa/story-pack-run.cjs") @args
  exit $LASTEXITCODE
} finally {
  Pop-Location
}