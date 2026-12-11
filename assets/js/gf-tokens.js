/**
 * GoalFlow 设计令牌（JS · 与 assets/css/tokens.css 同步）
 * @see docs/DESIGN-SYSTEM.md
 *
 * 主题机制（v5.1）：主题(theme) × 明暗模式(mode) 二维配置。
 *   THEMES[t].dark / THEMES[t].light 各注册一套 JS 色板（桑基/关系图/四象限颜色由此出）。
 *   本文件在 <head> 同步加载：读 localStorage → 写 <html data-theme data-mode> →
 *   把当前色板摊平到顶层（PALETTE_UR / CAT / COLORS），app.js 零改动。
 *   GoalFlowTheme.setTheme(name) / setMode(m) / toggleMode() 切换后刷新页面。
 */
(function (global) {
  'use strict';

  const THEME_STORAGE = 'goalflow.theme';
  const MODE_STORAGE = 'goalflow.mode';

  /* 每主题 × 每模式：PALETTE_UR(冷→暖 5 级) + noise + COLORS */
  const THEMES = {
    peach: {
      label: '小满 · 暖桃',
      /* 暗黑炭底 + 桃点缀（与 tokens.css peach dark 同步） */
      dark: {
        PALETTE_UR: ['#7a9ae0', '#e0a892', '#6aab7a', '#e0a85a', '#e07a95'],
        noise: '#8f8178',
        COLORS: {
          accent: '#e0a892', accent2: '#d4927a',
          gold: '#e0b84a', goldSoft: '#f0d78a',
          svgGlow: '#e0a892', scaleLabel: '#e0a892',
          smartGap: '#3a342f', gradSmartDot: ['#e0b84a', '#e0a892'],
        },
      },
      /* 浅色对齐 demos 小满暖桃；副色少砖红 */
      light: {
        PALETTE_UR: ['#5b7fd6', '#d88e73', '#5a9a6a', '#e0a05a', '#e07a95'],
        noise: '#b0a39c',
        COLORS: {
          accent: '#d88e73', accent2: '#c9957e',
          gold: '#c9a227', goldSoft: '#e8d48a',
          svgGlow: '#d88e73', scaleLabel: '#c9957e',
          smartGap: '#666666', gradSmartDot: ['#c9a227', '#d88e73'],
        },
      },
    },
  };

  const DEFAULT_THEME = 'peach';
  const DEFAULT_MODE = 'dark';

  function read(key, fallback, valid) {
    try {
      const v = localStorage.getItem(key);
      return valid(v) ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  let theme = read(THEME_STORAGE, DEFAULT_THEME, (v) => v === 'peach');
  if (theme !== 'peach') { theme = 'peach'; store(THEME_STORAGE, 'peach'); }
  let mode = read(MODE_STORAGE, DEFAULT_MODE, (v) => v === 'dark' || v === 'light');

  let palette = THEMES[theme][mode] || THEMES[theme].dark;

  /* 立即写入 <html data-theme data-mode>，抢在首次渲染前避免闪烁 */
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.mode = mode;
  }

  function store(key, val) {
    try { localStorage.setItem(key, val); } catch (e) {}
  }
  /* 就地刷新当前色板（PALETTE_UR / CAT / COLORS 均为副本，app.js 持有同一引用） */
  function refreshPalette() {
    palette = THEMES[theme][mode] || THEMES[theme].dark;
    PALETTE_UR.splice(0, PALETTE_UR.length, ...palette.PALETTE_UR);
    CAT.now.color = PALETTE_UR[4];
    CAT.core.color = PALETTE_UR[0];
    CAT.distract.color = PALETTE_UR[3];
    CAT.noise.color = palette.noise;
    Object.keys(COLORS).forEach((k) => delete COLORS[k]);
    Object.assign(COLORS, palette.COLORS);
  }
  /* 即时应用（不刷新页面）：先落地 dataset + 色板，保证即使 reload 被 WebView 拦截也能看到切换 */
  function applyTheme(name) {
    if (!THEMES[name]) return false;
    theme = name;
    store(THEME_STORAGE, name);
    if (typeof document !== 'undefined') document.documentElement.dataset.theme = name;
    refreshPalette();
    return true;
  }
  function applyMode(m) {
    if (m !== 'dark' && m !== 'light') return false;
    mode = m;
    store(MODE_STORAGE, m);
    if (typeof document !== 'undefined') document.documentElement.dataset.mode = m;
    refreshPalette();
    return true;
  }
  function setTheme(name) {
    if (!applyTheme(name)) return;
    location.reload();
  }
  function setMode(m) {
    if (!applyMode(m)) return;
    location.reload();
  }
  function toggleMode() {
    setMode(mode === 'dark' ? 'light' : 'dark');
  }

  const PALETTE_UR = palette.PALETTE_UR.slice();

  const CAT = {
    now: { key: 'now', label: '立即做 · 重要且紧急', color: PALETTE_UR[4] },
    core: { key: 'core', label: '核心投入 · 重要不紧急', color: PALETTE_UR[0] },
    distract: { key: 'distract', label: '干扰枝干 · 紧急不重要', color: PALETTE_UR[3] },
    noise: { key: 'noise', label: '噪音 · 不重要不紧急', color: palette.noise },
  };

  const COLORS = Object.assign({}, palette.COLORS);

  const STORAGE = {
    nodes: 'goalfocus.v4',
    nodesLegacy: 'goalfocus.v3',
    meta: 'goalfocus.meta.v1',
    llmKey: 'gf_llm_key',
    llmBase: 'gf_llm_base',
    llmModel: 'gf_llm_model',
    theme: THEME_STORAGE,
    mode: MODE_STORAGE,
  };

  const BTN = {
    primary: 'gf-btn gf-btn--primary',
    primarySm: 'gf-btn gf-btn--primary gf-btn--sm',
    cool: 'gf-btn gf-btn--primary gf-btn--cool',
    coolSm: 'gf-btn gf-btn--primary gf-btn--cool gf-btn--sm',
    ghost: 'gf-btn gf-btn--ghost',
    ghostSm: 'gf-btn gf-btn--ghost gf-btn--sm',
    ai: 'gf-btn gf-btn--ai',
    aiSm: 'gf-btn gf-btn--ai gf-btn--sm',
    sm: 'gf-btn gf-btn--sm',
    smPill: 'gf-btn gf-btn--sm gf-btn--pill',
    default: 'gf-btn',
  };

  global.GoalFlowTheme = {
    THEMES,
    theme,
    mode,
    setTheme,
    setMode,
    toggleMode,
    applyTheme,
    applyMode,
    PALETTE_UR,
    CAT,
    COLORS,
    STORAGE,
    BTN,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
