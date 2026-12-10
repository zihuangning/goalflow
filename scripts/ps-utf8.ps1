# UTF-8（无 BOM）读写，避免 PowerShell 默认 ANSI 破坏中文日志/JSON。
# 用法：. (Join-Path $PSScriptRoot 'ps-utf8.ps1')

function Initialize-RepoConsoleUtf8 {
  try {
    [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
    $script:OutputEncoding = [Console]::OutputEncoding
  } catch { }
}

function Get-RepoUtf8NoBomEncoding {
  return New-Object System.Text.UTF8Encoding $false
}

function Read-RepoUtf8File {
  param([Parameter(Mandatory = $true)][string]$Path)
  if (-not (Test-Path -LiteralPath $Path)) { throw "missing file: $Path" }
  return [System.IO.File]::ReadAllText($Path, (Get-RepoUtf8NoBomEncoding))
}

function Write-RepoUtf8File {
  param(
    [Parameter(Mandatory = $true)][string]$Path,
    [Parameter(Mandatory = $true)][string]$Content
  )
  $dir = Split-Path $Path -Parent
  if ($dir) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  [System.IO.File]::WriteAllText($Path, $Content, (Get-RepoUtf8NoBomEncoding))
}