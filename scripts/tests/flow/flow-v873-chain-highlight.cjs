/* v8.73 流程：目标链高亮 → chainFocusIdSet → 行 chain-on / chain-dim（与 renderTodayPanel 同口径）
   运行：node scripts/tests/flow/flow-v873-chain-highlight.cjs */
const L = require('../../checks/lib.cjs');

console.log('== 流程 · 链高亮行标记 ==');

const stubs = {
  state: {
    workflows: [{
      id: 'w1',
      nodes: [
        { id: 'root', parentId: null, text: '根' },
        { id: 'mid', parentId: 'root', text: '中' },
        { id: 'leaf', parentId: 'mid', text: '叶' },
        { id: 'sib', parentId: 'root', text: '兄弟' },
      ],
    }],
    meta: { prefs: { chainHighlight: false } },
    chainFocus: { wfId: 'w1', nodeId: 'mid' },
    topId: null,
    topWfId: null,
    activeWorkflowId: 'w1',
  },
  ensureScoreMeta: () => {},
  workflowById: (id) => stubs.state.workflows.find((w) => w.id === id),
};

const ctx = L.buildCtx([
  'ensureScoreMeta',
  'prefsChainHighlight',
  'ancestorChainIds',
  'currentChainFocus',
  'chainFocusIdSet',
], stubs);

function rowChainOpts(chainIds, chainFocusWf, ent) {
  if (!chainIds || !ent || !ent.node) return {};
  if (chainFocusWf && ent.wfId !== chainFocusWf) return {};
  return chainIds.has(ent.node.id) ? { chainOn: true } : { chainDim: true };
}

!ctx.prefsChainHighlight()
  ? L.ok('① 默认链高亮关')
  : L.bad('① 默认应关');

stubs.state.meta.prefs.chainHighlight = true;
const ids = ctx.chainFocusIdSet();
(ids && ids.has('mid') && ids.has('leaf') && ids.has('root') && !ids.has('sib'))
  ? L.ok('② chainFocusIdSet 含锚点祖先与子树')
  : L.bad('② ids', ids && [...ids]);

const focusWf = (ctx.currentChainFocus() || {}).wfId;
const entOn = { wfId: 'w1', node: { id: 'leaf' } };
const entDim = { wfId: 'w1', node: { id: 'sib' } };
const entOtherWf = { wfId: 'w2', node: { id: 'leaf' } };
const oOn = rowChainOpts(ids, focusWf, entOn);
const oDim = rowChainOpts(ids, focusWf, entDim);
const oSkip = rowChainOpts(ids, focusWf, entOtherWf);

(oOn.chainOn && !oOn.chainDim)
  ? L.ok('③ 链上叶子 chainOn')
  : L.bad('③ on', oOn);
(oDim.chainDim && !oDim.chainOn)
  ? L.ok('④ 同项目链外 chain-dim')
  : L.bad('④ dim', oDim);
(Object.keys(oSkip).length === 0)
  ? L.ok('⑤ 异项目行不参与链样式')
  : L.bad('⑤ other wf', oSkip);

process.exit(L.summary('flow-v873-chain-highlight') ? 1 : 0);