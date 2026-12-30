# Trim the skill directories this repo does not use. Dry-run by default; -Apply writes.
#
# Why: seven skill folders under the repo used to hold 14k+ git-tracked files, while the project
# only uses the handful in the whitelist below.
#   KeepList = @()  -> the whole folder is a per-machine mirror, move every entry out.
#   KeepList = ...  -> keep only those names, move the rest out.
#
# SkillManager owns the central library at E:\selfwork\skills-library\skills and deploys
# junctions into agent discovery dirs (~/.cursor/skills, ~/.qoder/skills).
# This script no longer trims those home directories. For kept project views, junctions that
# already point at the library stay even when the name is outside $KEEP_PROJECT. Unused IDE
# mirrors (KeepList empty) still move those junctions out with Move-Item.
#
# Safety rules (learned the hard way):
#   1. Always Move-Item. Never Remove-Item -Recurse on a directory link: on Windows the recursion
#      follows the link and deletes the target's content (this once wiped the skillshare source).
#   2. Quarantine lives on the same volume as the entry, so Move-Item is a rename:
#        repo entries -> E:\selfwork\_skill-quarantine\<stamp>\<tag>
#        home entries -> %USERPROFILE%\skills-quarantine\<stamp>\<tag>
#   3. Every tag gets manifest-<tag>.txt; roll back by moving the listed names back.
#
# Usage:
#   powershell -NoProfile -File scripts/dev/trim-skills.ps1
#   powershell -NoProfile -File scripts/dev/trim-skills.ps1 -Apply
param([switch]$Apply)

$ErrorActionPreference = 'Stop'

$repo  = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$stamp = (Get-Date -Format 'yyyyMMdd')
$QRepo = "E:\selfwork\_skill-quarantine\$stamp"
$QHome = Join-Path $env:USERPROFILE "skills-quarantine\$stamp"

# Project whitelist: the skills goalflow actually uses.
# 2026-12-22 库瘦身：prd-to-xmind-testcases / qa-requirement-specialist / lemon-checklists / unhappy
# 已从中央库删除，白名单同步移除。
$KEEP_PROJECT = @(
  'gw_pipeline','gw_plan','gw_test','gw_test_scenario','gw_code','gw_review','gw_run','gw_dsh',
  'goalflow-engineering','goalflow-mobile-layout','goalflow-test-case-generator','goalflow-ui-explore','modern-web-guidance',
  'systematic-debugging','test-driven-development','verification-before-completion','brainstorming','writing-plans',
  'chinese-code-review','chinese-documentation',
  'qa-architect-requirement-specialist',
  'lemon-checkpoints','webapp-testing',
  'huashu-design','ui-craft','better-interface','critique','polish','make-interfaces-feel-better','adapt'
)

# Kept for docs that still mention the old global whitelist. Home agent dirs are SkillManager
# deployment targets and are not trimmed here.
$KEEP_GLOBAL = $KEEP_PROJECT + @(
  'skill-checkup','find-skills','manage-skills','write-a-skill','writing-great-skills',
  'tdd','implement','research','handoff','prototype','codebase-design',
  'to-spec','to-tickets','requesting-code-review','caveman-review','unslop-text'
)

$LibrarySkills = 'E:\selfwork\skills-library\skills'

function Test-LibraryJunction([string]$Path) {
  $item = Get-Item -LiteralPath $Path -Force
  if (-not ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $false }
  $target = $item.Target
  if ($target -is [array]) { $target = $target[0] }
  if (-not $target) { return $false }
  $full = [IO.Path]::GetFullPath($target)
  return $full.StartsWith($LibrarySkills, [StringComparison]::OrdinalIgnoreCase)
}

$targets = @(
  @{ Path = "$repo\.cursor\skills";   Tag = 'proj-cursor';   KeepList = $KEEP_PROJECT; Q = $QRepo }
  @{ Path = "$repo\.agents\skills";   Tag = 'proj-agents';   KeepList = $KEEP_PROJECT; Q = $QRepo }
  @{ Path = "$repo\.qoder\skills";    Tag = 'proj-qoder';    KeepList = $KEEP_PROJECT; Q = $QRepo }
  @{ Path = "$repo\.claude\skills";   Tag = 'proj-claude';   KeepList = @();            Q = $QRepo }
  @{ Path = "$repo\.qwen\skills";     Tag = 'proj-qwen';     KeepList = @();            Q = $QRepo }
  @{ Path = "$repo\.windsurf\skills"; Tag = 'proj-windsurf'; KeepList = @();            Q = $QRepo }
  @{ Path = "$repo\.zcode\skills";    Tag = 'proj-zcode';    KeepList = @();            Q = $QRepo }
  @{ Path = "$repo\.grok\skills";     Tag = 'proj-grok';     KeepList = @();            Q = $QRepo }
  @{ Path = "$repo\.codex\skills";    Tag = 'proj-codex';    KeepList = @();            Q = $QRepo }
)

$rows = @()
foreach ($t in $targets) {
  if (-not (Test-Path $t.Path)) {
    $rows += [pscustomobject]@{ Tag = $t.Tag; Info = 'MISSING'; Dir = $t.Path }
    continue
  }
  $items   = @(Get-ChildItem $t.Path -Force -Directory)
  $keepJunctions = $t.KeepList.Count -gt 0
  $keepers = @($items | Where-Object { ($t.KeepList -contains $_.Name) -or ($keepJunctions -and (Test-LibraryJunction $_.FullName)) })
  $movers  = @($items | Where-Object { ($t.KeepList -notcontains $_.Name) -and -not ($keepJunctions -and (Test-LibraryJunction $_.FullName)) })

  if ($Apply -and $movers.Count -gt 0) {
    $qdir = Join-Path $t.Q $t.Tag
    if (-not (Test-Path $qdir)) { New-Item -ItemType Directory -Path $qdir -Force | Out-Null }
    foreach ($m in $movers) { Move-Item $m.FullName (Join-Path $qdir $m.Name) -Force }
    ($movers.Name | Sort-Object) | Set-Content -Path (Join-Path $t.Q "manifest-$($t.Tag).txt") -Encoding utf8
  }

  $rows += [pscustomobject]@{
    Tag  = $t.Tag
    Info = "total=$($items.Count) keep=$($keepers.Count) move=$($movers.Count)"
    Dir  = $t.Path
  }
}

$rows | Format-Table -AutoSize Tag, Info, Dir
"KEEP_PROJECT=$($KEEP_PROJECT.Count)  KEEP_GLOBAL=$($KEEP_GLOBAL.Count)  Apply=$Apply"
"Library: $LibrarySkills"
"Quarantine: $QRepo / $QHome"
if (-not $Apply) { 'dry-run: nothing written, re-run with -Apply' }
