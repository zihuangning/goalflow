# 重建 .agents/skills 与 .cursor/skills 之间的 junction 视图。
#
# 仓库真源（实体目录）：
#   .agents/skills  —— 9 个第三方技能本体
#   .cursor/skills  —— goalflow-* 三个项目技能本体 + lemon-checklists / qa-requirement-specialist
# 两处互为 junction 的视图路径是为了让 Cursor / Qoder 各自都能看到全部技能；
# 新克隆后若视图缺失，跑本脚本重建（已存在的实体目录不覆盖）。
#
# 用法：pwsh -File scripts/dev/link-project-skills.ps1
$ErrorActionPreference = 'Stop'

$repo   = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$agents = Join-Path $repo '.agents\skills'
$cursor = Join-Path $repo '.cursor\skills'

# 本体在 .agents/skills，.cursor/skills 里建视图
$agentsBodies = @(
  'adapt', 'better-interface', 'critique', 'lemon-checkpoints',
  'modern-web-guidance', 'polish', 'qa-architect-requirement-specialist',
  'ui-craft', 'unhappy'
)
# 本体在 .cursor/skills，.agents/skills 里建视图
$cursorBodies = @(
  'goalflow-engineering', 'goalflow-mobile-layout', 'goalflow-test-case-generator'
)

function Ensure-Dir([string]$path) {
  if (-not (Test-Path $path)) { New-Item -ItemType Directory -Path $path | Out-Null }
}

function New-View([string]$link, [string]$target, [string]$label) {
  if (-not (Test-Path $target)) {
    Write-Warning "skip  $label：本体不存在 $target"
    return
  }
  if (Test-Path $link) {
    $item = Get-Item $link -Force
    if ($item.LinkType -eq 'Junction') {
      Write-Host "ok    $label（已有 junction）"
    } else {
      Write-Warning "skip  $label：已存在实体目录，未覆盖"
    }
    return
  }
  New-Item -ItemType Junction -Path $link -Target $target | Out-Null
  Write-Host "link  $label"
}

Ensure-Dir $agents
Ensure-Dir $cursor

foreach ($name in $agentsBodies) {
  New-View (Join-Path $cursor $name) (Join-Path $agents $name) ".cursor/skills/$name -> .agents/skills/$name"
}
foreach ($name in $cursorBodies) {
  New-View (Join-Path $agents $name) (Join-Path $cursor $name) ".agents/skills/$name -> .cursor/skills/$name"
}
