/* Playwright initScript：两项目顺位 wfA→wfB，各一今日叶且已排时 */
function installRankRepackFixtureScript() {
  return () => {
    if (sessionStorage.getItem('gf-e2e-rank-repack-seeded') === '1') return;
    sessionStorage.setItem('gf-e2e-rank-repack-seeded', '1');
    const pad2 = (n) => (n < 10 ? '0' + n : '' + n);
    const now = new Date();
    const DK = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dow = (t.getDay() + 6) % 7;
    t.setDate(t.getDate() - dow);
    const WK = t.getFullYear() + '-' + pad2(t.getMonth() + 1) + '-' + pad2(t.getDate());

    const mk = (id, parentId, text, time) => ({
      id, parentId, text, scale: 'day', time, timeDk: DK,
      im: 4, ur: 3, done: false, estimateMinutes: 60,
      deadline: '', deadlineDate: null, daysLeft: 0, overdue: false,
      recur: false, role: '', slot: '', planDate: '', tags: [],
    });

    const wfA_nodes = [
      { id: 'root', text: '根甲', parentId: null, im: 5, ur: 3, done: false },
      mk('a1', 'root', '甲任务', '09:00'),
    ];
    const wfB_nodes = [
      { id: 'rootB', text: '根乙', parentId: null, im: 5, ur: 3, done: false },
      mk('b1', 'rootB', '乙任务', '11:00'),
    ];

    const payload = JSON.stringify({
      activeWorkflowId: 'wfA',
      workflows: [
        { id: 'wfA', name: '项目甲', topId: null, nodes: wfA_nodes, startedAt: Date.now() - 86400000 },
        { id: 'wfB', name: '项目乙', topId: null, nodes: wfB_nodes, startedAt: Date.now() - 86400000 },
      ],
    });

    localStorage.setItem('goalfocus.workflows.v2', payload);
    localStorage.removeItem('goalflow.todayWfFilter');
    localStorage.setItem('goalflow.theme', 'peach');

    let meta = {};
    try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e) { meta = {}; }
    meta.ritual = Object.assign({}, meta.ritual, { on: false });
    meta.alarmFired = meta.alarmFired || {};
    meta.alarmFired['ritual|' + DK + '|morning'] = true;
    meta.alarmFired['ritual|' + DK + '|evening'] = true;
    meta.alarmFired['weekplan|' + WK] = true;
    meta.lastTodayDk = DK;
    meta.prefs = meta.prefs || {};
    meta.prefs.todayWfOrder = ['wfA', 'wfB'];
    meta.prefs.todayWfOverdueSlots = 2;
    meta.prefs.theme = 'peach';
    meta.capacity = {
      wfA: { wins: [{ start: '08:00', mins: 720 }] },
      wfB: { wins: [{ start: '08:00', mins: 720 }] },
    };
    localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
  };
}

module.exports = { installRankRepackFixtureScript };