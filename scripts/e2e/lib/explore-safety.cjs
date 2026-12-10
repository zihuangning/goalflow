/** 全量探索：是否允许自动点击/填表（跳过破坏性主操作） */
const DANGER_LABEL = /删除|恢复|覆盖|清空|导入|导出|格式化|放弃|撤销全部|清除|恢复备份|开始一天|保持计划|拆解\s*→|AI\s*分解|去调整今日|一键清空/i;
/** 易打开大型弹窗/子视图，自动化难以可靠退出 → 跳过点击（改用手动或 MCP 单测） */
const MODAL_OPENER_LABEL = /今日汇总|晨计划|晚总结|周计划|周回顾|基础设置|🔍\s*搜索|新建项目|叶子清单|快速捕捉|去设置|去规划|API\s*Key|SMART\s*体检|更多方式/i;
const DANGER_ID = /^(btnClear|gsDelete|import|export|restore|clearAll)/i;
const SAFE_INPUT_TYPES = new Set(['text', 'search', 'number', 'email', 'url', 'tel', '']);

/**
 * @param {{ kind?: string, label?: string, id?: string, disabled?: boolean, type?: string }} item
 */
function exploreClickAllowed(item) {
  if (!item || item.disabled) return { allow: false, reason: 'disabled' };
  const label = String(item.label || '');
  const id = String(item.id || '');
  if (DANGER_ID.test(id)) return { allow: false, reason: 'danger-id' };
  if (DANGER_LABEL.test(label)) return { allow: false, reason: 'danger-label' };
  if (MODAL_OPENER_LABEL.test(label)) return { allow: false, reason: 'modal-opener' };
  const kind = String(item.kind || '');
  if (kind.startsWith('input:')) {
    const t = (item.type || kind.split(':')[1] || 'text').toLowerCase();
    if (t === 'password' || t === 'file' || t === 'hidden' || t === 'checkbox' || t === 'radio') {
      return { allow: false, reason: 'input-skip-type' };
    }
    if (!SAFE_INPUT_TYPES.has(t)) return { allow: false, reason: 'input-unsafe-type' };
    return { allow: true, mode: 'fill', reason: 'text-fill' };
  }
  if (kind === 'textarea') return { allow: true, mode: 'fill', reason: 'textarea-fill' };
  if (kind === 'checkbox' || kind === 'select') return { allow: false, reason: 'toggle-skip' };
  return { allow: true, mode: 'click', reason: 'click' };
}

function slug(s, max = 48) {
  return String(s || 'el')
    .replace(/[^\w\u4e00-\u9fff-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max) || 'el';
}

module.exports = { exploreClickAllowed, slug, DANGER_LABEL, MODAL_OPENER_LABEL };