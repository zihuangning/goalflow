/* Playwright initScript：两项目 + 09/11/14（MIT=t14）+ 今日只看 wfA */
function installScheduleOrderFixtureScript() {
  return () => {
    if (sessionStorage.getItem('gf-e2e-schedule-order-seeded') === '1') return;
    sessionStorage.setItem('gf-e2e-schedule-order-seeded', '1');
    const pad2 = (n) => (n < 10 ? '0' + n : '' + n);
    const now = new Date();
    const DK = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dow = (t.getDay() + 6) % 7;
    t.setDate(t.getDate() - dow);
    const WK = t.getFullYear() + '-' + pad2(t.getMonth() + 1) + '-' + pad2(t.getDate());

    const mk = (id, parentId, text, time, im) => ({
      id, parentId, text, scale: 'day', time, timeDk: DK,
      im: im || 4, ur: 3, done: false, estimateMinutes: 15,
      deadline: '', deadlineDate: null, daysLeft: null, overdue: false,
      recur: false, role: '', slot: '', planDate: '', tags: [],
    });

    const wfA_nodes = [
      { id: 'root', text: '根', parentId: null, im: 5, ur: 3, done: false },
      mk('t09', 'root', '早九点任务', '09:00', 3),
      mk('t11', 'root', '十一点任务', '11:00', 3),
      mk('t14', 'root', 'MIT十四点', '14:00', 5),
    ];
    const wfB_nodes = [
      { id: 'rootB', text: '根乙', parentId: null, im: 5, ur: 3, done: false },
      mk('b0930', 'rootB', '乙项目九点三', '09:30', 3),
    ];

    const payload = JSON.stringify({
      activeWorkflowId: 'wfA',
      workflows: [
        { id: 'wfA', name: '当前项目', topId: 't14', nodes: wfA_nodes },
        { id: 'wfB', name: '其它项目', topId: null, nodes: wfB_nodes },
      ],
    });

    localStorage.setItem('goalfocus.workflows.v2', payload);
    localStorage.setItem('goalflow.todayWfFilter', 'wfA');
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
    meta.prefs.theme = 'peach';
    meta.capacity = {
      wfA: { wins: [{ start: '08:00', mins: 720 }] },
      wfB: { wins: [{ start: '08:00', mins: 720 }] },
    };
    localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
  };
}

module.exports = { installScheduleOrderFixtureScript };