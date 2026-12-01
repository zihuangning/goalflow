/* v8.54 行为冒烟：双视口分支 — grabFn 抠 isPeachMobile / isMobileLayout / isPeachTheme，
   用 stub matchMedia + document 实跑。
   运行：node scripts/checks/smoke-v853.cjs */
const L = require('./lib.cjs');

console.log('== v8.54 冒烟 · 双视口分支 ==');

const uiJs = require('fs').readFileSync(require('path').join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');

function runViewportSuite(mobile, theme, label) {
  const matches = !!mobile;
  global.window = {
    matchMedia: q => ({
      matches: q.includes('max-width') ? matches : false,
      media: q,
    }),
  };
  global.document = {
    documentElement: { dataset: { theme: theme || 'peach' } },
  };
  const ctx = L.buildCtx(['isPeachTheme', 'isPeachMobile', 'isMobileLayout'], {}, uiJs);
  return { ctx, label, mobile: matches, theme: theme || 'peach' };
}

// 场景 A：桌面 + peach → 非 peachMobile，layout 可关
{
  const { ctx } = runViewportSuite(false, 'peach', 'A');
  ctx.isPeachTheme() && !ctx.isPeachMobile() && !ctx.isMobileLayout()
    ? L.ok('A 桌面桃 · isPeachMobile=false · isMobileLayout=false')
    : L.bad('A 桌面桃', 'theme/peachMobile/layout');
}

// 场景 B：移动 + peach → 双 true（layout）+ peachMobile
{
  const { ctx } = runViewportSuite(true, 'peach', 'B');
  ctx.isPeachTheme() && ctx.isPeachMobile() && ctx.isMobileLayout()
    ? L.ok('B 移动桃 · isPeachMobile=true · isMobileLayout=true')
    : L.bad('B 移动桃', '期望全 true');
}

// 场景 C：移动 + 非桃 → layout true，peachMobile false
{
  const { ctx } = runViewportSuite(true, 'linear', 'C');
  !ctx.isPeachTheme() && !ctx.isPeachMobile() && ctx.isMobileLayout()
    ? L.ok('C 移动非桃 · 仅 isMobileLayout=true')
    : L.bad('C 移动非桃', 'peachMobile 应为 false');
}

// 场景 D：桌面 + 非桃
{
  const { ctx } = runViewportSuite(false, 'linear', 'D');
  !ctx.isPeachTheme() && !ctx.isPeachMobile() && !ctx.isMobileLayout()
    ? L.ok('D 桌面非桃 · 全非移动桃')
    : L.bad('D 桌面非桃');
}

// 场景 E：matchMedia 异常 → 安全 false（与真机降级一致）
{
  global.window = { matchMedia: () => { throw new Error('no media'); } };
  global.document = { documentElement: { dataset: { theme: 'peach' } } };
  const ctx = L.buildCtx(['isPeachTheme', 'isPeachMobile', 'isMobileLayout'], {}, uiJs);
  !ctx.isPeachMobile() && !ctx.isMobileLayout() && ctx.isPeachTheme()
    ? L.ok('E matchMedia 异常 · 移动探测 false，主题仍可读')
    : L.bad('E matchMedia 异常');
}

// 场景 F：switchView 移动规划 → 底栏亮 AI（字符串守卫，防回归）
L.assertFnContains('F 移动规划底栏 AI', 'switchView', "navOn = (isMobileLayout() && name === 'plan') ? 'ai'", uiJs);

process.exit(L.summary('smoke-v853') ? 1 : 0);