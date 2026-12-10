const { test, expect } = require('@playwright/test');
const { installScheduleOrderFixtureScript } = require('./lib/schedule-order-fixture.cjs');

const TREE = 'goalfocus.workflows.v2', META = 'goalfocus.meta.v1';

async function open(page, { seed = true } = {}) {
  await page.clock.setFixedTime(new Date(2026, 11, 10, 8, 0));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  if (seed) await page.addInitScript(installScheduleOrderFixtureScript());
  await page.goto('/index.html');
  await expect(page.locator('body')).toHaveClass(/is-ready/);
}

async function rejectWrite(page, denied) {
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === key) throw new DOMException('模拟写入失败', 'QuotaExceededError');
      return original.call(this, k, v);
    };
  }, denied);
}

async function storedNode(page, nodeId) {
  return page.evaluate(({ key, id }) => JSON.parse(localStorage.getItem(key)).workflows
    .find(w => w.id === 'wfA').nodes.find(n => n.id === id), { key: TREE, id: nodeId });
}

test('旧标签页改写或退出时不能覆盖新的主存档', async ({ context, page }) => {
  await open(page);
  const stale = await context.newPage(), passive = await context.newPage();
  await open(stale, { seed: false });
  await open(passive, { seed: false });
  await page.evaluate(() => {
    nodeInWorkflow('wfA', 't11').text = '已落盘的新标题';
    if (!save()) throw Error('首个标签页未保存');
  });
  await passive.goto('about:blank');
  expect((await storedNode(page, 't11')).text).toBe('已落盘的新标题');
  const attempt = await stale.evaluate(() => {
    nodeInWorkflow('wfB', 'b0930').text = '旧标签页提交';
    return save();
  });
  await expect(stale.locator('#toast')).toContainText('请刷新后重试');
  await stale.goto('about:blank');
  expect((await storedNode(page, 't11')).text).toBe('已落盘的新标题');
  expect(attempt).toBe(false);
});

test('其他标签页只改记录，也会阻止用过期记录提交一棵新树', async ({ context, page }) => {
  await open(page);
  const stale = await context.newPage();
  await open(stale, { seed: false });
  await page.evaluate(() => {
    state.meta.profile.displayName = '另一个标签页保存了称呼';
    if (!saveMeta()) throw Error('测试设置未保存');
  });
  const success = await stale.evaluate(() => {
    nodeInWorkflow('wfA', 't11').text = '不得覆盖的改动';
    return save();
  });
  expect(success).toBe(false);
  expect((await storedNode(page, 't11')).text).toBe('十一点任务');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).profile.displayName, META)).toBe('另一个标签页保存了称呼');
});

test('撤销只恢复删除的节点，保留其后已保存的其他编辑', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    deleteNode('t09');
    nodeInWorkflow('wfA', 't11').text = '删除后另做的编辑';
    if (!save()) throw Error('第二项编辑未保存');
  });
  await page.locator('#toastUndo').click();
  expect(await storedNode(page, 't09')).toBeTruthy();
  expect((await storedNode(page, 't11')).text).toBe('删除后另做的编辑');
});

test('收件箱转任务写入失败时保留原条目、不给撤销成功提示', async ({ page }) => {
  await open(page);
  const id = await page.evaluate(() => addInbox('等保存成功才转成任务', { wfId: 'wfB', planTime: '10:00' }).id);
  await rejectWrite(page, TREE);
  await page.evaluate(id => clarifyInbox(id, 'task', 'wfB'), id);
  const status = await page.evaluate(({ id, key }) => ({
    saved: JSON.parse(localStorage.getItem(key)).inbox.find(x => x.id === id).status,
    current: state.meta.inbox.find(x => x.id === id).status,
    hasTask: nodeInWorkflow('wfB', 'n931')?.text === '等保存成功才转成任务'
      || workflowById('wfB').nodes.some(n => n.text === '等保存成功才转成任务'),
    filter: todayWfFilterId(),
  }), { id, key: META });
  expect(status).toEqual({ saved: 'inbox', current: 'inbox', hasTask: false, filter: 'wfA' });
  await expect(page.locator('#toast')).toContainText('保存失败');
  await expect(page.locator('#toastUndo')).toHaveCount(0);
});

test('周回顾写入失败仍保留草稿，取消时恢复焦点', async ({ page }, testInfo) => {
  await open(page);
  if (testInfo.project.name === 'mobile') await page.locator('#btnDrawer').click();
  const opener = page.locator('#sideWeekReview');
  await opener.click();
  const notes = page.locator('#weekReviewModal textarea[data-k]').first();
  await notes.evaluate(el => { el.value = '保留草稿'; });
  await page.locator('#weekReviewModal textarea[data-k="next"]').evaluate(el => { el.value = '不可落盘的行动'; });
  const saved = await page.evaluate(() => JSON.stringify([state.meta.weekReviews, state.meta.pendingActions]));
  await rejectWrite(page, META);
  await page.locator('#wrSave').click();
  await expect(page.locator('#toast')).toContainText('保存失败');
  await expect(notes).toHaveValue('保留草稿');
  expect(await page.evaluate(() => JSON.stringify([state.meta.weekReviews, state.meta.pendingActions]))).toBe(saved);
  await page.locator('#wrCancel').click();
  await expect(testInfo.project.name === 'mobile' ? page.locator('#btnDrawer') : opener).toBeFocused();
});

test('基础设置写入失败不关窗，称呼仍可重试', async ({ page }) => {
  await open(page);
  await page.evaluate(() => openSettingsModal());
  const name = page.locator('#setDisplayName');
  await name.fill('未保存的新称呼');
  await rejectWrite(page, META);
  await page.locator('#setSave').evaluate(b => b.click());
  await expect(page.locator('#toast')).toContainText('保存失败');
  await expect(name).toHaveValue('未保存的新称呼');
  expect(await page.evaluate(() => state.meta.profile?.displayName)).not.toBe('未保存的新称呼');
});

test('基础设置必须补全时段，不丢输入；补全后可以保存', async ({ page }) => {
  await open(page);
  await page.evaluate(() => openSettingsModal());
  await page.locator('#setWdWinAdd').evaluate(b => b.click());
  const row = page.locator('#setWdWinsList .wfm-win-row').last();
  await row.locator('.wfm-win-s').fill('09:00');
  const save = page.locator('#setSave');
  await save.evaluate(b => b.click());
  await expect(page.locator('#toast')).toContainText('请同时填写');
  await expect(row.locator('.wfm-win-s')).toHaveValue('09:00');
  await expect(row.locator('.wfm-win-m')).toBeFocused();
  await row.locator('.wfm-win-m').fill('1');
  await save.evaluate(b => b.click());
  await expect(page.locator('#settingsModal')).not.toHaveClass(/\bshow\b/);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).capacity.globalWorkdayWins, META))
    .toContainEqual({ start: '09:00', mins: 60 });
});

test('重存旧回顾只替换能匹配上次保存的待确认行动', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const savedAt = Date.now() - 86400000;
    const period = weekKey();
    state.meta.weekReviews = [{ cycle: 'week', period, week: period, savedAt: new Date(savedAt).toISOString(), next: '- 旧调整\n- 已采纳调整\n- 重号文本' }];
    const draft = { fromCycle: 'week', period, status: 'pending', wfId: 'wfA', text: '旧调整', createdAt: savedAt };
    state.meta.pendingActions = [
      { ...draft, id: 'legacy-next' },
      { ...draft, id: 'legacy-inline', createdAt: savedAt - 60000 },
      { ...draft, id: 'explicit-inline', sourceNodeId: 't11' },
      { ...draft, id: 'other-project', wfId: 'wfB' },
      { ...draft, id: 'adopted-old', text: '已采纳调整', status: 'adopted' },
      { ...draft, id: 'ambiguous-a', text: '重号文本' },
      { ...draft, id: 'ambiguous-b', text: '重号文本', createdAt: savedAt + 1 },
    ];
    if (!saveMeta()) throw Error('旧档夹具未保存');
    openWeekReview();
  });
  await page.locator('#weekReviewModal textarea[data-k="next"]').evaluate(el => { el.value = '新调整'; });
  await page.locator('#wrSave').click();
  const actions = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).pendingActions, META);
  expect(actions.map(a => a.id)).toEqual(expect.arrayContaining([
    'legacy-inline', 'explicit-inline', 'other-project', 'adopted-old', 'ambiguous-a', 'ambiguous-b'
  ]));
  expect(actions.map(a => a.id)).not.toContain('legacy-next');
  expect(actions.filter(a => a.text === '新调整')).toHaveLength(1);
});

test('同编号的搜索结果按项目判断是否属于今天', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const other = nodeInWorkflow('wfB', 'b0930');
    other.id = 't11';
    other.text = '乙的下周任务';
    other.scale = 'week';
    other.time = other.timeDk = '';
    other.planDate = dateKey(addDays(today0(), 7)) + 'T09:30';
    switchWorkflow('wfB');
    // 今日只看甲项目，但当前规划查看的是乙项目。
    setTodayWfFilter('wfA');
  });
  expect(await page.evaluate(() => todayAggregatedPool().filter(e => e.node.id === 't11').map(e => e.wfId)))
    .toEqual(['wfA']);
  await page.evaluate(() => openGlobalSearch());
  await page.locator('#gsInput').fill('乙的下周任务');
  await page.locator('#gsResults .gs-row').getByText('乙的下周任务').click();
  await expect(page.locator('body')).toHaveAttribute('data-view', 'plan');
  const row = page.locator('#treeEditor .trow[data-id="t11"]');
  await expect(row).toHaveClass(/\btrow-hl\b/);
  await expect(row.locator('.trow-txt')).toHaveValue('乙的下周任务');
});

test('快速捕捉写入失败时保留输入，不留未保存条目', async ({ page }) => {
  await open(page);
  await page.evaluate(() => openQuickCaptureModal());
  const input = page.locator('#qcInput');
  await input.fill('本次捕捉尚未落盘');
  await rejectWrite(page, META);
  await input.press('Enter');
  await expect(page.locator('#toast')).toContainText('保存失败');
  await expect(input).toHaveValue('本次捕捉尚未落盘');
  expect(await page.evaluate(() => state.meta.inbox.some(x => x.text === '本次捕捉尚未落盘'))).toBe(false);
});

test('跨项目采纳回顾行动失败时不切项目、不丢待采纳条目', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    ensureScoreMeta();
    state.meta.pendingActions.push({ id: 'adopt-b', wfId: 'wfB', status: 'pending', text: '项目乙待采纳' });
    if (!saveMeta()) throw Error('测试条目未写入');
  });
  await rejectWrite(page, TREE);
  await page.evaluate(() => adoptPendingAction('adopt-b'));
  expect(await page.evaluate(() => ({
    project: state.activeWorkflowId,
    status: state.meta.pendingActions.find(x => x.id === 'adopt-b').status,
    hasTask: workflowById('wfB').nodes.some(n => n.text === '项目乙待采纳'),
  }))).toEqual({ project: 'wfA', status: 'pending', hasTask: false });
  await expect(page.locator('#toast')).toContainText('保存失败');
});

test('换 MIT 写入失败时保留排期与原置顶，不显示已跳过', async ({ page }) => {
  await open(page);
  const before = await page.evaluate(() => {
    setGlobalMitPin('wfB', 'b0930');
    if (!save()) throw Error('测试置顶未保存');
    afterChange();
    return { top: state.topId, wf: state.topWfId, skips: todaySkipsFor().slice() };
  });
  expect(before.top).toBe('b0930');
  await rejectWrite(page, TREE);
  await page.evaluate(() => skipTodayMit());
  expect(await page.evaluate(() => ({
    top: state.topId, wf: state.topWfId, skips: todaySkipsFor(),
  }))).toEqual(before);
  expect(await page.evaluate(() => workflowById('wfB').topPin)).toBe('b0930');
  await expect(page.locator('#toast')).toContainText('保存失败');
  await expect(page.locator('#toastUndo')).toHaveCount(0);
});

test('AI 替换树写入失败时保留原树和关联，并且不显示成功结果', async ({ page }) => {
  await open(page);
  await page.route('https://api.deepseek.com/chat/completions', route => route.fulfill({
    json: { choices: [{ message: { content: '{"tasks":[{"text":"未保存的 AI 子任务","duration":25}]}' } }] },
  }));
  const original = await page.evaluate(() => {
    LLM_KEY = 'goalflow-e2e-placeholder';
    state.meta.tomorrowMit = { wfId: 'wfA', nodeId: 't11', forDate: dateKey(addDays(today0(), 1)), text: '十一点任务' };
    if (!save()) throw Error('测试关联未写入');
    return {
      state: state.nodes.map(n => [n.id, n.text]),
      refs: state.meta.tomorrowMit,
      tree: localStorage.getItem('goalfocus.workflows.v2'),
      meta: localStorage.getItem('goalfocus.meta.v1'),
    };
  });
  await rejectWrite(page, TREE);
  await page.evaluate(() => autoDecomposeGoal('失败时不应替换原目标', { name: '当前项目' }));
  expect(await page.evaluate(() => ({
    state: state.nodes.map(n => [n.id, n.text]),
    refs: state.meta.tomorrowMit,
    tree: localStorage.getItem('goalfocus.workflows.v2'),
    meta: localStorage.getItem('goalfocus.meta.v1'),
  }))).toEqual(original);
  expect(await page.evaluate(() => getAIHistory()[0]?.success)).toBe(false);
  await expect(page.getByText('✅ AI 分解完成', { exact: true })).toHaveCount(0);
});

test('手工解析整树写入失败时保留旧树、置顶和文本草稿', async ({ page }) => {
  await open(page);
  const draft = '还未保存的规划\n  - 一个新子任务';
  await page.evaluate(text => {
    setGlobalMitPin('wfA', 't11');
    if (!save()) throw Error('测试置顶未保存');
    document.getElementById('input').value = text;
  }, draft);
  await rejectWrite(page, TREE);
  await page.evaluate(() => doParse());
  expect(await page.evaluate(() => ({
    ids: state.nodes.map(n => n.id), pin: state.topPin, draft: document.getElementById('input').value,
  }))).toEqual({ ids: ['root', 't09', 't11', 't14'], pin: 't11', draft });
  expect((await storedNode(page, 't11')).text).toBe('十一点任务');
  await expect(page.locator('#toast')).toContainText('保存失败');
});

test('归档「今日只看」的项目后，清单切到仍可执行的项目', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => todayWfFilterId())).toBe('wfA');
  await page.evaluate(() => {
    for (const n of state.nodes.filter(n => n.parentId)) n.done = true;
    if (!save()) throw Error('测试归档前的完成状态未写入');
    archiveWorkflow('wfA');
  });
  expect(await page.evaluate(() => ({
    archived: workflowById('wfA').archived,
    editProject: state.activeWorkflowId,
    filter: todayWfFilterId(),
    raw: localStorage.getItem('goalflow.todayWfFilter'),
  }))).toEqual({ archived: true, editProject: 'wfB', filter: 'wfB', raw: null });
  await expect(page.locator('#todayPanel')).toContainText('乙项目九点三');
});

test('唤醒补发迟到的提醒；同日重设后新时刻只响一次', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    state.meta.ritual.on = true;
    setNodeRemind('wfA', 't11', '08:00');
  });
  await page.clock.setFixedTime(new Date(2026, 11, 10, 8, 3));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.locator('#toast')).toContainText('⏰ 十一点任务');

  await page.evaluate(() => setNodeRemind('wfA', 't11', '08:04'));
  await page.clock.setFixedTime(new Date(2026, 11, 10, 8, 4));
  const fire = () => window.dispatchEvent(new Event('focus'));
  await page.evaluate(fire);
  await expect(page.locator('#toast')).toContainText('⏰ 十一点任务');
  await page.locator('#toast .toast-close').evaluate(button => button.click());
  await page.evaluate(fire);
  await expect(page.locator('#toast')).not.toHaveClass(/\bshow\b/);
  expect(await page.evaluate(() => Object.keys(state.meta.alarmFired).filter(key => key.includes('|wfA|t11|')).length)).toBe(2);
});
