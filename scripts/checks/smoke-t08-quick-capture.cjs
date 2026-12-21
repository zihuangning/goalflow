/* T-08 冒烟：实跑快速捕捉弹层，空输入不关、捕获后关层并揭示收件箱
   运行：node scripts/checks/smoke-t08-quick-capture.cjs */
const L = require('./lib.cjs');

console.log('== T-08 冒烟 · 快速捕捉 ==');

function makeOverlay() {
  const els = {
    '#qcInput': { value: '', focused: 0, onkeydown: null, focus() { this.focused++; } },
    '#qcAdd': { onclick: null },
    '#qcCancel': { onclick: null },
    '#qcClose': { onclick: null },
  };
  return {
    querySelector: (sel) => els[sel] || null,
    els,
  };
}

const stubs = {
  esc: (s) => String(s == null ? '' : s),
  captureFieldsHtml: () => '<p class="hint cap-hint-min">澄清成任务时再选项目；现在只进收件箱。</p>',
  readCaptureExtras: () => ({ wfId: '', time: '', est: 30 }),
  __closed: 0,
  __revealed: 0,
  __captured: [],
  __toasts: [],
  captureInboxFromText: (text) => {
    const v = String(text || '').trim();
    if (!v) return null;
    const item = { id: 'ib1', text: v, status: 'inbox' };
    stubs.__captured.push(item);
    return item;
  },
  revealInboxClarify: () => { stubs.__revealed++; },
  showToast: (msg) => { stubs.__toasts.push(msg); },
  submitOnEnter: (e, fn) => { if (e && e.key === 'Enter') fn(); },
  openModalMask: (maskId, html) => {
    stubs.__maskId = maskId;
    stubs.__html = html;
    stubs.__overlay = makeOverlay();
    return {
      overlay: stubs.__overlay,
      close: () => { stubs.__closed++; },
    };
  },
};

const ctx = L.buildCtx(['modalHeadHtml', 'modalFootHtml', 'buildModalHtml', 'openQuickCaptureModal'], stubs);

ctx.openQuickCaptureModal();
stubs.__maskId === 'smartModal' && String(stubs.__html).includes('id="qcInput"') && String(stubs.__html).includes('快速捕捉')
  ? L.ok('打开快速捕捉弹层并带输入框')
  : L.bad('打开弹层', JSON.stringify({ mask: stubs.__maskId, html: String(stubs.__html).slice(0, 80) }));
String(stubs.__html).includes('cap-hint-min')
  ? L.ok('移动捕捉用最小字段，不在弹层里选项目')
  : L.bad('最小字段', String(stubs.__html).slice(0, 120));

const overlay = stubs.__overlay;
overlay.els['#qcAdd'].onclick();
stubs.__captured.length === 0 && stubs.__closed === 0 && overlay.els['#qcInput'].focused > 0
  ? L.ok('空输入不捕获、不关层，焦点回到输入框')
  : L.bad('空输入', JSON.stringify({ captured: stubs.__captured, closed: stubs.__closed, focused: overlay.els['#qcInput'].focused }));

overlay.els['#qcInput'].value = '询问图书馆周末场地是否可用';
overlay.els['#qcAdd'].onclick();
stubs.__captured.length === 1 && stubs.__captured[0].text === '询问图书馆周末场地是否可用'
  && stubs.__closed === 1 && stubs.__revealed === 1
  ? L.ok('捕获后关层并揭示收件箱')
  : L.bad('捕获', JSON.stringify({ captured: stubs.__captured, closed: stubs.__closed, revealed: stubs.__revealed }));
stubs.__toasts.some((m) => String(m).includes('已捕获'))
  ? L.ok('捕获成功有页内提示')
  : L.bad('捕获提示', JSON.stringify(stubs.__toasts));

stubs.__closed = 0;
overlay.els['#qcCancel'].onclick();
stubs.__closed === 1 && stubs.__captured.length === 1
  ? L.ok('取消只关层，不重复捕获')
  : L.bad('取消', JSON.stringify({ closed: stubs.__closed, captured: stubs.__captured.length }));

{
  stubs.openModalMask = () => null;
  const ctx2 = L.buildCtx(['modalHeadHtml', 'modalFootHtml', 'buildModalHtml', 'openQuickCaptureModal'], stubs);
  stubs.__toasts = [];
  ctx2.openQuickCaptureModal();
  stubs.__toasts.some((m) => String(m).includes('无法打开捕捉框'))
    ? L.ok('弹层打不开时提示失败')
    : L.bad('打开失败', JSON.stringify(stubs.__toasts));
}

process.exit(L.summary('smoke-t08-quick-capture') ? 1 : 0);
