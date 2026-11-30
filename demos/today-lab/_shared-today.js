/* GoalFlow 今日模块 · demo 共用假数据与交互（各方向 HTML 可 script src 或内联） */
window.GFTodayDemo = (function () {
  const rocks = [
    { id: 'r1', text: '敲定主力 SKU 定价模型', done: false },
    { id: 'r2', text: '上线销售知识库 v1', done: true },
    { id: 'r3', text: '完成 2 场客户共创访谈', done: false },
  ];
  const tasks = [
    { id: 'mit', kind: 'mit', text: '联系华东区 Top3 客户，敲定 Q1 试点报价单', meta: '销售 · 剩 2 天 · 优先 86', time: '', est: 45, done: false },
    { id: 't1', kind: 'exec', text: '给 Anna 回电话确认合同附件', meta: '销售', time: '10:30', est: 15, done: false },
    { id: 't2', kind: 'exec', text: '录制 3 分钟产品 Demo 发给销售群', meta: '内容', time: '14:00', est: 25, done: false, next: true },
    { id: 't3', kind: 'od', text: '更新周报里的 pipeline 数字', meta: '逾期补做', time: '', est: 10, done: false },
    { id: 't4', kind: 'overflow', text: '改版非核心设置页图标', meta: '建议顺延', time: '', est: 40, done: false },
  ];
  const habits = [
    { id: 'h1', text: '晨间复盘 10 分钟', meta: '⚓ 喝完第一杯咖啡之后 · 📈 4/5 · 🔥12', done: true },
    { id: 'h2', text: '晚间阅读 20 页', meta: '⚓ 关电脑之后 · 📈 3/5 · 🔥8', done: false },
  ];
  const doneLog = [
    { hm: '09:12', text: '清空昨晚邮件收件箱', score: 8 },
    { hm: '11:05', text: '写完本周销售漏斗复盘', score: 15, act: 28 },
  ];

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function bindRoot(root, hooks) {
    root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-toggle]');
      if (!btn) return;
      const id = btn.getAttribute('data-toggle');
      const item = tasks.find((x) => x.id === id) || habits.find((x) => x.id === id) || rocks.find((x) => x.id === id);
      if (!item) return;
      item.done = !item.done;
      if (hooks && hooks.render) hooks.render();
    });
    root.addEventListener('click', (e) => {
      const fold = e.target.closest('[data-fold]');
      if (!fold) return;
      const id = fold.getAttribute('data-fold');
      const pane = root.querySelector('[data-pane="' + id + '"]');
      if (!pane) return;
      const open = pane.classList.toggle('open');
      fold.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  return { rocks, tasks, habits, doneLog, esc, bindRoot };
})();
