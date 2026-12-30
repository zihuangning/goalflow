# Prune leftover skill discovery links, then pin gstack to a top-level view.
#
# Order:
#   1. Move dangling project/home junctions whose library target is gone.
#   2. Point Cursor/Qoder gstack discovery at a top-level view. Nested command
#      SKILL.md files stay in the central library for explicit reads.
#   3. Move unused Trae/Kiro skill junctions out of discovery.
#
# Safety: always Move-Item. Never Remove-Item -Recurse on a junction.
#
# Usage:
#   powershell -NoProfile -File scripts/dev/prune-skill-discovery.ps1
#   powershell -NoProfile -File scripts/dev/prune-skill-discovery.ps1 -Apply
param([switch]$Apply)

$ErrorActionPreference = 'Stop'

$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$stamp = Get-Date -Format 'yyyyMMdd'
$libSkills = 'E:\selfwork\skills-library\skills'
$libGstack = Join-Path $libSkills 'gstack'
$discoverRoot = 'E:\selfwork\skills-library\discover'
$discoverGstack = Join-Path $discoverRoot 'gstack'
$qRepo = "E:\selfwork\_skill-quarantine\$stamp"
$qHome = Join-Path $env:USERPROFILE "skills-quarantine\$stamp"

function Get-LinkTarget([string]$Path) {
  $item = Get-Item -LiteralPath $Path -Force
  $target = $item.Target
  if ($target -is [array]) { $target = $target[0] }
  return $target
}

function Test-DanglingSkillLink([string]$Path) {
  if (-not (Test-Path -LiteralPath $Path)) { return $false }
  $item = Get-Item -LiteralPath $Path -Force
  if (-not ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $false }
  return -not (Test-Path -LiteralPath (Join-Path $Path 'SKILL.md'))
}

function Move-ToQuarantine([string]$Path, [string]$QuarantineDir, [string]$Name) {
  if (-not (Test-Path -LiteralPath $QuarantineDir)) {
    New-Item -ItemType Directory -Path $QuarantineDir -Force | Out-Null
  }
  $dest = Join-Path $QuarantineDir $Name
  if (Test-Path -LiteralPath $dest) {
    $dest = Join-Path $QuarantineDir ("{0}-{1}" -f $Name, (Get-Date -Format 'HHmmss'))
  }
  Move-Item -LiteralPath $Path -Destination $dest
  return $dest
}

function Write-Manifest([string]$QuarantineDir, [string]$Tag, [string[]]$Names) {
  if (-not $Names -or $Names.Count -eq 0) { return }
  if (-not (Test-Path -LiteralPath $QuarantineDir)) {
    New-Item -ItemType Directory -Path $QuarantineDir -Force | Out-Null
  }
  $Names | Sort-Object | Set-Content -Path (Join-Path $QuarantineDir "manifest-$Tag.txt") -Encoding utf8
}

function New-GstackDiscoverView {
  if (-not (Test-Path -LiteralPath (Join-Path $libGstack 'SKILL.md'))) {
    throw "中央库缺少 gstack/SKILL.md: $libGstack"
  }
  if (-not (Test-Path -LiteralPath $discoverRoot)) {
    New-Item -ItemType Directory -Path $discoverRoot -Force | Out-Null
  }
  if (Test-Path -LiteralPath $discoverGstack) {
    if (-not (Test-Path -LiteralPath $qRepo)) {
      New-Item -ItemType Directory -Path $qRepo -Force | Out-Null
    }
    $existing = Get-ChildItem -LiteralPath $discoverGstack -Force
    foreach ($entry in $existing) {
      if ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) {
        Move-Item -LiteralPath $entry.FullName -Destination (Join-Path $qRepo ("discover-gstack-old-" + $entry.Name))
      } elseif ($entry.PSIsContainer) {
        throw "discover/gstack 里有非链接目录，停止以免误删: $($entry.FullName)"
      } else {
        Move-Item -LiteralPath $entry.FullName -Destination (Join-Path $qRepo ("discover-gstack-old-" + $entry.Name))
      }
    }
  } else {
    New-Item -ItemType Directory -Path $discoverGstack -Force | Out-Null
  }

  $src = Get-Content -LiteralPath (Join-Path $libGstack 'SKILL.md') -Raw -Encoding UTF8
  $rewritten = $src.
    Replace('~/.claude/skills/gstack', 'E:/selfwork/skills-library/skills/gstack').
    Replace('.claude/skills/gstack', 'E:/selfwork/skills-library/skills/gstack').
    Replace('~/.cursor/skills/gstack', 'E:/selfwork/skills-library/skills/gstack')
  $note = @"
<!-- GoalFlow discovery view: only this top-level SKILL.md is deployed.
     Nested gstack command files stay in E:/selfwork/skills-library/skills/gstack. -->

"@
  Set-Content -LiteralPath (Join-Path $discoverGstack 'SKILL.md') -Value ($note + $rewritten) -Encoding utf8

  # Only junction bin. browse/ contains SKILL.md and would be rediscovered.
  $binTarget = Join-Path $libGstack 'bin'
  $binLink = Join-Path $discoverGstack 'bin'
  if ((Test-Path -LiteralPath $binTarget) -and -not (Test-Path -LiteralPath $binLink)) {
    New-Item -ItemType Junction -Path $binLink -Target $binTarget | Out-Null
  }
}

$danglingRoots = @(
  @{ Path = "$repo\.cursor\skills"; Tag = 'proj-cursor-dangling'; Q = $qRepo },
  @{ Path = "$repo\.qoder\skills"; Tag = 'proj-qoder-dangling'; Q = $qRepo },
  @{ Path = "$repo\.agents\skills"; Tag = 'proj-agents-dangling'; Q = $qRepo },
  @{ Path = "$env:USERPROFILE\.cursor\skills"; Tag = 'home-cursor-dangling'; Q = $qHome },
  @{ Path = "$env:USERPROFILE\.qoder\skills"; Tag = 'home-qoder-dangling'; Q = $qHome },
  @{ Path = "$env:USERPROFILE\.agents\skills"; Tag = 'home-agents-dangling'; Q = $qHome }
)

Write-Host '=== 1. dangling junctions ==='
foreach ($root in $danglingRoots) {
  if (-not (Test-Path -LiteralPath $root.Path)) {
    Write-Host "skip missing $($root.Path)"
    continue
  }
  $movers = @(Get-ChildItem -LiteralPath $root.Path -Force -Directory | Where-Object { Test-DanglingSkillLink $_.FullName })
  Write-Host "$($root.Tag): $($movers.Count) -> $($movers.Name -join ', ')"
  if ($Apply -and $movers.Count -gt 0) {
    $moved = @()
    foreach ($m in $movers) {
      Move-ToQuarantine $m.FullName (Join-Path $root.Q $root.Tag) $m.Name | Out-Null
      $moved += $m.Name
    }
    Write-Manifest (Join-Path $root.Q $root.Tag) $root.Tag $moved
  }
}

Write-Host '=== 2. gstack top-level discovery ==='
if ($Apply) {
  New-GstackDiscoverView
}
foreach ($pair in @(
  @{ Path = "$env:USERPROFILE\.cursor\skills\gstack"; Tag = 'home-cursor-gstack'; Q = $qHome },
  @{ Path = "$env:USERPROFILE\.qoder\skills\gstack"; Tag = 'home-qoder-gstack'; Q = $qHome }
)) {
  $link = $pair.Path
  if (-not (Test-Path -LiteralPath $link)) {
    Write-Host "missing $link"
    if ($Apply) {
      New-Item -ItemType Junction -Path $link -Target $discoverGstack | Out-Null
      Write-Host "linked $link -> $discoverGstack"
    }
    continue
  }
  $current = Get-LinkTarget $link
  $nested = @(Get-ChildItem -LiteralPath $link -Recurse -Filter 'SKILL.md' -ErrorAction SilentlyContinue).Count
  Write-Host "$link target=$current nestedSKILL=$nested"
  if ($Apply) {
    if ($current -and ([IO.Path]::GetFullPath($current) -eq [IO.Path]::GetFullPath($discoverGstack))) {
      Write-Host "already top-level $link"
      continue
    }
    Move-ToQuarantine $link (Join-Path $pair.Q $pair.Tag) 'gstack' | Out-Null
    New-Item -ItemType Junction -Path $link -Target $discoverGstack | Out-Null
    Write-Manifest (Join-Path $pair.Q $pair.Tag) $pair.Tag @('gstack')
    Write-Host "relinked $link -> $discoverGstack"
  }
}

Write-Host '=== 3. Trae / Kiro leftovers ==='
foreach ($pair in @(
  @{ Path = "$env:USERPROFILE\.trae\skills"; Tag = 'home-trae'; Q = $qHome },
  @{ Path = "$env:USERPROFILE\.kiro\skills"; Tag = 'home-kiro'; Q = $qHome }
)) {
  if (-not (Test-Path -LiteralPath $pair.Path)) {
    Write-Host "missing $($pair.Path)"
    continue
  }
  $movers = @(Get-ChildItem -LiteralPath $pair.Path -Force -Directory)
  Write-Host "$($pair.Tag): $($movers.Count)"
  if ($Apply -and $movers.Count -gt 0) {
    $moved = @()
    foreach ($m in $movers) {
      Move-ToQuarantine $m.FullName (Join-Path $pair.Q $pair.Tag) $m.Name | Out-Null
      $moved += $m.Name
    }
    Write-Manifest (Join-Path $pair.Q $pair.Tag) $pair.Tag $moved
  }
}

if (-not $Apply) { 'dry-run: nothing written, re-run with -Apply' }
