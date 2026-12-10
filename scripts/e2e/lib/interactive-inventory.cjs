/** 在页面上下文中枚举可见可交互控件（供探索性 E2E / 报告 JSON） */
function interactiveInventoryPageFn() {
  const BLOCK = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'PATH']);
  const items = [];
  const seen = new Set();

  function visible(el) {
    if (!(el instanceof Element)) return false;
    if (BLOCK.has(el.tagName)) return false;
    if (el.closest('[hidden], template')) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 && rect.height < 1) return false;
    return true;
  }

  function labelOf(el) {
    const aria = el.getAttribute('aria-label');
    if (aria) return aria.trim();
    if (el.id) {
      const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (lbl && lbl.textContent) return lbl.textContent.trim();
    }
    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text) return text.slice(0, 120);
    if (el.value != null && String(el.value).trim()) return String(el.value).trim().slice(0, 80);
    return '';
  }

  function selectorHint(el) {
    if (el.id) return '#' + CSS.escape(el.id);
    const nav = el.getAttribute('data-nav');
    if (nav != null) return `[data-nav="${nav}"]`;
    const pwf = el.getAttribute('data-peach-wf');
    if (pwf != null) return `[data-peach-wf="${pwf}"]`;
    const name = el.getAttribute('name');
    if (name && el.tagName === 'INPUT') return `input[name="${name}"]`;
    return null;
  }

  function kind(el) {
    const tag = el.tagName.toLowerCase();
    const role = (el.getAttribute('role') || '').toLowerCase();
    if (tag === 'button' || role === 'button') return 'button';
    if (tag === 'a' && el.hasAttribute('href')) return 'link';
    if (tag === 'input') return 'input:' + (el.type || 'text');
    if (tag === 'select') return 'select';
    if (tag === 'textarea') return 'textarea';
    if (role === 'tab') return 'tab';
    if (role === 'checkbox' || el.type === 'checkbox') return 'checkbox';
    if (el.classList.contains('gf-btn')) return 'gf-btn';
    if (el.hasAttribute('onclick') || el.getAttribute('tabindex') === '0') return 'clickable';
    return 'other';
  }

  const nodes = document.querySelectorAll(
    'button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="link"], .gf-btn, [data-nav], [data-peach-wf], .ric, .mtab, label[for]'
  );
  nodes.forEach((el) => {
    if (!visible(el)) return;
  if (seen.has(el)) return;
    seen.add(el);
    const disabled = !!(el.disabled || el.getAttribute('aria-disabled') === 'true');
    items.push({
      kind: kind(el),
      tag: el.tagName.toLowerCase(),
      id: el.id || '',
      name: el.getAttribute('name') || '',
      type: el.getAttribute('type') || '',
      href: el.getAttribute('href') || '',
      label: labelOf(el),
      selector: selectorHint(el),
      disabled,
      inModal: !!el.closest('#modal.show, #smartModal.show, #ritualModal.show, .modal-mask.show'),
    });
  });
  return {
    url: location.href,
    hash: location.hash,
    view: document.body.getAttribute('data-view') || '',
    count: items.length,
    items,
  };
}

module.exports = { interactiveInventoryPageFn };