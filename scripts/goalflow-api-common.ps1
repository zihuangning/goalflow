# GoalFlow Go API 脚本公共路径（被同目录 *.ps1 dot-source）
$script:GoalFlowRepoRoot = Split-Path $PSScriptRoot -Parent
$script:GoalFlowServerDir = Join-Path $GoalFlowRepoRoot 'server'
$script:GoalFlowApiBin = Join-Path $GoalFlowServerDir 'bin/goalflow-api.exe'
$script:GoalFlowComposeLocal = Join-Path $GoalFlowServerDir 'deploy/docker-compose.local.yml'
$script:GoalFlowComposeProd = Join-Path $GoalFlowServerDir 'deploy/docker-compose.goalflow.prod.yml'
$script:GoalFlowProdEnv = Join-Path $GoalFlowServerDir 'deploy/.env.goalflow.prod.smoke'

function Assert-GoalFlowServerDir {
  if (-not (Test-Path (Join-Path $GoalFlowServerDir 'go.mod'))) {
    throw "找不到 server/go.mod，当前 GoalFlowServerDir=$GoalFlowServerDir"
  }
}

# DaoCloud 镜像加速（docker.io/library/*）；也可用环境变量 GOALFLOW_CN_MIRROR=1 自动启用
function Enable-GoalFlowChinaDockerMirrors {
  $prefix = 'docker.m.daocloud.io/library'
  $env:GF_GO_IMAGE = "$prefix/golang:1.22-alpine"
  $env:GF_ALPINE_IMAGE = "$prefix/alpine:3.20"
  $env:GF_REDIS_IMAGE = "$prefix/redis:7-alpine"
  $env:GF_GOPROXY = 'https://goproxy.cn,direct'
  $env:GF_USE_CN_APK_MIRROR = '1'
}

function Test-GoalFlowChinaMirrorRequested {
  param([switch] $UseChinaMirror)
  if ($UseChinaMirror) { return $true }
  $v = $env:GOALFLOW_CN_MIRROR
  return ($v -eq '1' -or $v -eq 'true' -or $v -eq 'yes')
}

function Assert-DockerEngine {
  $docker = Get-Command docker -ErrorAction SilentlyContinue
  if (-not $docker) {
    throw @"
未找到 docker 命令。prod-smoke / docker-up 需要 Docker Desktop 或 Docker Engine。
不用 Docker 时：先起 Redis，再 .\scripts\goalflow-api-run.ps1 -Binary
"@
  }
  # docker 常把 WARNING 打到 stderr；在 Stop 模式下会被当成终止错误，故只看退出码
  $prevEap = $ErrorActionPreference
  $ErrorActionPreference = 'SilentlyContinue'
  $code = 1
  try {
    & docker info *> $null
    if ($null -ne $LASTEXITCODE) { $code = $LASTEXITCODE }
    elseif ($?) { $code = 0 }
  } finally {
    $ErrorActionPreference = $prevEap
  }
  if ($code -ne 0) {
    throw @"
Docker 未运行（无法连接引擎）。
请先启动 Docker Desktop 并等到 Ready，或不用容器时：
  docker run -d --name redis-gf -p 6379:6379 redis:7-alpine
  .\scripts\goalflow-api-run.ps1 -Binary
"@
  }
}

function Invoke-GoalFlowCompose {
  param(
    [Parameter(Mandatory)] [string[]] $ComposeArgs,
    [string] $ComposeFile = $GoalFlowComposeLocal,
    [string] $EnvFile = ''
  )
  Assert-GoalFlowServerDir
  Assert-DockerEngine
  Push-Location $GoalFlowServerDir
  try {
    $cmd = @('compose', '-f', $ComposeFile)
    if ($EnvFile) { $cmd += @('--env-file', $EnvFile) }
    $cmd += $ComposeArgs
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
      & docker @cmd
      $code = if ($null -ne $LASTEXITCODE) { $LASTEXITCODE } elseif ($?) { 0 } else { 1 }
      if ($code -ne 0) { throw "docker $($ComposeArgs -join ' ') 失败，exit=$code" }
    } finally {
      $ErrorActionPreference = $prevEap
    }
  } finally {
    Pop-Location
  }
}