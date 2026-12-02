# 把 .agents/skills 里由 npx skills 安装的目录 junction 到 .cursor/skills，便于 Cursor @ 发现。
# 已存在的真实目录（如 goalflow-*、uipro 写出的 ui-ux-pro-max）不会覆盖。
$ErrorActionPreference = 'Stop'
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
if (-not (Test-Path (Join-Path $root '.agents\skills'))) {
  Write-Host '无 .agents/skills —— 先在仓库根执行: npx skills experimental_install -y'
  exit 1
}
$agents = Join-Path $root '.agents\skills'
$cursor = Join-Path $root '.cursor\skills'
New-Item -ItemType Directory -Force -Path $cursor | Out-Null
$n = 0; $skip = 0
Get-ChildItem $agents -Directory | ForEach-Object {
  $dest = Join-Path $cursor $_.Name
  if (Test-Path $dest) {
    $item = Get-Item $dest -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { $skip++; return }
    $skip++; return
  }
  cmd /c "mklink /J `"$dest`" `"$($_.FullName)`"" | Out-Null
  if ($LASTEXITCODE -ne 0) {
    Copy-Item -Recurse -Force $_.FullName $dest
  }
  $n++
}
Write-Host "linked/copied=$n skipped_existing=$skip cursor_skills=$((Get-ChildItem $cursor -Directory).Count)"
