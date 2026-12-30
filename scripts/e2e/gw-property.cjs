// Independent of Playwright; fast-check stays in the optional test package.
const assert = require('node:assert/strict');
const fc = require('fast-check');
const { buildCtx } = require('../checks/lib.cjs');

function inbox(actions) {
  const item = {id: 'i', status: 'inbox', snoozeUntil: null};
  const state = {meta: {inbox: [item]}};
  let writable = true;
  const ctx = buildCtx(['captureFields', 'clarifyInbox'], {
    state, ensureScoreMeta() {}, saveMeta: () => writable, afterChange() {},
  });
  let status = 'inbox', snoozed = false;
  for (const [action, save, missing] of actions) {
    writable = save;
    const before = JSON.stringify(item);
    ctx.clarifyInbox(missing ? 'stale' : 'i', action);
    if (missing || !save || action === 'unknown') {
      assert.equal(JSON.stringify(item), before);
    } else if (action === 'restore') {
      status = 'inbox';
      snoozed = false;
    } else if (action === 'snooze') snoozed = true;
    else status = action === 'trash' ? 'trashed' : 'someday';
    assert.equal(item.status, status);
    assert.equal(item.snoozeUntil != null, snoozed);
  }
}

async function race(order) {
  // 同 ID、不同项目，各发一次请求。显式控制响应和切换顺序，便于缩减与重放。
  const projects = ['a','b'].map(id => ({id, nodes: [{id: 'same', text: id}]}));
  const state = {}, finish = [], writes = [], expected = [];
  const select = i => Object.assign(state, {activeWorkflowId: projects[i].id, nodes: projects[i].nodes});
  const ctx = buildCtx(['aiDecompose'], {
    state, byId: () => state.nodes[0], weekPlanFeasibility: () => ({projEst: 0, cap: 60, est: 0}),
    fmtHours: n => n / 60, buildAIDecomposeInput: t => t, AI_DECOMPOSE_SYSTEM: '',
    showToast: () => ({remove() {}}),
    callLLM: () => new Promise(resolve => finish.push(resolve)),
    insertAITasks: (_, tasks) => writes.push([state.activeWorkflowId, tasks[0].text]),
  });
  const requests = projects.map((_, i) => { select(i); return ctx.aiDecompose('same'); });
  const done = new Set();
  for (const event of [...order, 2, 3]) {
    if (event < 2) { select(event); continue; }
    const i = event - 2;
    if (done.has(i)) continue;
    done.add(i);
    const id = projects[i].id;
    if (state.activeWorkflowId === id) expected.push([id, id]);
    finish[i](JSON.stringify({tasks: [{text: id}]}));
    await requests[i];
    assert.deepEqual(writes, expected);
  }
}

const properties = {
  inbox: fc.property(fc.array(fc.tuple(
    fc.constantFrom('trash','restore','someday','snooze','unknown'), fc.boolean(), fc.boolean()
  ), {minLength: 1, maxLength: 30}), inbox),
  race: fc.asyncProperty(fc.array(fc.integer({min: 0, max: 3}), {maxLength: 16}), race),
};
(async () => {
  const [, , name, seed, path] = process.argv;
  const names = name ? [name] : Object.keys(properties);
  for (const key of names) {
    assert.ok(Object.hasOwn(properties, key), 'unknown property');
    const options = {numRuns: 100};
    if (seed != null) {
      assert.ok(/^-?\d+$/.test(seed));
      options.seed = Number(seed);
      if (path) options.path = path;
    }
    console.log('fast-check', key, options);
    await fc.assert(properties[key], options);
    console.log('PASS', key);
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
