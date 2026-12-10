const L = require('../lib.cjs');
const { exploreClickAllowed } = require('../../e2e/lib/explore-safety.cjs');

console.log('== 单元 · explore-safety ==');
L.eq('禁点删除', exploreClickAllowed({ kind: 'button', label: '删除项目', disabled: false }).allow, false);
L.eq('禁点恢复备份', exploreClickAllowed({ kind: 'button', label: '恢复备份', disabled: false }).allow, false);
L.eq('允许普通 Tab', exploreClickAllowed({ kind: 'button', label: '规划', disabled: false }).allow, true);
L.eq('文本框允许 fill', exploreClickAllowed({ kind: 'input:text', type: 'text', label: '昵称', disabled: false }).mode, 'fill');
L.eq('checkbox 跳过', exploreClickAllowed({ kind: 'checkbox', label: '完成', disabled: false }).allow, false);
L.eq('晨计划弹窗入口跳过', exploreClickAllowed({ kind: 'button', label: '🌅 晨计划', disabled: false }).reason, 'modal-opener');
process.exit(L.summary('unit-explore-safety') ? 1 : 0);