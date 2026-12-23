# 从本机 qa-skills 克隆仓按需 junction 到 Cursor 发现目录 ~/.cursor/skills（勿整仓拷进 goalflow）。
# 中央库真源是 E:\selfwork\skills-library\skills；Agent 仍从各自 skills 目录发现技能。
# 已由 SkillManager 部署的同名 junction 会跳过。
# 用法：
#   powershell -File scripts/dev/link-qa-skills.ps1
#   powershell -File scripts/dev/link-qa-skills.ps1 -QaSkillsRoot D:\src\qa-skills
param(
  [string]$QaSkillsRoot = '',
  [string]$CursorSkills = ''
)

$ErrorActionPreference = 'Stop'
$defaultClone = Join-Path $env:USERPROFILE '.cursor\skills-sources\qa-skills'
if (-not $QaSkillsRoot) { $QaSkillsRoot = $defaultClone }
if (-not $CursorSkills) { $CursorSkills = Join-Path $env:USERPROFILE '.cursor\skills' }

# 2026-12-22 库瘦身：testcase-generator / testcase-planner 已从中央库删除，不再自动挂回。
$names = @(
  'doc-requirements-extractor',
  'webapp-testing'
)

if (-not (Test-Path $QaSkillsRoot)) {
  New-Item -ItemType Directory -Force -Path (Split-Path $QaSkillsRoot -Parent) | Out-Null
  git clone https://github.com/zihuangning/qa-skills.git $QaSkillsRoot
}

New-Item -ItemType Directory -Force -Path $CursorSkills | Out-Null
$linked = 0
$skipped = 0
foreach ($name in $names) {
  $src = Join-Path $QaSkillsRoot $name
  if (-not (Test-Path (Join-Path $src 'SKILL.md'))) {
    Write-Warning "缺少 $src/SKILL.md —— 先 git pull qa-skills"
    continue
  }
  $dest = Join-Path $CursorSkills $name
  if (Test-Path $dest) {
    $item = Get-Item $dest -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { $skipped++; continue }
    $skipped++
    continue
  }
  cmd /c "mklink /J `"$dest`" `"$src`"" | Out-Null
  if ($LASTEXITCODE -ne 0) {
    Copy-Item -Recurse -Force $src $dest
  }
  $linked++
}

Write-Host "qa-skills root: $QaSkillsRoot"
Write-Host "cursor skills: $CursorSkills"
Write-Host "linked/copied=$linked skipped_existing=$skipped"
Write-Host '路由见 docs/dev/project-skills-guide.md §2.6；Python 依赖与 validate.py 在 qa-skills README。'