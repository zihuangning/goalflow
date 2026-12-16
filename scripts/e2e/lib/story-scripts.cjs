/** Story page.evaluate 白名单（仅测试夹具/旅程，禁止破坏性清库） */

function storyScriptMap() {
  return {
    chainHighlightOn() {
      state.meta.prefs = state.meta.prefs || {};
      state.meta.prefs.chainHighlight = true;
      saveMeta();
      afterChange();
    },
    openSettings() {
      openSettingsModal();
    },
    openSettingsBackup() {
      openSettingsModal({ highlightBackup: true });
    },
    openEveningRitual() {
      openRitualModal('evening');
    },
    openMorningRitual() {
      openRitualModal('morning');
    },
    openTodayHub() {
      if (typeof openTodayScheduleHub !== 'function') throw new Error('openTodayScheduleHub missing');
      openTodayScheduleHub();
    },
    ensureJourneyScopeStrip() {
      ensureScoreMeta();
      state.meta.journey = state.meta.journey || {};
      state.meta.journey.scopeHintDismissed = false;
      saveMeta();
      try { renderTodayJourneyBar(); } catch (e) { }
    },
    openProjectEditWfA() {
      openWorkflowMetaModal('edit', 'wfA');
    },
    openProjectEditWfB() {
      openWorkflowMetaModal('edit', 'wfB');
    },
    clearLLMKey() {
      try { localStorage.removeItem('gf_llm_key'); } catch (e) { }
    },
    /** 测试：昨夜 tomorrowMit.forDate=明日；晨间只认 forDate===今日，模拟「睡到预选日」 */
    syncTomorrowMitForMorning() {
      ensureScoreMeta();
      const tm = state.meta.tomorrowMit;
      if (!tm || !tm.nodeId) throw new Error('no tomorrowMit to sync');
      tm.forDate = dateKey();
      saveMeta();
    },
    applyStudyTemplate() {
      ensureWorkflows();
      createWorkflow({ name: '📚 学习考试', tags: ['学习'], startDate: dateKey(), endDate: dateKey() });
      const tpl = WF_TEMPLATES.find((t) => t.id === 'study');
      if (tpl) applyWorkflowTemplate(tpl, { name: '📚 学习考试' }, { silent: true });
    },
    toggleT09Done() {
      const w = state.workflows.find((x) => x.id === 'wfA');
      const n = (w && w.nodes || []).find((x) => x.id === 't09');
      if (n) setNodeDone(n, !n.done);
    },
    startPomoWfAT09() {
      const w = state.workflows.find((x) => x.id === 'wfA');
      const n = (w && w.nodes || []).find((x) => x.id === 't09');
      if (n) startPomo(25, { nodeId: n.id, wfId: 'wfA' });
    },
    cancelPomoIfAny() {
      if (state.pomo && state.pomo.nodeId) {
        state.pomo.nodeId = null;
        state.pomo.wfId = null;
        afterChange();
      }
    },
    simpleModeOn() {
      state.meta.prefs = state.meta.prefs || {};
      state.meta.prefs.simpleMode = true;
      saveMeta();
      afterChange();
    },
    simpleModeOff() {
      state.meta.prefs = state.meta.prefs || {};
      state.meta.prefs.simpleMode = false;
      saveMeta();
      afterChange();
    },
    seedInboxItem() {
      ensureScoreMeta();
      state.meta.inbox = state.meta.inbox || [];
      state.meta.inbox.push({
        id: 'story-inbox-1',
        text: 'Story 收件箱条目',
        status: 'inbox',
        capturedAt: Date.now(),
        wfId: state.activeWorkflowId,
      });
      saveMeta();
      afterChange();
    },
    revealInboxClarify() {
      revealInboxClarify();
    },
    openFullAttentionPanel() {
      if (typeof openFullAttentionPanel !== 'function') throw new Error('openFullAttentionPanel missing');
      openFullAttentionPanel();
    },
    pinMitT14() {
      setGlobalMitPin('wfA', 't14');
      state.topId = 't14';
      state.topWfId = 'wfA';
      const pool = todaySchedulePoolAll();
      syncTop(pool);
      save();
      afterChange();
    },
    scrubCrossDayT09() {
      const n = state.nodes.find((x) => x.id === 't09');
      if (n) {
        const y = new Date();
        y.setDate(y.getDate() - 1);
        const pad = (x) => (x < 10 ? '0' + x : '' + x);
        n.timeDk = y.getFullYear() + '-' + pad(y.getMonth() + 1) + '-' + pad(y.getDate());
        n.time = '08:00';
      }
      scrubStaleTodayTimes(state.nodes, dateKey());
      afterChange();
    },
    rejectBadImportDryRun() {
      /* 仅验证函数存在，不写入 */
      if (typeof importBackupText !== 'function') throw new Error('importBackupText missing');
    },
    openWeekPlanPanel() {
      if (typeof openWeekPlan !== 'function') throw new Error('openWeekPlan missing');
      openWeekPlan();
    },
    openWeekReviewPage() {
      if (typeof openWeekReview !== 'function') throw new Error('openWeekReview missing');
      openWeekReview();
    },
    assertWeekPlanCommitted() {
      const plan = (state.meta.weekPlans || {})[weekKey()];
      if (!plan || !(plan.rocks || []).length) throw new Error('week plan rocks empty');
    },
    armPullForwardPrompt() {
      const pad = (n) => (n < 10 ? '0' + n : '' + n);
      const hm = (mins) => pad(Math.floor(mins / 60) % 24) + ':' + pad(mins % 60);
      ensureScoreMeta();
      // 每日窗口分钟数上限 720。12:00 起正好盖到午夜，晚上仍有空档可前移。
      const wide = { wins: [{ start: '12:00', mins: 720 }] };
      state.meta.capacity = Object.assign({}, state.meta.capacity, { wfA: wide, wfB: wide });
      const nowM = new Date().getHours() * 60 + new Date().getMinutes();
      const winStart = 12 * 60;
      const winEnd = winStart + 720;
      const dur = 15;
      const floor = nowM + 5;
      if (floor > winEnd - dur) throw new Error('已过可排窗口');
      let start = Math.max(winStart, nowM - dur + 10);
      if (start > winEnd - dur - 30) throw new Error('剩余窗口放不下前移');
      const laterMin = Math.max(start + 30, floor + dur + 10);
      if (laterMin >= winEnd) throw new Error('后续任务超出窗口');
      const wf = (state.workflows || []).find((w) => w.id === 'wfA');
      const wfB = (state.workflows || []).find((w) => w.id === 'wfB');
      const t09 = wf && (wf.nodes || []).find((n) => n.id === 't09');
      const t11 = wf && (wf.nodes || []).find((n) => n.id === 't11');
      const t14 = wf && (wf.nodes || []).find((n) => n.id === 't14');
      const b0930 = wfB && (wfB.nodes || []).find((n) => n.id === 'b0930');
      if (!t09 || !t11) throw new Error('fixture nodes missing');
      [t14, b0930].forEach((n) => {
        if (!n) return;
        n.time = '08:30';
        n.timeDk = dateKey();
        n.done = false;
        n.estimateMinutes = dur;
        delete n.timeLockDk;
      });
      const snap = hm(start);
      t09.time = snap;
      t09.timeDk = dateKey();
      t09.done = true;
      t09.estimateMinutes = dur;
      delete t09.timeLockDk;
      t11.time = hm(laterMin);
      t11.timeDk = dateKey();
      t11.done = false;
      t11.estimateMinutes = dur;
      t11.planDate = '';
      delete t11.timeLockDk;
      if (typeof offerPullForwardAfterEarlyFinish !== 'function') throw new Error('offerPullForward missing');
      offerPullForwardAfterEarlyFinish('wfA', 't09', snap, dur);
    },
    assertNoPageHScroll() {
      const doc = document.documentElement;
      if (doc.scrollWidth - doc.clientWidth > 2) {
        throw new Error('横向溢出 ' + doc.scrollWidth + '>' + doc.clientWidth);
      }
    },
  };
}

async function runStoryScript(page, name) {
  await page.evaluate((hook) => {
    const map = {
      chainHighlightOn() {
        state.meta.prefs = state.meta.prefs || {};
        state.meta.prefs.chainHighlight = true;
        saveMeta();
        afterChange();
      },
      openSettings() { openSettingsModal(); },
      openSettingsBackup() { openSettingsModal({ highlightBackup: true }); },
      openEveningRitual() { openRitualModal('evening'); },
      openMorningRitual() { openRitualModal('morning'); },
      openTodayHub() {
        if (typeof openTodayScheduleHub !== 'function') throw new Error('openTodayScheduleHub missing');
        openTodayScheduleHub();
      },
      ensureJourneyScopeStrip() {
        ensureScoreMeta();
        state.meta.journey = state.meta.journey || {};
        state.meta.journey.scopeHintDismissed = false;
        saveMeta();
        try { renderTodayJourneyBar(); } catch (e) { }
      },
      openProjectEditWfA() {
        openWorkflowMetaModal('edit', 'wfA');
      },
      openProjectEditWfB() {
        openWorkflowMetaModal('edit', 'wfB');
      },
      clearLLMKey() {
        try { localStorage.removeItem('gf_llm_key'); } catch (e) { }
      },
      syncTomorrowMitForMorning() {
        ensureScoreMeta();
        const tm = state.meta.tomorrowMit;
        if (!tm || !tm.nodeId) throw new Error('no tomorrowMit to sync');
        tm.forDate = dateKey();
        saveMeta();
      },
      applyStudyTemplate() {
        ensureWorkflows();
        createWorkflow({ name: '📚 学习考试', tags: ['学习'], startDate: dateKey(), endDate: dateKey() });
        const tpl = WF_TEMPLATES.find((t) => t.id === 'study');
        if (tpl) applyWorkflowTemplate(tpl, { name: '📚 学习考试' }, { silent: true });
      },
      toggleT09Done() {
        const w = state.workflows.find((x) => x.id === 'wfA');
        const n = (w && w.nodes || []).find((x) => x.id === 't09');
        if (n) setNodeDone(n, !n.done);
      },
      startPomoWfAT09() {
        const w = state.workflows.find((x) => x.id === 'wfA');
        const n = (w && w.nodes || []).find((x) => x.id === 't09');
        if (n) startPomo(25, { nodeId: n.id, wfId: 'wfA' });
      },
      cancelPomoIfAny() {
        if (state.pomo && state.pomo.nodeId) {
          state.pomo.nodeId = null;
          state.pomo.wfId = null;
          afterChange();
        }
      },
      simpleModeOn() {
        state.meta.prefs = state.meta.prefs || {};
        state.meta.prefs.simpleMode = true;
        saveMeta();
        afterChange();
      },
      simpleModeOff() {
        state.meta.prefs = state.meta.prefs || {};
        state.meta.prefs.simpleMode = false;
        saveMeta();
        afterChange();
      },
      seedInboxItem() {
        ensureScoreMeta();
        state.meta.inbox = state.meta.inbox || [];
        state.meta.inbox.push({
          id: 'story-inbox-1', text: 'Story 收件箱条目', status: 'inbox', capturedAt: Date.now(), wfId: state.activeWorkflowId,
        });
        saveMeta();
        afterChange();
      },
      revealInboxClarify() {
        revealInboxClarify();
      },
      openFullAttentionPanel() {
        if (typeof openFullAttentionPanel !== 'function') throw new Error('openFullAttentionPanel missing');
        openFullAttentionPanel();
      },
      pinMitT14() {
        setGlobalMitPin('wfA', 't14');
        state.topId = 't14';
        state.topWfId = 'wfA';
        const pool = todaySchedulePoolAll();
        syncTop(pool);
        save();
        afterChange();
      },
      scrubCrossDayT09() {
        const n = state.nodes.find((x) => x.id === 't09');
        if (n) {
          const y = new Date();
          y.setDate(y.getDate() - 1);
          const pad = (x) => (x < 10 ? '0' + x : '' + x);
          n.timeDk = y.getFullYear() + '-' + pad(y.getMonth() + 1) + '-' + pad(y.getDate());
          n.time = '08:00';
        }
        scrubStaleTodayTimes(state.nodes, dateKey());
        afterChange();
      },
    rejectBadImportDryRun() {
      if (typeof importBackupText !== 'function') throw new Error('importBackupText missing');
    },
    openWeekPlanPanel() {
      if (typeof openWeekPlan !== 'function') throw new Error('openWeekPlan missing');
      openWeekPlan();
    },
    openWeekReviewPage() {
      if (typeof openWeekReview !== 'function') throw new Error('openWeekReview missing');
      openWeekReview();
    },
    assertWeekPlanCommitted() {
      const plan = (state.meta.weekPlans || {})[weekKey()];
      if (!plan || !(plan.rocks || []).length) throw new Error('week plan rocks empty');
    },
    armPullForwardPrompt() {
      const pad = (n) => (n < 10 ? '0' + n : '' + n);
      const hm = (mins) => pad(Math.floor(mins / 60) % 24) + ':' + pad(mins % 60);
      ensureScoreMeta();
      // 每日窗口分钟数上限 720。12:00 起正好盖到午夜，晚上仍有空档可前移。
      const wide = { wins: [{ start: '12:00', mins: 720 }] };
      state.meta.capacity = Object.assign({}, state.meta.capacity, { wfA: wide, wfB: wide });
      const nowM = new Date().getHours() * 60 + new Date().getMinutes();
      const winStart = 12 * 60;
      const winEnd = winStart + 720;
      const dur = 15;
      const floor = nowM + 5;
      if (floor > winEnd - dur) throw new Error('已过可排窗口');
      let start = Math.max(winStart, nowM - dur + 10);
      if (start > winEnd - dur - 30) throw new Error('剩余窗口放不下前移');
      const laterMin = Math.max(start + 30, floor + dur + 10);
      if (laterMin >= winEnd) throw new Error('后续任务超出窗口');
      const wf = (state.workflows || []).find((w) => w.id === 'wfA');
      const wfB = (state.workflows || []).find((w) => w.id === 'wfB');
      const t09 = wf && (wf.nodes || []).find((n) => n.id === 't09');
      const t11 = wf && (wf.nodes || []).find((n) => n.id === 't11');
      const t14 = wf && (wf.nodes || []).find((n) => n.id === 't14');
      const b0930 = wfB && (wfB.nodes || []).find((n) => n.id === 'b0930');
      if (!t09 || !t11) throw new Error('fixture nodes missing');
      [t14, b0930].forEach((n) => {
        if (!n) return;
        n.time = '08:30';
        n.timeDk = dateKey();
        n.done = false;
        n.estimateMinutes = dur;
        delete n.timeLockDk;
      });
      const snap = hm(start);
      t09.time = snap;
      t09.timeDk = dateKey();
      t09.done = true;
      t09.estimateMinutes = dur;
      delete t09.timeLockDk;
      t11.time = hm(laterMin);
      t11.timeDk = dateKey();
      t11.done = false;
      t11.estimateMinutes = dur;
      t11.planDate = '';
      delete t11.timeLockDk;
      if (typeof offerPullForwardAfterEarlyFinish !== 'function') throw new Error('offerPullForward missing');
      offerPullForwardAfterEarlyFinish('wfA', 't09', snap, dur);
    },
    assertNoPageHScroll() {
      const doc = document.documentElement;
      if (doc.scrollWidth - doc.clientWidth > 2) {
        throw new Error('横向溢出 ' + doc.scrollWidth + '>' + doc.clientWidth);
      }
    },
  };
    if (!map[hook]) throw new Error('unknown story script: ' + hook);
    map[hook]();
  }, name);
}

module.exports = { runStoryScript, storyScriptMap };