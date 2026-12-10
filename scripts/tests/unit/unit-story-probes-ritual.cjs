/* Story 探针 · 晚总结 meta 断言 */
const L = require('../lib.cjs');
const { checkProbeExpect } = require('../../e2e/lib/story-probes.cjs');

const probe = {
  planDateKeyTomorrow: '2026-12-11',
  goodThingsToday: ['甲', '乙', ''],
  dayNoteToday: '含关键字的一段总结',
  tomorrowMit: { forDate: '2026-12-11', wfId: 'wfA', nodeId: 't11', text: '十一点' },
  eveningMitPickChecked: 't11',
  ritualModalOpen: false,
  morningMitPreLabel: true,
};

L.eq('goodThingsToday', checkProbeExpect(probe, { goodThingsToday: ['甲', '乙', ''] }).length, 0);
L.truthy('dayNoteContains', checkProbeExpect(probe, { dayNoteContains: '关键字' }).length === 0);
L.eq('tomorrowMitNodeId', checkProbeExpect(probe, { tomorrowMitNodeId: 't11' }).length, 0);
L.truthy('tomorrowMitForTomorrow', checkProbeExpect(probe, { tomorrowMitForTomorrow: true }).length === 0);
L.truthy('ritualModal应关', checkProbeExpect({ ritualModalOpen: true }, { ritualModalOpen: false }).length === 1);

const rich = Object.assign({}, probe, {
  profileDisplayName: 'Story称呼',
  inboxPendingCount: 1,
  inboxPendingTexts: ['Story捕捉'],
  inboxSnoozedCount: 1,
  energyBucketScore: 4,
  workflows: [{ id: 'wfA', name: 'Story重命名', nodeCount: 4 }],
  allNodeTexts: ['根', 'Story 收件箱条目'],
});
L.eq('profileDisplayName', checkProbeExpect(rich, { profileDisplayName: 'Story称呼' }).length, 0);
L.eq('inboxPendingMin', checkProbeExpect(rich, { inboxPendingMin: 1 }).length, 0);
L.eq('energyBucketScore', checkProbeExpect(rich, { energyBucketScore: 4 }).length, 0);
L.eq('workflowNameContains', checkProbeExpect(rich, { workflowId: 'wfA', workflowNameContains: '重命名' }).length, 0);
L.eq('hasNodeTextContains', checkProbeExpect(rich, { hasNodeTextContains: '收件箱' }).length, 0);

process.exitCode = L.summary('unit-story-probes-ritual') ? 1 : 0;