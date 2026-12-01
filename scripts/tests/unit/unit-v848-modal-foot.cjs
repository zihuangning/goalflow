/* v8.48：modalFootHtml 组内排序（弱化→主→危险）
   运行：node scripts/tests/unit/unit-v848-modal-foot.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();

console.log('== 单元 · v8.48 modal-foot 顺序 ==');

const html = app.modalFootHtml([
  { id: 'ok', label: '保存', primary: true },
  { id: 'cancel', label: '取消', ghost: true },
  { id: 'del', label: '删除', danger: true },
]);
L.truthy('含 modal-foot 类', html.includes('class="modal-foot"'));
const iCancel = html.indexOf('id="cancel"');
const iOk = html.indexOf('id="ok"');
const iDel = html.indexOf('id="del"');
L.truthy('取消在主操作前', iCancel >= 0 && iOk > iCancel);
L.truthy('主操作在危险前', iOk >= 0 && iDel > iOk);

const html2 = app.modalFootHtml([
  { id: 'a', label: '捕获', primary: true },
  { id: 'b', label: '取消' },
]);
L.truthy('无 ghost 中性仍在 primary 前', html2.indexOf('id="b"') < html2.indexOf('id="a"'));

process.exit(L.summary('unit-v848-modal-foot') ? 1 : 0);
