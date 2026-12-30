# 把 GoalFlow 项目技能以 junction 挂到中央库。
#
# 真源：E:\selfwork\skills-library\skills
# 本仓 .agents/skills、.cursor/skills 与 .qoder/skills 只保留本机发现用的 junction，不入库。
# 已指向中央库的 junction 保持不动；实体目录不覆盖、不删除。
#
# 用法：
#   powershell -NoProfile -File scripts/dev/link-project-skills.ps1
$ErrorActionPreference = 'Stop'

$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$lib  = 'E:\selfwork\skills-library\skills'
$views = @(
  (Join-Path $repo '.agents\skills'),
  (Join-Path $repo '.cursor\skills'),
  (Join-Path $repo '.qoder\skills')
)
$names = @(
  'adapt', 'better-interface', 'critique', 'goalflow-ui-explore',
  'goalflow-engineering', 'goalflow-mobile-layout', 'goalflow-test-case-generator',
  'lemon-checkpoints', 'modern-web-guidance', 'polish',
  'qa-architect-requirement-specialist', 'ui-craft'
)

function Test-LibraryJunction([string]$Path, [string]$Expected) {
  $item = Get-Item -LiteralPath $Path -Force
  if (-not ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $false }
  $target = $item.Target
  if ($target -is [array]) { $target = $target[0] }
  if (-not $target) { return $false }
  return ([IO.Path]::GetFullPath($target) -eq [IO.Path]::GetFullPath($Expected))
}

if (-not (Test-Path $lib)) { throw "中央库不存在: $lib" }

# 项目专属入口。源仓和中央库顶层的同名技能都不改写。
$gwNames = @('gw_pipeline','gw_plan','gw_test','gw_test_scenario','gw_code','gw_review','gw_run','gw_dsh')
$gwRoot = Join-Path $lib 'goalflow-gw'
foreach ($name in $gwNames) {
  $source = Join-Path $repo "docs/qa/gw/entries/$name.md"
  $dir = Join-Path $gwRoot $name
  $file = Join-Path $dir 'SKILL.md'
  if (-not (Test-Path -LiteralPath $dir)) {
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
  }
  if (-not (Test-Path -LiteralPath $file)) {
    [IO.File]::Copy($source, $file)
  } elseif ((Get-FileHash -LiteralPath $source).Hash -ne (Get-FileHash -LiteralPath $file).Hash) {
    throw "GW 入口存在差异，已保留本机文件，请对比 $file 与 $source"
  }
}
$names += $gwNames
foreach ($view in $views) {
  if (-not (Test-Path $view)) { New-Item -ItemType Directory -Path $view | Out-Null }
  foreach ($name in $names) {
    $target = if ($name -in $gwNames) { Join-Path $gwRoot $name } else { Join-Path $lib $name }
    $link = Join-Path $view $name
    $label = "$($link.Substring($repo.Length + 1)) -> $name"
    if (-not (Test-Path (Join-Path $target 'SKILL.md'))) {
      Write-Warning "skip  $label：库内缺少 SKILL.md"
      continue
    }
    if (Test-Path -LiteralPath $link) {
      if (Test-LibraryJunction $link $target) {
        Write-Host "ok    $label"
      } else {
        Write-Warning "skip  $label：已存在且不是指向该库目录的 junction"
      }
      continue
    }
    New-Item -ItemType Junction -Path $link -Target $target | Out-Null
    Write-Host "link  $label"
  }
}
