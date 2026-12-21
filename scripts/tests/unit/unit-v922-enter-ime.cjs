/* v9.22：回车提交在输入法组词时不触发动作
   运行：node scripts/tests/unit/unit-v922-enter-ime.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();

console.log('== 单元 · v9.22 输入法回车 ==');

function ev(partial) {
  return Object.assign({ key: 'Enter', isComposing: false, keyCode: 13, preventDefault() { this.prevented = true; } }, partial);
}

{
  let n = 0;
  const e = ev({});
  app.submitOnEnter(e, () => { n++; });
  L.eq('普通回车执行动作', n, 1);
  L.truthy('普通回车阻止默认', e.prevented);
}
{
  let n = 0;
  const e = ev({ isComposing: true });
  app.submitOnEnter(e, () => { n++; });
  L.eq('组词中不执行', n, 0);
  L.truthy('组词中仍阻止默认换行', e.prevented);
}
{
  let n = 0;
  app.submitOnEnter(ev({ keyCode: 229 }), () => { n++; });
  L.eq('keyCode 229 不执行', n, 0);
}
{
  let n = 0;
  const e = ev({ key: 'Escape', keyCode: 27 });
  app.submitOnEnter(e, () => { n++; });
  L.eq('非回车不执行', n, 0);
  L.truthy('非回车不拦截', !e.prevented);
}

process.exit(L.summary('unit-v922-enter-ime') ? 1 : 0);
