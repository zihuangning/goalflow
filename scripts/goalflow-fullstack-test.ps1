# 前后端测试阶段一键：后端 API + 静态前端 +「自动入门/云同步」+ Story 填表截图 + HTTP 日志
#
#   .\scripts\goalflow-fullstack-test.ps1
#   .\scripts\goalflow-fullstack-test.ps1 -Api prod-smoke -Suite fill-enrich
#   .\scripts\goalflow-fullstack-test.ps1 -KeepApi -SkipApiUp
#
# 「自动登录」= 跳过仪式/onboard + 注入 syncOwner + 开启云同步（无 OTP；identity 见 goalflow-server-porting）
param(
  [ValidateSet('local', 'prod-smoke')]
  [string] $Api = 'local',
  [string] $Suite = 'smoke',
  [switch] $KeepApi,
  [switch] $SkipApiUp,
  [switch] $ApiBuild,
  [string] $RunId = ''
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'ps-utf8.ps1')
Initialize-RepoConsoleUtf8

$root = Resolve-Path (Join-Path $PSScriptRoot '..')
$args = @("--api=$Api", "--suite=$Suite")
if ($KeepApi) { $args += '--keep-api' }
if ($SkipApiUp) { $args += '--skip-api-up' }
if ($ApiBuild) { $args += '--api-build' }
if ($RunId) { $args += "--run-id=$RunId" }

Push-Location $root
try {
  & node (Join-Path $root 'scripts/qa/fullstack-test-run.cjs') @args
  exit $LASTEXITCODE
} finally {
  Pop-Location
}