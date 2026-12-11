# GoalFlow 发版前 QA 流水线（对标 wechat_fitness/scripts/flutter-qa-run.ps1）
# 产出：artifacts/goalflow-qa/<runId>/report.json + qa-report.md
#
#   .\scripts\goalflow-qa-run.ps1
#   .\scripts\goalflow-qa-run.ps1 -E2e
param(
  [string]$RunId = "",
  [switch]$E2e,
  [switch]$StoryPack,
  [switch]$StoryPackDesktopOnly,
  [switch]$StoryPackStrict,
  [string]$StoryPackSuite = ""
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "ps-utf8.ps1")
Initialize-RepoConsoleUtf8

$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$args = @()
if ($RunId) { $args += "--run-id=$RunId" }
if ($E2e) { $args += "--e2e" }
if ($StoryPackDesktopOnly) { $args += "--story-pack-desktop-only" }
elseif ($StoryPack) { $args += "--story-pack" }
if ($StoryPackStrict) { $args += "--story-pack-strict" }
if ($StoryPackSuite) { $args += "--story-pack-suite=$StoryPackSuite" }

Push-Location $root
try {
  & node (Join-Path $root "scripts/qa/run-pipeline.cjs") @args
  exit $LASTEXITCODE
} finally {
  Pop-Location
}