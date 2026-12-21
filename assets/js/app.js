/* ============ 初始化（仅浏览器） ============ */
if (typeof document !== 'undefined') {
  (function init() {
    const d = TODAY;
    const wd = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
    document.getElementById('todayLine').textContent =
      `今天 ${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 · 星期${wd}`;
    bindAppShell();
    try { mountPeachShellChrome(); } catch (e) { }
    renderAppTitle();
    initDemoSelect();
    // v8.49：仅小满主题；旧 linear/raycast/rpg 缓存由 gf-tokens 迁移为 peach
    try { localStorage.setItem('goalflow.theme', 'peach'); } catch (e) { }
    // 明暗模式切换（含旧缓存兜底：无 GF.toggleMode 时也能生效）
    const mt = document.getElementById('modeToggle');
    if (mt) {
      const curMode = (GF.mode || document.documentElement.dataset.mode || 'dark');
      mt.textContent = (curMode === 'light') ? '☀' : '☾';
      mt.onclick = () => {
        if (GF.toggleMode) { GF.toggleMode(); afterThemeApply(); return; }
        const next = (curMode === 'light') ? 'dark' : 'light';
        try { localStorage.setItem('goalflow.mode', next); } catch (e) { }
        location.reload();
      };
    }
    // 主题/模式即时落地后的本地刷新：reload 成功时会被覆盖，被 WebView 拦截时保证 UI 与色板正确
    function afterThemeApply() {
      VE.quick.color = PALETTE_UR[2];
      VE.major.color = PALETTE_UR[0];
      VE.trap.color = PALETTE_UR[3];
      const dm = document.documentElement.dataset.mode;
      const dt = document.documentElement.dataset.theme;
      if (mt) mt.textContent = (dm === 'light') ? '☀' : '☾';
      try { mountPeachShellChrome(); } catch (e) { }
      syncTop();
    }
    // v6.6 画布"适应宽度"切换（移动端把 SVG 缩放到容器宽度，再点恢复原始像素）
    const btnFit = document.getElementById('btnFitWidth');
    const canvasWrap = document.getElementById('canvasWrap');
    if (btnFit && canvasWrap) {
      btnFit.onclick = () => {
        canvasWrap.classList.toggle('fit');
        btnFit.classList.toggle('on', canvasWrap.classList.contains('fit'));
        btnFit.textContent = canvasWrap.classList.contains('fit') ? '↔ 原始尺寸' : '↔ 适应宽度';
        try { syncMobileCanvasWrapHeight(); } catch (e) { }
      };
    }
    // v8.33：图例「?」+ 规划/AI 子导航；移动端默认适应宽度，避免图区纵向嵌套滚动
    try { bindCanvasHelp(); } catch (e) { }
    try { bindAiPlanSubnav(); } catch (e) { }
    try { bindInsightsSubnav(); } catch (e) { }
    try { ensureMobileCanvasFit(); } catch (e) { }
    // v6.4 移动端快速捕捉入口
    const mtabCap = document.getElementById('mtabCapture'); if (mtabCap) mtabCap.onclick = quickCapture;
    // 全局搜索入口（顶栏按钮 + Ctrl+K / 斜杠快捷键）
    const bSearch = document.getElementById('btnSearch'); if (bSearch) bSearch.onclick = openGlobalSearch;
    const bSearchMore = document.getElementById('btnSearchMore'); if (bSearchMore) bSearchMore.onclick = openGlobalSearch;
    // v8.43：移动 ⋯ 并入 ☰ 抽屉；v8.51：备份只在基础设置
    const sideSearch = document.getElementById('sideSearch');
    if (sideSearch) sideSearch.onclick = () => {
      const dx = document.getElementById('btnDrawerClose');
      if (dx) dx.click();
      openGlobalSearch();
    };
    const sideMode = document.getElementById('sideMode');
    const modeBtn = document.getElementById('modeToggle');
    if (sideMode && modeBtn) sideMode.onclick = () => modeBtn.click();
    const sideIcs = document.getElementById('sideExportIcs');
    const sideIcsSrc = document.getElementById('btnExportIcs');
    if (sideIcs && sideIcsSrc) sideIcs.onclick = () => sideIcsSrc.click();
    // 移动端「⋯ 更多」菜单：展开时把下拉框夹在视口内（避免负偏移跑出页面），点击外部/动作后收起
    const tbMore = document.getElementById('tbMoreMenu');
    if (tbMore) {
      const drop = tbMore.querySelector('.tb-drop');
      const placeDrop = () => {
        if (!tbMore.open) { drop.style.left = drop.style.top = drop.style.right = ''; return; }
        const tr = tbMore.getBoundingClientRect();
        const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
        const w = drop.offsetWidth, h = drop.offsetHeight;
        const left = Math.min(Math.max(8, tr.right - w), Math.max(8, vw - w - 8));
        let top = tr.bottom + 6;
        if (top + h > vh - 8) top = Math.max(8, tr.top - h - 6);
        drop.style.right = 'auto';
        drop.style.left = (left - tr.left) + 'px';
        drop.style.top = (top - tr.top) + 'px';
      };
      tbMore.addEventListener('toggle', placeDrop);
      window.addEventListener('resize', () => { if (tbMore.open) placeDrop(); });
      document.addEventListener('click', (e) => {
        if (tbMore.open && !tbMore.contains(e.target)) tbMore.open = false;
      });
      if (drop) drop.addEventListener('click', (e) => {
        if (e.target.closest('button')) tbMore.open = false;
      });
    }
    document.getElementById('btnParse').onclick = doParse;
    document.getElementById('btnDemo').onclick = loadDemo;
    document.getElementById('btnClear').onclick = clearAll;
    document.getElementById('btnExport').onclick = exportPNG;
    document.getElementById('showNoise').onchange = renderCanvas;
    // 移动端时间尺度下拉（与 zoombar 按钮双向同步）
    const zoombarSelect = document.getElementById('zoombarSelect');
    if (zoombarSelect) {
      zoombarSelect.onchange = () => {
        state.scale = zoombarSelect.value || 'all';
        document.querySelectorAll('#zoombar button[data-scale]').forEach(x => x.classList.toggle('on', x.dataset.scale === state.scale));
        afterChange();
      };
    }
    // v7.6: 移动端视角切换下拉菜单
    const viewbarSelect = document.getElementById('viewbarSelect');
    if (viewbarSelect) {
      viewbarSelect.onchange = () => {
        state.viewMode = viewbarSelect.value || 'sankey';
        const sub = document.getElementById('canvasSub');
        const subs = {
          sankey: '条带宽度 = 重要性 · 颜色 = 紧急性 · 金色 = Top1',
          network: '节点 = 目标 · 连线 = 父子 · 半径 ≈ 重要度',
          kanban: '看板 = 四象限列 · 卡片可点选高亮',
          heatmap: '365 天叶子完成热力（越深越多）',
          calendar: '日历 · 每格 = 一天：底色 = 加权热力（完成40/时长30/打卡15/能量15），✓⏱🔥 = 当日实况，● = 到期项 · 点格子看详情、「定位」到规划树或钉为 Top1',
          mindmap: '脑图 = 目标树层次 · 百分比 = 子树/指标进度',
        };
        if (sub) sub.textContent = subs[state.viewMode] || subs.sankey;
        renderCanvas();
      };
    }
    document.querySelectorAll('#viewbar button').forEach(b => {
      b.onclick = () => {
        state.viewMode = b.dataset.view || 'sankey';
        document.querySelectorAll('#viewbar button').forEach(x => x.classList.toggle('on', x === b));
        // v7.6: 同步移动端 select
        if (viewbarSelect) viewbarSelect.value = state.viewMode;
        const sub = document.getElementById('canvasSub');
        const subs = {
          sankey: '条带宽度 = 重要性 · 颜色 = 紧急性 · 金色 = Top1',
          network: '节点 = 目标 · 连线 = 父子 · 半径 ≈ 重要度',
          kanban: '看板 = 四象限列 · 卡片可点选高亮',
          heatmap: '365 天叶子完成热力（越深越多）',
          calendar: '日历 · 每格 = 一天：底色 = 加权热力（完成40/时长30/打卡15/能量15），✓⏱🔥 = 当日实况，● = 到期项 · 点格子看详情、「定位」到规划树或钉为 Top1',
          mindmap: '脑图 = 目标树层次 · 百分比 = 子树/指标进度',
        };
        if (sub) sub.textContent = subs[state.viewMode] || subs.sankey;
        renderCanvas();
      };
    });
    const qw = document.getElementById('btnQuickWin');
    if (qw) qw.onclick = () => { state.quadQuickWin = !state.quadQuickWin; afterChange(); };
    document.querySelectorAll('#zoombar button[data-scale]').forEach(b => {
      b.onclick = () => {
        state.scale = b.dataset.scale;
        document.querySelectorAll('#zoombar button[data-scale]').forEach(x => x.classList.toggle('on', x === b));
        if (zoombarSelect) zoombarSelect.value = state.scale;
        afterChange();
      };
    });
    // 视图导航：rail / 侧栏 [data-nav] 按钮
    document.querySelectorAll('[data-nav]').forEach(b => {
      b.onclick = () => switchView(b.dataset.nav);
    });
    // 侧栏「仪式」入口
    const bindRit = (id, fn) => { const rb = document.getElementById(id); if (rb) rb.onclick = fn; };
    bindRit('sideMorning', () => openRitualModal('morning'));
    bindRit('sideEvening', () => openRitualModal('evening'));
    bindRit('sideWeekPlan', () => openWeekPlan());
    bindRit('sideWeekReview', () => openWeekReview());
    bindRit('sideHistory', () => openHistory());   // v8.12 仪式历史
    bindRit('sideSettings', () => openSettingsModal()); // v8.20 基础设置
    bindRit('sideTodayHub', () => openTodayScheduleHub()); // 切换内联页，移动端冒泡给抽屉收起
    // URL 深链：#/today|plan|insights|history|ai 切视图；#day|week|month|year|all 设尺度并跳到「归纳洞察」
    // #calendar 或 #cal=2026-11-24 → 直接进「归纳洞察 · 日历视角」并选中该日
    const applyHashRoute = () => {
      const raw = (location.hash || '').replace(/^#\/?/, '');
      if (Object.prototype.hasOwnProperty.call(VIEWS, raw)) {
        switchView(raw, { silent: true });
        return true;
      }
      const calM = raw.match(/^cal=(\d{4})-(\d{2})-(\d{2})$/);
      if (calM && dateKey(new Date(+calM[1], +calM[2] - 1, +calM[3])) !== raw.slice(4)) return false;
      if (raw === 'calendar' || calM) {
        state.viewMode = 'calendar';
        if (calM) {
          calSelDk = raw.slice(4); calMonth = new Date(+calM[1], +calM[2] - 1, 1);
          state.scale = 'month';
        }
      } else if (['all', 'day', 'week', 'month', 'year'].includes(raw)) state.scale = raw;
      else return false;
      document.querySelectorAll('#viewbar button').forEach(b => b.classList.toggle('on', b.dataset.view === state.viewMode));
      document.querySelectorAll('#zoombar button[data-scale]').forEach(b => b.classList.toggle('on', b.dataset.scale === state.scale));
      if (viewbarSelect) viewbarSelect.value = state.viewMode;
      if (zoombarSelect) zoombarSelect.value = state.scale;
      // 日历和尺度链接都指向画布；保留原片段，复制或刷新后仍指向同一位置。
      setInsightsSubTab('flow');
      switchView('insights', { silent: true });
      return true;
    };
    const keyIn = document.getElementById('llmKey');
    if (keyIn) {
      try { const k = localStorage.getItem(LLM_KEY_STORAGE); if (k) keyIn.value = k; } catch (e) { }
      const saveKeyBtn = document.getElementById('btnSaveKey');
      if (saveKeyBtn) saveKeyBtn.onclick = () => { try { localStorage.setItem(LLM_KEY_STORAGE, keyIn.value.trim()); LLM_KEY = keyIn.value.trim(); } catch (e) { } showToast('已保存（仅存于本机浏览器）'); };
    }
    // v8.35：顶栏不再放回顾/设置（走侧栏）；横幅仍是情境入口
    const reviewBanner = document.getElementById('btnReviewBanner');
    if (reviewBanner) reviewBanner.onclick = openWeekReview;
    document.getElementById('btnDismissBanner').onclick = () => {
      state.meta.bannerDismissedWeek = weekKey(); saveMeta(); renderReviewBanner();
    };
    const icsBtn = document.getElementById('btnExportIcs');
    if (icsBtn) icsBtn.onclick = () => exportICS();
    const syncBtn = document.getElementById('btnSyncTree');
    if (syncBtn) syncBtn.onclick = () => { syncTreeToInput(); showToast('已将树形结构同步到左侧文本框'); };
    // v8.51：恢复文件选择器仅由设置内「恢复备份」触发
    const fin = document.getElementById('importFile');
    if (fin) fin.onchange = () => { if (fin.files && fin.files[0]) importBackup(fin.files[0]); fin.value = ''; };
    // sideSettings 由 bindRit 绑定；勿重复
    fsInit();
    const loaded = load();
    reconcileTodayWfFilter();
    if (loaded) {
      // v8.23: 隔夜重开也要换日清陈旧 time（不只靠 30s 轮询）
      try { rolloverTodayState(); } catch (e) { }
      afterChange();
    }
    else {
      // v6.3 新手引导：首次使用（无任何已存数据）自动载入示例 + 显示三步引导卡
      try {
        ensureScoreMeta();
        if (!state.meta.firstSeenAt) state.meta.firstSeenAt = Date.now();
        ensureJourneyMeta();
        state.meta.journey.startedWithDemo = true;
        saveMeta();
        loadDemo({ keepView: true });
      }
      catch (e) { afterChange(); }
    }
    try {
      initCloudSyncHooks();
      ensureCloudSyncPrefs();
      const cs = state.meta.prefs.cloudSync;
      if (cloudSyncEnabled() && ensureSyncMeta().pending) {
        scheduleCloudPush();
      } else if (cloudSyncEnabled() && cs.pullOnStart && typeof navigator !== 'undefined' && navigator.onLine !== false) {
        pullCloudState({ apply: 'ifServerNewer' }).catch(() => {});
      }
    } catch (cloudBoot) {
      console.warn('[GoalFlow] 云同步启动', cloudBoot);
    }
    if (!applyHashRoute()) switchView(loaded ? currentView() : 'today', { silent: true });
    window.addEventListener('hashchange', applyHashRoute);
    window.goalflowStorageReport = storageReport;
    // 编辑入口负责提交；退出时全量保存会用旧标签页的内存覆盖新存档。
    // 换日拒写时不消费新一天的提醒，等下一次轮询或唤醒重试。
    const wakeCheck = () => {
      try {
        const rolled = refreshTodayIfNeeded();
        try { refreshDaypartChrome(); } catch (e) { }
        if (rolled === null) return;
        tickReminders();
        tickRitualAlarms();
        if (state.pomo && state.pomo.active) renderPomoBar();
      } catch (e) { console.warn('[GoalFlow] 唤醒刷新失败', e); }
    };
    setInterval(wakeCheck, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wakeCheck(); });
    window.addEventListener('pageshow', wakeCheck);
    window.addEventListener('focus', wakeCheck);
    wakeCheck();
    // Esc 关闭弹窗 + v6.4 全局快捷键
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-mask[style*="display: block"], .modal-mask[style*="display:block"]').forEach(m => {
          m.style.display = 'none';
        });
        return;
      }
      // v6.4 快捷键：1/2/3 切视图 · t 回今日 · c 捕捉 · 空格 番茄暂停
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); openGlobalSearch(); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tg = e.target;
      if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
      // 弹窗打开时不响应（Esc 除外）
      if (document.querySelector('.modal-mask.show, .modal-mask[style*="display: block"], .modal-mask[style*="display:block"]')) return;
      const viewKeys = { '1': 'today', '2': 'plan', '3': 'insights', '4': 'ai' };
      if (viewKeys[e.key]) { e.preventDefault(); switchView(viewKeys[e.key]); return; }
      if (e.key === 't' || e.key === 'T') { e.preventDefault(); switchView('today'); return; }
      if (e.key === 'c' || e.key === 'C') { e.preventDefault(); quickCapture(); return; }
      if (e.key === '/') { e.preventDefault(); openGlobalSearch(); return; }
      if (e.key === ' ' && state.pomo && state.pomo.active) { e.preventDefault(); togglePomoPause(); return; }
    });
    // v6.6 键盘弹出时把输入框滚入视口（避免被键盘挡住）
    document.addEventListener('focusin', e => {
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) {
        const scroll = document.querySelector('.main-scroll');
        if (scroll) setTimeout(() => { try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }, 350);
      }
    });
    // v6.6 四象限卡片触屏拖动（长按 250ms 后跟随手指，松手归位）
    document.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch') return;
      const qh = e.target.closest('.qh');
      if (!qh) return;
      const card = qh.closest('.qcard');
      if (!card) return;
      const id = qh.dataset.id;
      let startX = e.clientX, startY = e.clientY, dragging = false;
      const timer = setTimeout(() => {
        dragging = true;
        card.classList.add('dragging');
        try { qh.setPointerCapture(e.pointerId); } catch (e) {}
      }, 250);
      const onMove = ev => {
        if (dragging) return;
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 10) { clearTimeout(timer); }
      };
      const finish = ev => {
        clearTimeout(timer);
        if (dragging) {
          try { qh.releasePointerCapture(e.pointerId); } catch (e) {}
          card.classList.remove('dragging');
          const el = document.elementFromPoint(ev.clientX, ev.clientY);
          const drop = el && el.closest && el.closest('.qdrop');
          if (drop && drop.dataset.q) applyQuadDrop(id, drop.dataset.q);
        }
        qh.removeEventListener('pointermove', onMove);
        qh.removeEventListener('pointerup', finish);
        qh.removeEventListener('pointercancel', finish);
      };
      qh.addEventListener('pointermove', onMove);
      qh.addEventListener('pointerup', finish);
      qh.addEventListener('pointercancel', finish);
    });
    // v7.2 AI 分析视图初始化
    initAIDecomposeHandlers();
    requestAnimationFrame(() => { document.body.classList.add('is-ready'); });
  })();
}

/* ============ 导出纯函数供测试 ============ */
if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = {
    parseText, parseDeadline, focusScore, category, applySuggestions, computeTree, recomputeSchedule,
    treeOrder, pickTop, pickRanked, leafProgress, subtreeProgress, urColor, buildView, sankeyLayout,
    wrapLabel, inferScale, smartEval, smartQuestions, decomposeSuggestions, serializeNodes, weekKey,
    computeWeekStats, computePeriodStats, ensureVE, isQuickWin, inferRecur, parseEstimateMinutes, metricProgress, paceStatus, backlogLanes, exportICS, nodesToIndentedText, periodKey,
    scoreDoneItem, scorePomoItem, scoreGrade, todayScore, scoreForDk, summarizeScoreEntries,
    dkWeekLabel, historyMorningDays, historyEveningDays, historyWeekPlans, historyReviews, openHistory,
    timeAudit, timeAuditBetween, rocksDoneSnapshot, rockDoneFromSnapOrLive, weekPlanCandidates, adoptPendingAction,
    purgeNodeRefs, restoreNodeRefs, purgeWorkflowRefs, purgeCurrentTreeRefs, setNodeDone, appendScore, completionByDay,
    stagnationAlerts, stagnantDays, energyCurve, energyBucketNow, logEnergy,
    focusScoreParts, pickNextTopId, scoreOfDoneEntry, splitStaleOverdue, overdueLeaves, projectKrNodes, isNodeParked, isNodeWaiting, isNodeBlocked, habitStrength, habitWeekLog,
    setNodeDeadline, convertDuePlanDate, habitRecurrence, habitTarget, habitDueToday, isRecurringTask, recurringTaskDueToday,
    textMatchesHabitAnchor, habitAnchorFiredToday, markHabitAnchorFired, fireHabitAnchorsFromText, todayProgressCounts,
    resolveTimeConflicts, ensureTodayTimeResolved, todayExecutionPoolFor, backfillAISchedule,
    insertAITasks, validAITaskBatch,
    nextFreeTimeToday, packTodayExecSchedule, packTomorrowPlanDates, isSchedulableExecLeaf, ensureMitLeadsSchedule, ensureTodayMitHasStartTime,
    syncTop, todaySchedulePoolAll, todayMergedScheduleEntries, resolveTodayStreamMit, todayTimelineStreamEntries,
    renderTodayTimelineStreamHtml, todayGreetingText, daypartCopy, proposedStartLabel,
    remindAtFromTime, ensureRemindDefaults, workflowColor, WF_COLORS,
    scrubStaleTodayTimes, stampNodeTimeDk, compareHm, hmToMin, sortTodayExecEntries, toggleTodayListPin, todayListPinsFor, applyCalibratedBuffer, rolloverTodayState,
    modalHeadHtml, modalFootHtml, buildModalHtml, openModalMask, foldSectionHtml, emptyStateHtml, rowChrome, gfIcon, isLightMode, svgDimStroke, svgDimFill, svgDimFillStrong, confirmModal, submitOnEnter,
    prefsSimpleMode, ensureScoreMeta, ensureDeviceId, ensureSyncMeta, bumpSyncRevision, syncSimpleModeClass,
    ensureCloudSyncPrefs, cloudSyncEnabled, normalizeApiBase, pickIfRevision, parseGoalflowEnvelope,
    shouldAutoPullServerNewer, scheduleCloudPush, pushCloudState, pullCloudState, initCloudSyncHooks,
    cloudSyncStatusLine, ensureSyncOwner, resetSyncOwner, GOALFLOW_SYNC_OWNER_KEY, CLOUD_SYNC_DEFAULT_API,
    exportSyncSnapshot,
    ancestorChainIds, todaySkipKey, todaySkipsFor, isTodaySkipped, skipTodayCandidate, filterUnskippedCandidates,
    inboxFreshDays, prefsRestRemind, prefsChainHighlight, expireStaleInbox, buildDayTimelineBlocks, restMinutesForPomo,
    searchAll, skipTodayMit,
    addInbox, clarifyInbox, inboxPending, planVsActual,
    archiveWorkflow, unarchiveWorkflow, isWorkflowComplete, activeWorkflows,
    todayWfFilterId, setTodayWfFilter, clearTodayWfFilter, todayWfFilterBlocks, toggleTodayWfFilter,
    setTodaySubview, openTodayScheduleHub,
    workflowsOrderedForToday, workflowTodayRank, moveWorkflowTodayOrder, applyWorkflowTodayOrderMove,
    allowOverdueMakeupForWorkflow,
    todayAggregatedPool, dayPlanFeasibilityAll, todayExecutionPoolFor,
    openCommitCard, togglePomoPause, startPomo, stopPomo, quickCapture,
    getLLMKey, getLLMBaseUrl, getLLMModel, resolveLLMChatUrl, callLLM, lastLLMError, persistLLMConfig,
    globalCapacityHours, weekCapGlobal, weekPlanFeasibility, weekCap, dayCap, capacitySettings, winsTotalHours,
    clipWinsToGlobal, clipProjectWinsToGlobals, globalTimeWindows,
    save, saveMeta, setStoredMeta,
    __testState: () => state,
    GoalFlowTheme: typeof GoalFlowTheme !== 'undefined' ? GoalFlowTheme : GF,
  };
}
