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
    window.resumeWrites = () => { Storage.prototype.setItem = original; };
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

test('最后一个项目删除后刷新仍为空，空档也能完整备份', async ({ page }) => {
  await open(page);
  for (const id of ['wfB', 'wfA']) {
    await page.evaluate(id => { void deleteWorkflow(id); }, id);
    await page.locator('#cfmOk').click();
  }
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), TREE))
    .toMatchObject({ workflows: [], activeWorkflowId: null });
  await page.reload();
  expect(await page.evaluate(() => fullBackupPayload())).toMatchObject({ workflows: [], activeWorkflowId: null, nodes: [] });
});

test('清空刷新后可直接解析第一棵树，拒写保留原稿，重试只创建一个项目', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { void clearAll(); });
  await page.locator('#cfmOk').click();
  await page.reload();
  const draft = '阅读计划\n  阅读十分钟';
  await rejectWrite(page, TREE);
  expect(await page.evaluate(text => {
    document.getElementById('input').value = text;
    return doParse();
  }, draft)).toBe(false);
  await expect(page.locator('#input')).toHaveValue(draft);
  expect(await page.evaluate(() => state.workflows.length)).toBe(0);
  await page.evaluate(() => { window.resumeWrites(); doParse(); });
  await page.reload();
  expect(await page.evaluate(() => [state.workflows.length, state.workflows[0]?.name,
    state.nodes === state.workflows[0]?.nodes, ...state.nodes.map(n => n.text)]))
    .toEqual([1, '阅读计划', true, '阅读计划', '阅读十分钟']);
});

test('项目删除拒写不清除内存、项目容量和筛选，不报成功', async ({ page }) => {
  await open(page);
  await rejectWrite(page, TREE);
  await page.evaluate(() => { void deleteWorkflow('wfA'); });
  await page.locator('#cfmOk').click();
  expect(await page.evaluate(() => [state.activeWorkflowId, todayWfFilterId(), state.meta.capacity.wfA?.wins[0]?.mins,
    state.nodes === workflowById('wfA')?.nodes])).toEqual(['wfA', 'wfA', 720, true]);
  await expect(page.locator('#toast')).toContainText('保存失败');
});

test('项目表单同时提交名称与带宽，失败留稿，重试后刷新可见', async ({ page }) => {
  await open(page);
  await page.evaluate(() => openWorkflowMetaModal('edit', 'wfB'));
  await page.locator('#wfmName').fill('新名称');
  await page.locator('#wfmShare').fill('32');
  await rejectWrite(page, TREE);
  await page.locator('#wfmSave').evaluate(el => el.click());
  expect(await page.evaluate(() => [workflowById('wfB').name, state.meta.planShare.wfB ?? null])).toEqual(['其它项目', null]);
  await expect(page.locator('#wfmName')).toHaveValue('新名称');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).planShare?.wfB ?? null, META)).toBeNull();
  await page.evaluate(() => window.resumeWrites());
  await page.locator('#wfmSave').evaluate(el => el.click());
  await page.reload();
  expect(await page.evaluate(() => [workflowById('wfB').name, state.meta.planShare.wfB])).toEqual(['新名称', 32]);
});

test('任务、估时、提醒和习惯拒写后，其他页面不显示未保存改动', async ({ page }) => {
  await open(page);
  await rejectWrite(page, TREE);
  const result = await page.evaluate(() => {
    const change = (selector, value) => {
      const input = document.querySelector(selector);
      input.value = value;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    change('#todaySlots [data-edit="t11"]', '不应写入');
    change('#todaySlots [data-est="t11"]', '45');
    setNodeRemind('wfA', 't11', '07:20');
    switchView('plan');
    afterChange();
    change('.trow-txt[data-id="t14"]', '规划拒写');
    openHabitEditor('wfB', 'b0930', true);
    document.querySelector('#hbText').value = '循环拒写';
    document.querySelector('#hbSave').click();
    const a = nodeInWorkflow('wfA', 't11');
    return [a.text, a.estimateMinutes, todayRemindValue(a), nodeInWorkflow('wfA', 't14').text,
      nodeInWorkflow('wfB', 'b0930').text, document.querySelector('#hbText')?.value];
  });
  expect(result).toEqual(['十一点任务', 15, '10:55', 'MIT十四点', '乙项目九点三', '循环拒写']);
});

test('今日只看乙时新增和编辑都归乙，不切换甲的规划树', async ({ page }) => {
  await open(page);
  const result = await page.evaluate(() => {
    toggleTodayWfFilter('wfB');
    document.querySelector('#todaySlots [data-add="task"]').click();
    openHabitEditor('wfB', 'b0930', true);
    document.querySelector('#hbText').value = '乙的循环任务';
    document.querySelector('#hbSave').click();
    return [state.activeWorkflowId, todayWfFilterId(), ...state.workflows.map(w => w.nodes.length)];
  });
  expect(result).toEqual(['wfA', 'wfB', 4, 3]);
  await page.reload();
  expect(await page.evaluate(() => nodeInWorkflow('wfB', 'b0930').text)).toBe('乙的循环任务');
});

test('全局进度不随项目筛选变化，标签切换和未开始项目当场刷新', async ({ page }) => {
  await open(page);
  const result = await page.evaluate(() => {
    const top = () => document.querySelector('.peach-top-today-n b').textContent;
    const counts = [top()];
    nodeInWorkflow('wfA', 't11').tags = ['甲专用'];
    afterChange();
    document.querySelector('[data-ctx="甲专用"]').click();
    toggleTodayWfFilter('wfB');
    counts.push(top(), document.querySelectorAll('#todaySlots .today-row').length);
    setNodeDoneInWorkflow('wfA', 't14', true);
    afterChange();
    counts.push(top(), document.getElementById('abMiniSub').textContent);
    workflowById('wfB').startDate = '2026-12-20';
    afterChange();
    counts.push(top(), document.querySelector('[data-peach-wf="wfB"] .peach-proj-meta span:last-child').textContent);
    return counts;
  });
  expect(result).toEqual(['0/4', '0/4', 1, '1/4', '待办 3 · 已完成 1', '1/3', '今日 0']);
});

test('回顾和历史标题与页面一致，离开后重新进入不显示未保存草稿', async ({ page }) => {
  await open(page);
  const result = await page.evaluate(() => {
    const title = () => document.getElementById('appTitleText').textContent;
    const next = () => document.querySelector('#reviewWorkspace textarea[data-k="next"]');
    openWeekReview();
    const review = title();
    next().value = '旧草稿';
    switchView('history');
    const history = [title(), document.getElementById('appTitleSub').textContent];
    switchView('review');
    return [review, ...history, next().value];
  });
  expect(result).toEqual(['周期回顾', '历史', expect.stringContaining('记录'), '']);
});

test('另一个标签页切换视图不改变当前标签的刷新目标', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => {
    switchView('today');
    localStorage.setItem('goalflow.view', 'plan');
    setNodeDoneInWorkflow('wfA', 't11', true);
    afterChange();
    return [currentView(), document.querySelectorAll('#todaySlots .today-row[data-id="t11"]').length];
  })).toEqual(['today', 0]);
});

test('清空后撤销只回填被清理的字段，保留其后新增的备注和提交版本', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { void clearAll(); });
  await page.locator('#cfmOk').click();
  const revision = await page.evaluate(() => {
    state.meta.dayNotes = { [dateKey()]: '刚保存的备注' };
    if (!saveMeta()) throw Error('备注未保存');
    return state.meta.sync.revision;
  });
  await page.locator('#toastUndo').click();
  await page.reload();
  expect(await page.evaluate(() => [state.workflows.length, state.meta.dayNotes?.[dateKey()], state.meta.sync.revision]))
    .toEqual([2, '刚保存的备注', revision + 1]);
});

test('回顾解除等待拒写不污染任务，成功刷新不丢复盘草稿', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    Object.assign(nodeInWorkflow('wfB', 'b0930'), { status: 'waiting', waitNote: '等确认' });
    if (!save()) throw Error('准备等待状态失败');
    openWeekReview();
    document.querySelector('#reviewWorkspace textarea[data-k="next"]').value = '复盘草稿';
  });
  await rejectWrite(page, TREE);
  const unpark = page.locator('[data-rc-unpark="b0930"]');
  await unpark.evaluate(el => el.click());
  expect(await page.evaluate(() => nodeInWorkflow('wfB', 'b0930').status)).toBe('waiting');
  await page.evaluate(() => window.resumeWrites());
  await unpark.evaluate(el => el.click());
  await expect(unpark).toHaveCount(0);
  await expect(page.locator('#reviewWorkspace textarea[data-k="next"]')).toHaveValue('复盘草稿');
});

test('自动顺排保存失败不留下虚假时刻和提醒', async ({ page }) => {
  await open(page);
  await rejectWrite(page, TREE);
  expect(await page.evaluate(() => {
    const n = nodeInWorkflow('wfB', 'b0930');
    Object.assign(n, { time: '', timeDk: '', remindAt: null });
    const r = packTodayExecSchedule({ quiet: true });
    return [r.packed, n.time, n.timeDk, n.remindAt];
  })).toEqual([0, '', '', null]);
});

test('晨计划确认跨项目预选实际固定 MIT，拒写保留预选与预案', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    state.meta.tomorrowMit = { wfId: 'wfB', nodeId: 'b0930', forDate: dateKey() };
    openRitualModal('morning');
  });
  await rejectWrite(page, TREE);
  await page.locator('#rtIfThen').fill('晨间预案');
  await page.locator('#rtIfThenSave').click();
  await page.locator('#rtMitKeep').click();
  expect(await page.evaluate(() => [state.meta.tomorrowMit?.nodeId, nodeInWorkflow('wfB', 'b0930').ifThen || '']))
    .toEqual(['b0930', '']);
  await expect(page.locator('#rtIfThen')).toHaveValue('晨间预案');
  await page.evaluate(() => window.resumeWrites());
  await page.locator('#rtMitKeep').click();
  await page.reload();
  expect(await page.evaluate(() => [state.activeWorkflowId, state.topWfId, state.topId, state.meta.tomorrowMit]))
    .toEqual(['wfA', 'wfB', 'b0930', null]);
});

test('晚总结逐项处置和整单拒写都可重试，明日预选与日记一起提交', async ({ page }) => {
  await open(page);
  await page.evaluate(() => openRitualModal('evening'));
  await rejectWrite(page, TREE);
  await page.locator('#rtNote').fill('今晚的总结');
  for (const act of ['continue', 'drop', 'defer']) {
    const row = page.locator('.dispo[data-node="t11"]');
    await row.locator(`[data-dispo="${act}"]`).evaluate(el => el.click());
    if (act === 'defer') await row.locator('.rt-defer button').first().evaluate(el => el.click());
    await expect(row).not.toHaveClass(/disposed/);
    expect(await page.evaluate(() => {
      const n = nodeInWorkflow('wfA', 't11');
      return [n.time, !!n.done, n.planDate || '', state.meta.eveningDispo?.[dateKey() + '|wfA|t11'] || ''];
    })).toEqual(['11:00', false, '', '']);
  }
  await page.evaluate(() => window.resumeWrites());
  const tomorrow = page.locator('#ritualModal input[name="rtMitPick"][data-wf="wfA"][value="t11"]');
  await tomorrow.check();
  await rejectWrite(page, META);
  await page.locator('#rtSave').click();
  await expect(page.locator('#rtNote')).toHaveValue('今晚的总结');
  await expect(tomorrow).toBeChecked();
  expect(await page.evaluate(() => [state.meta.dayNotes?.[dateKey()] || '', state.meta.tomorrowMit || null,
    state.workflows.some(w => w.nodes.some(n => n.planDate))])).toEqual(['', null, false]);
  await page.evaluate(() => window.resumeWrites());
  await page.locator('#rtSave').click();
  await page.reload();
  expect(await page.evaluate(() => {
    const t = state.meta.tomorrowMit;
    return [state.meta.dayNotes[dateKey()], t.wfId, t.nodeId, t.forDate, nodeInWorkflow(t.wfId, t.nodeId).planDate.slice(0, 10)];
  })).toEqual(['今晚的总结', 'wfA', 't11', '2026-12-11', '2026-12-11']);
});

test('切换项目拒写保持原树、筛选及输入草稿，失效历史定位不跳同 ID', async ({ page }) => {
  await open(page);
  await rejectWrite(page, TREE);
  expect(await page.evaluate(() => {
    document.getElementById('input').value = '未解析的草稿';
    switchWorkflow('wfB');
    const snapshot = [state.activeWorkflowId, state.nodes === workflowById('wfA').nodes,
      todayWfFilterId(), document.getElementById('input').value];
    focusGoalNode('gone', 't11');
    return [...snapshot, currentView(), state.activeWorkflowId];
  })).toEqual(['wfA', true, 'wfA', '未解析的草稿', 'today', 'wfA']);
});

test('新增最小动作只编辑新节点，拒写不留幽灵子任务', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    window.prompt = () => '最小一步';
    const n = nodeInWorkflow('wfA', 't11');
    n.parentId = 't14';
    n.ur = 1;
    if (!save()) throw Error('准备父子关系失败');
  });
  await rejectWrite(page, TREE);
  await page.evaluate(() => addMicroAction('t14'));
  expect(await page.evaluate(() => state.nodes.filter(n => n.parentId === 't14').length)).toBe(1);
  await page.evaluate(() => { window.resumeWrites(); addMicroAction('t14'); });
  await page.reload();
  expect(await page.evaluate(() => {
    const child = state.nodes.find(n => n.text === '最小一步');
    return [child.parentId, child.scale, child.ur >= 4, nodeInWorkflow('wfA', 't11').ur];
  })).toEqual(['t14', 'day', true, 1]);
});

test('日历固定和取消固定拒写不改变今日 MIT', async ({ page }) => {
  await open(page);
  await rejectWrite(page, TREE);
  expect(await page.evaluate(() => {
    const box = document.createElement('div');
    box.innerHTML = '<div class="cal-row" data-wf="wfA" data-node="t14"><button data-top="t14"></button></div>';
    bindCalendar(box);
    box.querySelector('button').click();
    const first = [state.topId, workflowById('wfA').topPin];
    setGlobalMitPin('wfA', 't14');
    afterChange();
    box.querySelector('button').click();
    return [...first, state.topId, workflowById('wfA').topPin];
  })).toEqual(['t09', null, 't14', 't14']);
});

test('日历、晚回顾与顶栏完成数一致，番茄显示实际分钟，已删习惯不借用同 ID 标题', async ({ page }) => {
  await open(page);
  const result = await page.evaluate(() => {
    const dk = dateKey();
    state.meta.dailyCompletions[dk] = 3;
    state.meta.executionLog[dk] = { entries: [{ wfId: 'wfA', nodeId: 't11', text: '可查明细' }] };
    state.meta.scoreLog[dk] = { entries: [{ kind: 'pomo', minutes: 50, score: 20 }] };
    state.meta.habitStreaks['wfB|t11'] = { log: { [dk]: { done: true } } };
    calSelDk = dk;
    resetCalCache();
    const detail = calDetailHtml({});
    return [daySignals(dk).cnt, historyEveningDays(state.meta)[0].count, todayProgressCounts().doneN,
      daySignals(dk).habits[0].text, detail.includes('完成 3 项'), detail.includes('50′')];
  });
  expect(result).toEqual([3, 3, 3, '（该习惯节点已删除）', true, true]);
});

test('本周重点与回顾对同日循环完成、放弃和撤销显示一致', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => {
    const rocks = [{ wfId: 'wfA', nodeId: 't11' }, { wfId: 'wfA', nodeId: 't14' }];
    state.meta.weekPlans[weekKey()] = { rocks };
    nodeInWorkflow('wfA', 't11').recurrence = { type: 'daily' };
    Object.assign(nodeInWorkflow('wfA', 't14'), { done: true, dropped: true, doneAt: Date.now() });
    renderTodayRocks();
    const click = () => document.querySelector('[data-rock-done="t11"]').click();
    click();
    const snapshot = rocksDoneSnapshot(rocks).map(r => r.done);
    const completed = [...document.querySelectorAll('.rock-chip.done')].map(b => b.dataset.rockDone);
    click();
    return [snapshot, completed, todayProgressCounts().doneN, rockDoneFromSnapOrLive(rocks[0], null).done];
  })).toEqual([[true, false], ['t11'], 0, false]);
});

test('项目筛选和容量摘要不改写全局溢出，溢出项仍能看到', async ({ page }) => {
  await open(page);
  const flags = await page.evaluate(() => {
    Object.assign(state.meta.capacity, { globalWorkdayHours: 0.75, globalWeekendHours: 0.75 });
    toggleTodayWfFilter('wfB');
    const b = nodeInWorkflow('wfB', 'b0930');
    const result = [document.querySelectorAll('#todaySlots .today-row.is-overflow').length];
    todayAggregatedPool({ respectFilter: false });
    result.push(b._overflow);
    todayAggregatedPool();
    result.push(b._overflow);
    dayPlanFeasibilityAll();
    result.push(b._overflow);
    openTodayScheduleHub();
    result.push(document.querySelectorAll('#todayHubPanel .thub-leaf.ovf').length);
    return result;
  });
  expect(flags).toEqual([1, true, true, true, 1]);
});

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
  const notes = page.locator('#reviewWorkspace textarea[data-k]').first();
  await notes.evaluate(el => { el.value = '保留草稿'; });
  await page.locator('#reviewWorkspace textarea[data-k="next"]').evaluate(el => { el.value = '不可落盘的行动'; });
  const saved = await page.evaluate(() => JSON.stringify([state.meta.weekReviews, state.meta.pendingActions]));
  await rejectWrite(page, META);
  await page.locator('#wrSave').click();
  await expect(page.locator('#toast')).toContainText('保存失败');
  await expect(notes).toHaveValue('保留草稿');
  expect(await page.evaluate(() => JSON.stringify([state.meta.weekReviews, state.meta.pendingActions]))).toBe(saved);
  await page.locator('#wrCancel').click();
  await expect(testInfo.project.name === 'mobile' ? page.locator('#btnDrawer') : opener).toBeFocused();
});

test('基础设置写入失败不关窗，称呼仍可重试', async ({ page }, testInfo) => {
  await open(page);
  await page.evaluate(() => openSettingsModal());
  if (testInfo.project.name === 'mobile') await page.locator('details:has(#setDisplayName) > summary').click();
  const name = page.locator('#setDisplayName');
  await name.fill('未保存的新称呼');
  await rejectWrite(page, META);
  await page.locator('#setSave').evaluate(b => b.click());
  await expect(page.locator('#toast')).toContainText('保存失败');
  await expect(name).toHaveValue('未保存的新称呼');
  expect(await page.evaluate(() => state.meta.profile?.displayName)).not.toBe('未保存的新称呼');
});

test('基础设置必须补全时段，不丢输入；补全后可以保存', async ({ page }, testInfo) => {
  await open(page);
  await page.evaluate(() => openSettingsModal());
  if (testInfo.project.name === 'mobile') await page.locator('details:has(#setWdWinAdd) > summary').click();
  await page.locator('#setWdWinAdd').click();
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
  await page.locator('#reviewWorkspace textarea[data-k="next"]').evaluate(el => { el.value = '新调整'; });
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
