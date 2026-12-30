// GoalFlow 测试快捷入口。复用现有运行器的超时、进度和失败退出码。
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const groups = {
  inbox: /inbox|remind|goal-lifecycle|storage-boundaries/,
  today: /today|mit-|day-rollover|hub-|habit|daypart/,
  plan: /schedule|planning|capacity|timeline|overdue|project|goal-lifecycle|pull-forward/,
  insights: /score|review|history|today-execution|day-rollover|habit|time-travel/,
  data: /sync|storage|rollback|persist|import|archive/,
  ui: /modal|mobile|webview|story|dom-snapshot|ime|sankey/,
};
module.exports = groups;

if (require.main === module) {
  const modes = {
    quick: ['tests/run.cjs'],
    all: ['tests/run.cjs', '--with-checks'],
    e2e: ['qa/run-pipeline.cjs', '--e2e'],
    release: ['qa/run-pipeline.cjs', '--e2e', '--story-pack', '--story-pack-strict'],
  };
  const args = process.argv.slice(2);
  const [mode = 'all'] = args;
  if (mode === 'property' && args.length === 1) {
    const root = path.dirname(__dirname);
    const steps = [[process.execPath, 'scripts/e2e/gw-property.cjs'],
      ['go', '-C', 'server', 'test', './internal/goalflow', '-run', '^TestStoreRevisionModel$', '-count=1', '-timeout=90s']];
    for (const step of steps) {
      const result = spawnSync(process.execPath, ['scripts/dev/run-observed.cjs', '--timeout=120', '--', ...step],
        {cwd: root, stdio: 'inherit'});
      if (result.status !== 0) process.exitCode = result.status ?? 1;
    }
    return;
  }
  const command = Object.hasOwn(modes, mode) ? modes[mode]
    : args.every(a => Object.hasOwn(groups, a)) ? ['tests/run.cjs', '--groups=' + args.join(',')] : null;
  if (!command || (Object.hasOwn(modes, mode) && args.length > 1)) {
    console.log('node scripts/gw.cjs [quick | all (默认) | property | e2e | release | 模块...]');
    console.log('可组合模块：' + Object.keys(groups).join(' '));
    process.exit(mode === '--help' && args.length === 1 ? 0 : 2);
  }
  const result = spawnSync(process.execPath, [path.join(__dirname, command[0]), ...command.slice(1)],
    { cwd: path.dirname(__dirname), stdio: 'inherit' });
  if (result.error) console.error(result.error.message);
  process.exitCode = result.status ?? 1;
}
