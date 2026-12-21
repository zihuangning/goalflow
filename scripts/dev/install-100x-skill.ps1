# 安装 / 恢复 DeadInternetStudios/100x-engineer-skill（工程流水线 skill + 100x CLI）
# 用法：仓库根 .\scripts\dev\install-100x-skill.ps1
# 官方：https://github.com/DeadInternetStudios/100x-engineer-skill
# 钉死版本见 docs/install.md（当前脚本跟 v0.1.9）

param(
  [switch]$SkipBrowsers,
  [switch]$GlobalOnly
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\ps-utf8.ps1')
Initialize-RepoConsoleUtf8

$Version = '0.1.9'
$Sha256 = '0730affb5119f5bf696e765a4a0abcd9a451b1c35f1484d72712982e834202dd'
$Tgz = "100x-engineer-skill-$Version.tgz"
$Url = "https://github.com/DeadInternetStudios/100x-engineer-skill/releases/download/v$Version/$Tgz"

Write-Host "100x engineer skill — v$Version"
Write-Host "需要：Node 22+；本仓副本进 .agents/skills，再 junction 到 .cursor/skills"
Write-Host ""

function Ensure-100xCli {
  $has = Get-Command 100x -ErrorAction SilentlyContinue
  if ($has) {
    Write-Host "[cli] already on PATH: $((100x --version 2>$null))"
    return
  }
  $tmp = Join-Path $env:TEMP '100x-install'
  New-Item -ItemType Directory -Force -Path $tmp | Out-Null
  Push-Location $tmp
  try {
    Write-Host "[cli] download $Tgz"
    curl.exe -fsSLO $Url
    $hash = (Get-FileHash ".\$Tgz" -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($hash -ne $Sha256) { throw "checksum mismatch: $hash" }
    Write-Host "[cli] checksum OK"
    npm install -g ".\$Tgz"
    if ($LASTEXITCODE -ne 0) { throw "npm install -g failed: $LASTEXITCODE" }
  } finally {
    Pop-Location
  }
  100x install --copy --force
  if ($LASTEXITCODE -ne 0) { throw "100x install --copy failed: $LASTEXITCODE" }
}

Ensure-100xCli

if (-not $GlobalOnly) {
  $root = Resolve-Path (Join-Path $PSScriptRoot '..\..')
  Push-Location $root
  try {
    Write-Host '[repo] 100x install --project'
    100x install --project
    if ($LASTEXITCODE -ne 0) { throw "100x install --project failed: $LASTEXITCODE" }
    Write-Host '[repo] link-cursor-ui-skills.ps1'
    & powershell -NoProfile -File (Join-Path $PSScriptRoot 'link-cursor-ui-skills.ps1')
    if ($LASTEXITCODE -ne 0) { throw "link-cursor-ui-skills failed: $LASTEXITCODE" }
  } finally {
    Pop-Location
  }
}

if (-not $SkipBrowsers) {
  Write-Host '[optional] 100x browsers (Playwright for screenshots)'
  100x browsers
  if ($LASTEXITCODE -ne 0) {
    Write-Warning "100x browsers failed ($LASTEXITCODE); screenshots may be unavailable until you re-run it."
  }
}

Write-Host ''
Write-Host '完成。新对话里先 /100x-setup，再 /100x <任务>；快速试 /100x-mockup'
Write-Host '运行产物在 .100x/（已 gitignore）。文档: docs/dev/project-skills-guide.md'
