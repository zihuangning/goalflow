# Trim the skill directories this repo (and this machine) does not use. Dry-run by default; -Apply writes.
#
# Why: seven skill folders under the repo used to hold 14k+ git-tracked files, while the project
# only uses the handful in the whitelist below.
#   KeepList = @()  -> the whole folder is a per-machine mirror, move every entry out.
#   KeepList = ...  -> keep only those names, move the rest out.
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
$KEEP_PROJECT = @(
  'goalflow-engineering','goalflow-mobile-layout','goalflow-test-case-generator','modern-web-guidance',
  'systematic-debugging','test-driven-development','verification-before-completion','brainstorming','writing-plans',
  'chinese-code-review','chinese-documentation',
  'prd-to-xmind-testcases','qa-architect-requirement-specialist','qa-requirement-specialist',
  'lemon-checkpoints','lemon-checklists','webapp-testing',
  'huashu-design','ui-craft','better-interface','critique','polish','make-interfaces-feel-better','unhappy','adapt'
)

# Global whitelist: project list + daily cross-project skills + skill-library management tools.
$KEEP_GLOBAL = $KEEP_PROJECT + @(
  'skillshare','skill-checkup','find-skills','manage-skills','write-a-skill','writing-great-skills',
  'diagnose','diagnosing-bugs','tdd','implement','research','handoff','prototype','codebase-design',
  'to-spec','to-tickets','requesting-code-review','caveman-review','unslop-text'
)

$targets = @(
  @{ Path = "$repo\.cursor\skills";   Tag = 'proj-cursor';   KeepList = $KEEP_PROJECT; Q = $QRepo }
  @{ Path = "$repo\.agents\skills";   Tag = 'proj-agents';   KeepList = $KEEP_PROJECT; Q = $QRepo }
  @{ Path = "$repo\.qoder\skills";    Tag = 'proj-qoder';    KeepList = @();            Q = $QRepo }
  @{ Path = "$repo\.claude\skills";   Tag = 'proj-claude';   KeepList = @();            Q = $QRepo }
  @{ Path = "$repo\.qwen\skills";     Tag = 'proj-qwen';     KeepList = @();            Q = $QRepo }
  @{ Path = "$repo\.windsurf\skills"; Tag = 'proj-windsurf'; KeepList = @();            Q = $QRepo }
  @{ Path = "$repo\.zcode\skills";    Tag = 'proj-zcode';    KeepList = @();            Q = $QRepo }
  @{ Path = "$HOME\.qoder\skills";    Tag = 'glob-qoder';    KeepList = $KEEP_GLOBAL;   Q = $QHome }
  @{ Path = "$HOME\.agents\skills";   Tag = 'glob-agents';   KeepList = $KEEP_GLOBAL;   Q = $QHome }
  @{ Path = "$HOME\.cursor\skills";   Tag = 'glob-cursor';   KeepList = $KEEP_GLOBAL;   Q = $QHome }
)

$rows = @()
foreach ($t in $targets) {
  if (-not (Test-Path $t.Path)) {
    $rows += [pscustomobject]@{ Tag = $t.Tag; Info = 'MISSING'; Dir = $t.Path }
    continue
  }
  $items   = @(Get-ChildItem $t.Path -Force -Directory)
  $keepers = @($items | Where-Object { $t.KeepList -contains $_.Name })
  $movers  = @($items | Where-Object { $t.KeepList -notcontains $_.Name })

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
"Quarantine: $QRepo / $QHome"
if (-not $Apply) { 'dry-run: nothing written, re-run with -Apply' }