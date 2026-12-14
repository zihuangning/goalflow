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
    };
    if (!map[hook]) throw new Error('unknown story script: ' + hook);
    map[hook]();
  }, name);
}

module.exports = { runStoryScript, storyScriptMap };