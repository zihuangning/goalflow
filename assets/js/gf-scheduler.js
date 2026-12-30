/* 日期、容量与排期。经典脚本；计算与提交分开，供今日、晚总结和项目顺位共用。 */
/* ============ 时间预算（基础设置：每周 N 天 × 每天 M 小时） ============ */
/* v8.21: 全局空闲时段（可多段）——基础设置里「空闲时长」改为时间段；
   小时数由时段 mins 汇总派生，兼容旧 globalWorkdayHours / globalWeekendHours。 */
function globalTimeWindows(kind) {
  const c = (state.meta && state.meta.capacity) || {};
  const key = kind === 'weekend' ? 'globalWeekendWins' : 'globalWorkdayWins';
  const raw = Array.isArray(c[key]) ? c[key] : [];
  const out = [];
  raw.forEach(w => {
    const st = parseAIStart(w && w.start);
    const mins = clamp(+(w && w.mins) || 0, 15, 720);
    if (st && mins) out.push({ start: st, mins, end: minToHm(hmToMin(st) + mins) });
  });
  if (!out.length) {
    const hrs = +(kind === 'weekend' ? c.globalWeekendHours : c.globalWorkdayHours) || 0;
    if (hrs > 0) {
      const mins = Math.round(hrs * 60);
      out.push({ start: '09:00', mins, end: minToHm(9 * 60 + mins) });
    }
  }
  return out;
}
function winsTotalHours(wins, exact = false) {
  const hours = (wins || []).reduce((s, w) => s + Number(w.mins || 0), 0) / 60;
  return exact ? hours : Math.round(hours * 10) / 10;
}
/** 将项目时段裁剪为落在全局空闲窗口内的片段；globalWins 空 = 不裁剪。 */
function clipWinsToGlobal(wins, globalWins) {
  const globals = (globalWins || []).map(g => {
    const st = parseAIStart(g && g.start);
    const gs = st ? hmToMin(st) : NaN;
    const ge = g && g.end ? hmToMin(g.end) : gs + (+(g && g.mins) || 0);
    return (!st || !(ge > gs)) ? null : { gs, ge };
  }).filter(Boolean);
  if (!globals.length) {
    return (wins || []).map(w => {
      const st = parseAIStart(w && w.start);
      const mins = clamp(+(w && w.mins) || 0, 15, 720);
      return st && mins ? { start: st, mins } : null;
    }).filter(Boolean);
  }
  const out = [];
  (wins || []).forEach(w => {
    const st = parseAIStart(w && w.start);
    const wm = clamp(+(w && w.mins) || 0, 15, 720);
    if (!st || !wm) return;
    const ws = hmToMin(st);
    const we = ws + wm;
    globals.forEach(g => {
      const is = Math.max(ws, g.gs);
      const ie = Math.min(we, g.ge);
      if (ie - is >= 15) out.push({ start: minToHm(is), mins: clamp(ie - is, 15, 720) });
    });
  });
  return out;
}
function clipProjectWinsToGlobals(wins) {
  let out = wins || [];
  const gWd = globalTimeWindows('workday');
  const gWe = globalTimeWindows('weekend');
  if (gWd.length) out = clipWinsToGlobal(out, gWd);
  if (gWe.length) out = clipWinsToGlobal(out, gWe);
  return out;
}
function capacitySettings() {
  const c = (state.meta && state.meta.capacity) || {};
  // v8.21: 优先读多段时段汇总；无时段时回落旧小时字段（globalTimeWindows 已内嵌迁移）
  const globalWorkday = winsTotalHours(globalTimeWindows('workday'));
  const globalWeekend = winsTotalHours(globalTimeWindows('weekend'));

  // 如果有全局设定，使用全局设定减去其他项目占用
  if (globalWorkday > 0 || globalWeekend > 0) {
    const otherUsage = getOtherProjectsTimeUsage();
    const workday = Math.max(0, globalWorkday - otherUsage.workdayPerDay);
    const weekend = Math.max(0, globalWeekend - otherUsage.weekendPerDay);
    const avgPerDay = (workday * 5 + weekend * 2) / 7;
    return {
      daysPerWeek: 7,
      hoursPerDay: Math.max(0.5, avgPerDay),
      workdayHours: workday,
      weekendHours: weekend,
      globalWorkdayHours: globalWorkday,
      globalWeekendHours: globalWeekend,
      otherUsage: otherUsage,
    };
  }

  // v7.0 兼容：从项目级别读取（旧逻辑）
  const projCap = c[state.activeWorkflowId] || {};
  if (projCap.workdayHours || projCap.weekendHours) {
    const workday = projCap.workdayHours || 0;
    const weekend = projCap.weekendHours || 0;
    const avgPerDay = (workday * 5 + weekend * 2) / 7;
    return {
      daysPerWeek: 7,
      hoursPerDay: Math.max(0.5, avgPerDay),
      workdayHours: workday,
      weekendHours: weekend,
    };
  }

  return {
    daysPerWeek: clamp(+c.daysPerWeek || 5, 1, 7),
    hoursPerDay: clamp(+c.hoursPerDay || 8, 0.5, 16),
    workdayHours: 0,
    weekendHours: 0,
  };
}

// v7.5: 计算其他项目已占用的时间
function getOtherProjectsTimeUsage() {
  const currentWfId = state.activeWorkflowId;
  let workdayTotal = 0, weekendTotal = 0;

  // 遍历所有项目，累加其他项目的时间预算
  (state.workflows || []).forEach(wf => {
    if (wf.id === currentWfId) return; // 跳过当前项目
    const wfCap = (state.meta && state.meta.capacity && state.meta.capacity[wf.id]) || {};
    workdayTotal += wfCap.workdayHours || 0;
    weekendTotal += wfCap.weekendHours || 0;
  });

  // 计算每天平均占用
  const workdayPerDay = workdayTotal;
  const weekendPerDay = weekendTotal;

  return {
    workdayTotal,
    weekendTotal,
    workdayPerDay,
    weekendPerDay,
    weekTotal: workdayTotal * 5 + weekendTotal * 2,
  };
}
function dayCap() { return Math.round(capacitySettings().hoursPerDay * 60); }
/* v8.2: AI start 字段解析扩展 —— 除 'HH:MM' 外兼容「19点」「19点30」「7:30 pm」「19.30」「19」。 */
function parseAIStart(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  let m = s.match(/^(\d{1,2})[:：.](\d{2})\s*([ap]\.?m\.?)?$/i);
  if (m) {
    let h = +m[1];
    if (m[3] && /p/i.test(m[3]) && h < 12) h += 12;
    if (m[3] && /^a/i.test(m[3]) && h === 12) h = 0;
    return pad2(clamp(h, 0, 23)) + ':' + pad2(clamp(+m[2], 0, 59));
  }
  m = s.match(/^(\d{1,2})\s*点\s*(?:(\d{1,2})\s*分?)?$/);
  if (m) return pad2(clamp(+m[1], 0, 23)) + ':' + pad2(clamp(+(m[2] || 0), 0, 59));
  m = s.match(/^(\d{1,2})$/);
  if (m) return pad2(clamp(+m[1], 0, 23)) + ':00';
  return '';
}
function hmToMin(hm) { const p = String(hm || '').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); }
function minToHm(mins) { mins = Math.round(mins); return pad2(clamp(Math.floor(mins / 60), 0, 23)) + ':' + pad2(clamp(mins % 60, 0, 59)); }
/* v8.81：计划开始时间比较（9:00 须早于 10:00，禁止字符串 localeCompare） */
function compareHm(a, b) {
  const ma = hmToMin(a), mb = hmToMin(b);
  if (isFinite(ma) && isFinite(mb) && ma !== mb) return ma - mb;
  return String(a || '').localeCompare(String(b || ''));
}
/* v8.2: 项目「每日可安排窗口」支持多段（meta.capacity[wfId].wins:[{start,mins}]）；
   兼容旧 winStart/winEnd。返回 [{start,end,mins}]；
   v8.21: 项目未设 → 回落全局空闲时段；仍空 = 调用方按全天可排处理。 */
function wfTimeWindows(wfId, dayDk) {
  const cap = (state.meta && state.meta.capacity && state.meta.capacity[wfId]) || {};
  const out = [];
  if (Array.isArray(cap.wins)) {
    cap.wins.forEach(w => {
      const st = parseAIStart(w && w.start);
      const mins = clamp(+(w && w.mins) || 0, 15, 720);
      if (st && mins) out.push({ start: st, mins, end: minToHm(hmToMin(st) + mins) });
    });
  }
  if (!out.length && cap.winStart && cap.winEnd) {
    const mins = hmToMin(cap.winEnd) - hmToMin(cap.winStart);
    if (mins > 0) out.push({ start: cap.winStart, mins, end: cap.winEnd });
  }
  if (!out.length) {
    const d = dayDk ? new Date(dayDk + 'T12:00:00') : today0();
    const kind = (d.getDay() === 0 || d.getDay() === 6) ? 'weekend' : 'workday';
    return globalTimeWindows(kind);
  }
  return out;
}

function remindAtFromTime(timeStr, day0) {
  if (!timeStr) return null;
  // 只认 HH:MM / H:MM；非法串不落默认提醒（hmToMin('xx') 会静默变 0）
  const m = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const hm = (+m[1]) * 60 + (+m[2]);
  if (!Number.isFinite(hm) || hm < 0 || hm >= 24 * 60) return null;
  const mins = Math.max(0, hm - 5);
  const d = new Date(day0 instanceof Date ? day0.getTime() : +day0);
  d.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
  return d.getTime();
}
/* v8.2 / v8.18: 有「计划时间」就一定有「开始前 5 分钟」提醒（MIT 与清单同口径）。
   - 缺 remindAt → 补 time−5
   - 有 remindAt 且非手动（!_remindManual）→ 随 time 同步（改开始时间提醒跟着走）
   - 手动改过提醒（_remindManual）或当天清空（_remindOff）→ 尊重用户，不覆盖 */
function ensureRemindDefaults(nodes) {
  const dk = dateKey();
  const day0 = today0();
  let dirty = false;
  (nodes || []).forEach(n => {
    if (!n) return;
    if (n._remindOff && n._remindOff !== dk) { n._remindOff = ''; dirty = true; }  // 换天重置
    if (n.done || !n.time || n._remindOff) return;
    const expect = remindAtFromTime(n.time, day0);
    if (expect == null) return;
    if (!n.remindAt) {
      n.remindAt = expect; n._remindManual = false; dirty = true; return;
    }
    if (!n._remindManual && n.remindAt !== expect) {
      n.remindAt = expect; dirty = true;
    }
  });
  return dirty;
}
/* v8.11: 时间冲突纠偏 —— AI 可能给多个叶子相同的 start（两个 9:00），手动改时间也会撞。
   网页层兜底：按 time 升序扫描，当前块与前一块占用区间 [s, s+dur+GAP) 重叠则顺延到占用尾，
   链式传导（09:00/09:00/09:00 各30′ → 09:00/09:40/10:20）。直接改入参 node.time，
   调用方决定 save。返回 {changed, moves:[{id,from,to}]}。 */
function resolveTimeConflicts(nodes, opts) {
  opts = opts || {};
  const GAP = opts.gapMinutes != null ? opts.gapMinutes : 10;
  const list = (nodes || []).map(x => (x && x.node) || x).filter(n => n && !n.done && n.time);
  list.sort((a, b) => hmToMin(a.time) - hmToMin(b.time));
  const moves = [];
  let occEnd = -1; // 前一块占用尾（分钟，含间隔）
  list.forEach(n => {
    const s = hmToMin(n.time);
    const dur = Math.max(+(n.estimateMinutes) || 30, 5);
    if (occEnd >= 0 && s < occEnd) {
      if (occEnd + dur > 24 * 60) { occEnd = Math.max(occEnd, s + dur + GAP); return; }  // 顺延出日界：保持原样（比逆序强）
      const ns = occEnd;
      moves.push({ id: n.id, from: n.time, to: minToHm(ns) });
      n.time = minToHm(ns);
      occEnd = ns + dur + GAP;
    } else {
      occEnd = s + dur + GAP;
    }
  });
  return { changed: moves.length, moves };
}
/* v8.11: 渲染前 ensure 式纠偏（像 ensureRemindDefaults）——只在真改了时间时 save。
   须在 ensureRemindDefaults 之前跑（提醒时间以纠偏后的 time 为准）。 */
function ensureTodayTimeResolved(pool) {
  const r = resolveTimeConflicts((pool || []).map(x => x.node));
  if (r.changed) save();
  return r;
}

/* 只接收当天的时刻。错过排期的任务仍可补做，但不冒充今天的预约。 */
function convertDuePlanDate(n) {
  if (!n || !n.planDate || n.done) return false;
  const pd = String(n.planDate);
  const dk = pd.slice(0, 10);
  if (dk > dateKey()) return false;
  // 先丢弃昨天的时刻，不能给旧值盖今天的章。当天手动编辑的时刻优先。
  if (!n.time || (n.timeDk && n.timeDk !== dateKey())) {
    n.time = dk === dateKey() && pd.length > 10 ? pd.slice(11).padStart(5, '0') : '';
    if (!n._remindManual) n.remindAt = null;
    if (!n.time) n.timeDk = '';
  }
  n.planDate = '';
  if (n.time) n.timeDk = dateKey();  // v8.23: 今日时钟盖章，跨日 scrub 不误清
  return true;
}
/* v8.23: 盖章「这个 time 属于哪一天」—— time 本身无日期，跨日后必须靠 timeDk 判定陈旧。 */
function stampNodeTimeDk(n, dk) {
  if (!n) return;
  dk = dk || dateKey();
  if (n.time) n.timeDk = dk;
  else n.timeDk = '';
}
/* v8.23: 清掉不属于「今天」的计划时间。
   根因：未完成任务的 n.time（如昨天 14:00）隔夜仍在，今日清单按时间排序时就像「上一天内容乱序」。
   习惯/循环的 time 是日程模板，保留并盖章今天；普通任务 timeDk≠今天（或旧数据无 timeDk）则清空。 */
function scrubStaleTodayTimes(nodes, dk) {
  dk = dk || dateKey();
  let dirty = false;
  (nodes || []).forEach(n => {
    if (n?.timeLockDk && n.timeLockDk < dk) { n.timeLockDk = ''; dirty = true; }
    if (!n || n.done || !n.time) return;
    if (n.recur || n.role === 'habit' || (typeof isRecurringTask === 'function' && isRecurringTask(n))) {
      if (n.timeDk !== dk) { n.timeDk = dk; dirty = true; }
      return;
    }
    if (n.timeDk === dk) return;
    n.time = '';
    n.timeDk = '';
    if (n.remindAt && !n._remindManual) n.remindAt = null;
    dirty = true;
  });
  return dirty;
}

/* v8.8 / v8.47: 空闲时间 —— 跨全部项目收集占用（今日 time，或指定日的 planDate），
   在该项目每日窗口内找第一段能放下 durMin 的空隙（块间 10′，与 backfill 一致）。
   今日：从 max(窗口起点, 现在+5′) 起，不排过去；明日（opts.dayDk）：从窗口起点起。
   第 3 参可为分钟数（测试）或 opts；第 4 参 opts：{ nowMin, dayDk, excludeIds }。 */
function nextFreeTimeToday(wfId, durMin, _nowMin, opts) {
  if (_nowMin && typeof _nowMin === 'object' && !Array.isArray(_nowMin)) {
    opts = _nowMin; _nowMin = opts.nowMin;
  }
  opts = opts || {};
  const excludeIds = new Set(opts.excludeIds || []);
  const dayDk = opts.dayDk || null;
  const busy = scheduledBlocks(dayDk, (id, n) => id === wfId && excludeIds.has(n.id));
  const nowM = _nowMin ?? (dayDk ? 0 : scheduleFloor());
  return firstScheduleSlot(scheduleSpans(wfId, dayDk), busy, Math.max(15, +durMin || 30), nowM);
}
function scheduleFloor() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + 5;
}
function scheduleSpans(wfId, dayDk) {
  const wins = wfTimeWindows(wfId, dayDk);
  if (!wins.length) return [[9 * 60, 22 * 60]];
  const spans = wins.map(w => {
    const start = hmToMin(w.start);
    return [start, Math.min(1440, start + w.mins)];
  }).sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const span of spans) {
    const last = merged[merged.length - 1];
    if (last && last[1] >= span[0]) last[1] = Math.max(last[1], span[1]);
    else merged.push(span);
  }
  return merged;
}
function scheduledBlocks(dayDk, exclude) {
  const busy = [];
  activeWorkflows().filter(wf => !dayDk ? wfStarted(wf) : (!wf.startDate || wf.startDate <= dayDk))
    .forEach(wf => (wf.nodes || []).forEach(n => {
    if (!n || n.done || exclude(wf.id, n)) return;
    let hmStr = null;
    if (dayDk) {
      if (!n.planDate || !String(n.planDate).startsWith(dayDk)) return;
      const pd = String(n.planDate);
      if (pd.length < 16) return;
      hmStr = pd.slice(11, 16);
    } else {
      if (!n.time || (n.timeDk && n.timeDk !== dateKey())) return;
      hmStr = n.time;
    }
    if (!/^(?:[01]?\d|2[0-3]):[0-5]\d$/.test(hmStr)) return;
    const s = hmToMin(hmStr);
    busy.push([s, s + (+n.estimateMinutes || 30), wf.id, n.id, n.timeLockDk === (dayDk || dateKey())]);
  }));
  return busy.sort((a, b) => a[0] - b[0]);
}
// 纯计算：占用按分钟升序。两侧都留间隔，包括相邻项目窗口的边缘。
function firstScheduleSlot(spans, busy, dur, nowM) {
  for (const [ws, we] of spans) {
    let cur = Math.max(ws, nowM);
    for (const [bs, be] of busy) {
      if (be + 10 <= cur) continue;
      if (bs >= we + 10) break;
      if (bs - cur >= dur + 10) return minToHm(cur);
      cur = Math.max(cur, be + 10);             // 顺接到该块后 + 10min
    }
    if (we - cur >= dur) return minToHm(cur);   // 窗口尾部空隙
  }
  return null;
}
// 输入只有值。候选顺序由调用方决定；每次只往本地占用表插入一个块，不改节点或入参。
function planDaySlots(requests, occupied, nowM) {
  const busy = occupied.toSorted((a, b) => a[0] - b[0]);
  return requests.map(({ wfId, nodeId, from, spans, duration, blocked }) => {
    const dur = Math.max(15, +duration || 30);
    const slot = blocked ? null : firstScheduleSlot(spans, busy, dur, nowM);
    const row = { wfId, nodeId, from, to: slot || from, duration, reason: blocked || '' };
    if (slot) {
      const start = hmToMin(slot);
      const i = busy.findIndex(([s]) => s > start);
      busy.splice(i < 0 ? busy.length : i, 0, [start, start + dur, wfId, nodeId]);
    } else if (!blocked) {
      const fits = spans.filter(([s, e]) => e - Math.max(s, nowM) >= dur);
      const overlap = ([s, e]) => fits.some(([a, b]) => e + 10 > Math.max(a, nowM) && s < b + 10);
      if (!fits.length) row.reason = '剩余窗口没有足够的连续时间';
      else if (busy.some(b => b[4] && overlap(b))) row.reason = '锁定任务占用时段，剩余空档不足';
      else if (busy.some(b => b[2] !== wfId && overlap(b))) row.reason = '其他项目占用时段，剩余空档不足';
      else row.reason = '已有排期与 10 分钟间隔占满窗口';
    }
    return row;
  });
}
function buildDayPlan(ordered, dayDk, nowM) {
  const spans = new Map();
  const moving = new Set();
  const requests = ordered.map(({ wfId, node, blocked }) => {
    if (!spans.has(wfId)) spans.set(wfId, scheduleSpans(wfId, dayDk));
    const from = dayDk ? String(node.planDate || '').slice(11) : node.time || '';
    if (!blocked) moving.add(node);
    return { wfId, nodeId: node.id, from, blocked, spans: spans.get(wfId),
      duration: node.estimateMinutes || parseEstimateMinutes(node.text) || 30 };
  });
  const occupied = scheduledBlocks(dayDk, (_, node) => moving.has(node));
  const rows = planDaySlots(requests, occupied, nowM);
  return rows.map((row, i) => ({ ...row, node: ordered[i].node, blocked: !!ordered[i].blocked }));
}
/* v8.47：执行清单可排叶子（非习惯/循环）——强制开始时间 + 闹钟；习惯靠线索/模板 */
function isSchedulableExecLeaf(n) {
  if (!n || n.done || !n.parentId) return false;
  if (n.recur || n.role === 'habit') return false;
  if (typeof isRecurringTask === 'function' && isRecurringTask(n)) return false;
  return true;
}

function todayScheduleDraft(opts) {
  const pool = opts.pool || todayAggregatedPool({ respectFilter: opts.respectFilter === true });
  const topWfId = state.topWfId || state.activeWorkflowId;
  const topNode = state.topId ? nodeInWorkflow(topWfId, state.topId) : null;
  const ents = [];
  const seen = new Set();
  const dk = dateKey();
  for (const { wfId, node } of pool) {
    if (!isSchedulableExecLeaf(node) || seen.has(node)) continue;
    const wf = workflowById(wfId);
    if (!wf || wf.archived || nodeInWorkflow(wfId, node.id) !== node) throw Error('排期任务或项目已变化');
    seen.add(node);
    let blocked = '';
    if (!wfStarted(wf)) blocked = '项目尚未开始';
    else if (node.planDate && node.planDate.slice(0, 10) > dk) blocked = '已安排在未来日期';
    else if (node.time && node.timeLockDk === dk) blocked = '已锁定';
    else if (node.time && !opts.repack) blocked = '保留原时间';
    else if (node._overflow && !opts.includeOverflow) blocked = '超出今日容量';
    ents.push({ wfId, node, blocked });
  }
  // 显式调整顺位时，旧时刻推导的 MIT 不能反过来抢占新顺位；只有手动固定优先。
  const preferTop = !opts.repack || (topNode && (workflowById(topWfId)?.topPin === topNode.id ||
    isTodayListPinned(topWfId, topNode.id)));
  const ranks = new Map(syncTodayWfOrder().map((id, i) => [id, i]));
  ents.sort((a, b) => {
    const aTop = a.wfId === topWfId && a.node === topNode;
    const bTop = b.wfId === topWfId && b.node === topNode;
    if (preferTop && aTop !== bTop) return Number(bTop) - Number(aTop);
    const ra = ranks.get(a.wfId), rb = ranks.get(b.wfId);
    if (ra !== rb) return ra - rb;
    return focusScore(b.node) - focusScore(a.node);
  });
  const nowM = opts.nowMin ?? scheduleFloor();
  const rows = buildDayPlan(ents, null, nowM);
  const retained = rows.some(r => !r.blocked && r.from && r.reason);
  if (retained) {
    for (const row of rows) {
      if (!row.reason) row.reason = '整批保留原排期';
      row.to = row.from;
    }
  }
  // 晨计划确认：已有时刻保持不动；仍无时刻的项排到最后一项之后，避免停在「未排时」。
  if (opts.placeUnscheduled) assignMissingStartTimes(rows, nowM);
  return { dk, rows, retained };
}
function assignMissingStartTimes(rows, nowM) {
  const skip = new Set(['项目尚未开始', '已安排在未来日期', '已锁定', '保留原时间']);
  let cursor = Math.max(0, nowM || 0);
  const bump = (hm, dur) => {
    const start = hmToMin(hm);
    if (!isFinite(start)) return;
    cursor = Math.max(cursor, start + Math.max(15, +dur || 30) + 10);
  };
  rows.forEach(r => bump(r.to || r.from, r.duration));
  rows.forEach(r => {
    if (r.to || r.from || skip.has(r.reason)) return;
    if (cursor > 23 * 60 + 30) return;
    r.to = minToHm(cursor);
    r.reason = '';
    r.blocked = false;
    bump(r.to, r.duration);
  });
}
// 项目窗口是允许投入的上限，并非各项目可相加的独立时间。完成任务只从当天日志统计。
function workflowDayLoad(wfId, entries, log, spans) {
  const capacity = spans.reduce((sum, [s, e]) => sum + (e - s), 0);
  let outstanding = 0, overdue = 0, completed = 0, actual = 0, missing = 0;
  for (const { wfId: id, node } of entries) {
    if (id !== wfId || node.done || node.recur || node.role === 'habit') continue;
    outstanding += +node.estimateMinutes || 0;
    if (node.overdue || node.daysLeft < 0) overdue++;
  }
  for (const e of log || []) {
    if (!e || e.wfId !== wfId || e.habit || e.dropped) continue;
    completed += +e.est || 0;
    if (e.act == null) missing++;
    else actual += +e.act || 0;
  }
  return { capacity, planned: completed + outstanding, outstanding, actual, missing, overdue,
    balance: capacity - actual - outstanding };
}
function sameScheduleDraft(a, b) {
  return a.dk === b.dk && a.rows.length === b.rows.length && a.rows.every((r, i) => {
    const next = b.rows[i];
    return r.node === next.node && r.wfId === next.wfId && r.nodeId === next.nodeId &&
      r.from === next.from && r.to === next.to && r.duration === next.duration && r.reason === next.reason;
  });
}
// 只有调用方明确提交时才改动树。重新验证确认期间的时间、占用和跨项目身份。
function packTodayExecSchedule(opts) {
  opts = opts || {};
  const quiet = !!opts.quiet;
  const draft = todayScheduleDraft(opts);
  if (opts.expected && !sameScheduleDraft(opts.expected, draft)) {
    showToast('排期或可用时间已变化，请重新预览');
    return { packed: 0, failed: [], moves: [], stale: true };
  }
  const failed = draft.rows.filter(r => !r.blocked && r.reason).map(r => r.node);
  if (draft.retained) {
    if (!quiet) showToast('剩余时间不足，已保留原排期和提醒');
    return { packed: 0, failed, moves: [], retained: true };
  }
  const moves = draft.rows.filter(r => !r.reason && r.from !== r.to);
  const undo = moves.map(({ node }) => captureFields(node, ['time', 'timeDk', 'planDate', 'estimateMinutes',
    'remindAt', '_remindOff', '_remindManual']));
  for (const { node, to, duration } of moves) {
    node.time = to;
    node.timeDk = draft.dk;
    node.planDate = '';
    node.estimateMinutes = duration;
  }
  ensureRemindDefaults(moves.map(r => r.node));
  if (moves.length && opts.persist !== false && !save()) {
    undo.forEach(revert => revert());
    return { packed: 0, failed, moves: [], saveFailed: true };
  }
  const packed = moves.length;
  if (!quiet) showToast((packed ? `已调整 ${packed} 项` : '排期未变') + (failed.length ? ` · ${failed.length} 项窗口不足` : ''));
  return { packed, failed, moves: moves.map(r => ({ wfId: r.wfId, id: r.nodeId, from: r.from, to: r.to })) };
}
/* 晚总结只为未排时刻的任务补空档；已有时间（含 00:00）作为占用块。 */
function packTomorrowPlanDates(opts) {
  opts = opts || {};
  const tmrDk = opts.dayDk || dateKey(addDays(today0(), 1));
  const cands = [];
  const seen = new Set();
  const push = (n, wfId, front) => {
    const wf = workflowById(wfId);
    if (!wf || wf.archived || !isSchedulableExecLeaf(n)) return;
    if (wf.startDate && wf.startDate > tmrDk) return;
    if (n.planDate && n.planDate !== tmrDk) return;
    const key = todayListPinKey(wfId, n.id);
    if (seen.has(key)) return;
    seen.add(key);
    if (front) cands.unshift({ node: n, wfId: wfId });
    else cands.push({ node: n, wfId: wfId });
  };
  const tm = state.meta && state.meta.tomorrowMit;
  if (tm && tm.forDate === tmrDk && tm.nodeId) {
    push(nodeInWorkflow(tm.wfId, tm.nodeId), tm.wfId, true);
  }
  activeWorkflows().forEach(wf => (wf.nodes || []).forEach(n => {
    if (n && n.planDate && String(n.planDate).startsWith(tmrDk)) push(n, wf.id, false);
  }));
  const rows = buildDayPlan(cands, tmrDk, 0);
  const undo = cands.map(({ node }) => captureFields(node, ['planDate', 'estimateMinutes']));
  if (opts.undo) opts.undo.push(...undo);
  let packed = 0, failed = 0;
  for (const row of rows) {
    const hm = row.to;
    row.node.planDate = hm ? tmrDk + 'T' + hm : tmrDk;
    row.node.estimateMinutes = row.duration;
    if (hm) packed++;
    else failed++;
  }
  if (cands.length && !opts.undo && opts.persist !== false && !save()) {
    undo.forEach(revert => revert());
    return { packed: 0, failed: cands.length, total: cands.length, saveFailed: true };
  }
  return { packed, failed, total: cands.length };
}
