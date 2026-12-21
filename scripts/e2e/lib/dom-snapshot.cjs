/**
 * 探索 / Story：DOM 结构快照（a11y 树 + 页面探针），供 AI 与断言使用。截图仅作辅证。
 */

function pruneA11y(node, depth, maxDepth) {
  if (!node || depth > maxDepth) return null;
  const out = { role: node.role };
  if (node.name) out.name = String(node.name).slice(0, 120);
  if (node.value != null && node.value !== '') out.value = String(node.value).slice(0, 80);
  if (node.description) out.description = String(node.description).slice(0, 80);
  if (node.children?.length) {
    out.children = node.children
      .map((c) => pruneA11y(c, depth + 1, maxDepth))
      .filter(Boolean);
  }
  return out;
}

async function captureDomSnapshot(page, opts = {}) {
  const maxDepth = opts.maxDepth ?? 14;
  const interestingOnly = opts.interestingOnly !== false;
  let a11yRoot = null;
  try {
    a11yRoot = await page.accessibility.snapshot({ interestingOnly });
  } catch (e) {
    a11yRoot = { role: 'error', name: String(e.message || e) };
  }
  const probe = await page.evaluate(() => {
    const vis = (el) => {
      if (!el) return false;
      if (el.hidden) return false;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 || r.height > 0;
    };
    const ids = [
      'view-today', 'view-plan', 'view-insights', 'view-history', 'view-ai',
      'todayPanel', 'todaySlots', 'todayHubPanel', 'ritualModal', 'modal', 'smartModal',
      'settingsModal', 'workflowMetaModal', 'wfAdd', 'inboxPanel',
      'setApiBaseSection', 'setApiModelSection', 'setApiKeySection',
    ];
    return {
      hash: location.hash || '',
      pathname: location.pathname,
      bodyClasses: [...document.body.classList],
      htmlTheme: document.documentElement.getAttribute('data-theme'),
      activeView: document.querySelector('.view.on')?.id || null,
      elements: ids.map((id) => ({ id, visible: vis(document.getElementById(id)) })),
      mtabOn: [...document.querySelectorAll('nav.mtab .mtab-btn.on')].map((b) => b.getAttribute('data-nav')),
      peachNavVisible: vis(document.querySelector('.peach-nav')),
      mtabVisible: vis(document.querySelector('nav.mtab')),
    };
  });
  return {
    capturedAt: new Date().toISOString(),
    probe,
    a11y: pruneA11y(a11yRoot, 0, maxDepth),
  };
}

/**
 * @param {object} probe - captureDomSnapshot.probe
 * @param {object} expectSpec
 * @param {Record<string,string>} [storage]
 */
function checkExpectDom(probe, expectSpec, storage = {}) {
  const failures = [];
  if (!expectSpec) return failures;
  if (expectSpec.hash != null && probe.hash !== expectSpec.hash) {
    failures.push(`hash 期望 ${expectSpec.hash}，实际 ${probe.hash}`);
  }
  const cls = probe.bodyClasses || [];
  for (const c of expectSpec.bodyClassIncludes || []) {
    if (!cls.includes(c)) failures.push(`body 缺少 class: ${c}`);
  }
  for (const c of expectSpec.bodyClassExcludes || []) {
    if (cls.includes(c)) failures.push(`body 不应含 class: ${c}`);
  }
  if (expectSpec.activeView != null && probe.activeView !== expectSpec.activeView) {
    failures.push(`活动视图期望 #${expectSpec.activeView}，实际 #${probe.activeView}`);
  }
  if (expectSpec.htmlTheme != null && probe.htmlTheme !== expectSpec.htmlTheme) {
    failures.push(`data-theme 期望 ${expectSpec.htmlTheme}，实际 ${probe.htmlTheme}`);
  }
  const visMap = Object.fromEntries((probe.elements || []).map((e) => [e.id, e.visible]));
  for (const id of expectSpec.selectorVisible || []) {
    const key = id.replace(/^#/, '');
    if (!visMap[key]) failures.push(`期望可见 #${key}`);
  }
  for (const id of expectSpec.selectorHidden || []) {
    const key = id.replace(/^#/, '');
    if (visMap[key]) failures.push(`期望隐藏 #${key}`);
  }
  if (expectSpec.mtabNavOn != null) {
    const on = probe.mtabOn || [];
    if (!on.includes(expectSpec.mtabNavOn)) failures.push(`底栏未高亮 data-nav=${expectSpec.mtabNavOn}`);
  }
  if (expectSpec.localStorage) {
    for (const [k, v] of Object.entries(expectSpec.localStorage)) {
      if (storage[k] !== v) failures.push(`localStorage[${k}] 期望 ${JSON.stringify(v)}，实际 ${JSON.stringify(storage[k])}`);
    }
  }
  if (expectSpec.navShell) {
    const mobile = expectSpec.navShell === 'mobile';
    if (mobile) {
      if (probe.peachNavVisible) failures.push('移动壳：peach-nav 应隐藏');
      if (!probe.mtabVisible) failures.push('移动壳：mtab 应可见');
    } else if (expectSpec.navShell === 'desktop') {
      if (!probe.peachNavVisible) failures.push('桌面壳：peach-nav 应可见');
      if (probe.mtabVisible) failures.push('桌面壳：mtab 应隐藏');
    }
  }
  return failures;
}

/** 压缩快照供 LLM（文本，非图） */
function formatSnapshotForAi(snap) {
  if (!snap) return '';
  return JSON.stringify(
    { probe: snap.probe, a11y: snap.a11y },
    null,
    2,
  ).slice(0, 28000);
}

module.exports = {
  captureDomSnapshot,
  checkExpectDom,
  formatSnapshotForAi,
  pruneA11y,
};