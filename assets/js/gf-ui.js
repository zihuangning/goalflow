/* 回车提交：组词确认（isComposing / keyCode 229）只结束输入法，不触发动作。 */
function submitOnEnter(e, action) {
  if (!e || e.key !== 'Enter') return;
  e.preventDefault();
  if (e.isComposing || e.keyCode === 229) return;
  if (typeof action === 'function') action();
}
function prefsSimpleMode() {
  ensureScoreMeta();
  return state.meta.prefs.simpleMode !== false;
}
function syncSimpleModeClass() {
  ensureScoreMeta();
  document.body.classList.toggle('simple-mode', prefsSimpleMode());
}
function openSettingsModal(opts) {
  opts = opts || {};
  if (!document.getElementById('settingsModal')) return;
  ensureScoreMeta();
  const c = capacitySettings();
  const otherUsage = getOtherProjectsTimeUsage();
  const profile = state.meta.profile || {};
  const prefs = state.meta.prefs || {};
  const curMode = document.documentElement.dataset.mode || (typeof GF !== 'undefined' && GF.mode) || 'dark';
  const pomoDef = +prefs.pomoMinutes || 25;
  const hasKey = !!getLLMKey();
  const keyMasked = hasKey ? '••••' + String(getLLMKey()).slice(-4) : '';
  const wdWins = globalTimeWindows('workday');
  const weWins = globalTimeWindows('weekend');
  const wdHrs = winsTotalHours(wdWins);
  const weHrs = winsTotalHours(weWins);
  const hasGlobal = !!globalCapacityHours();

  const winRowHtml = (w) => `<div class="wfm-win-row">
    <input type="time" class="gf-input wfm-win-s" value="${esc(w.start || '')}" title="时段开始">
    <span class="wfm-win-sep">起</span>
    <input type="number" class="gf-input wfm-win-m" min="0.5" max="12" step="0.5" value="${w.mins ? (w.mins / 60) : ''}" placeholder="时长" title="小时">
    <span class="wfm-win-sep">小时</span>
    <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost wfm-win-del" title="删除">✕</button>
  </div>`;

  const capOverview = hasGlobal
    ? `<div class="usage-row"><span>全局每周（空闲时段汇总）</span><b>${fmtHours(weekCapGlobal())}h</b></div>
          <div class="usage-row"><span>其他项目占用</span><b>${fmtHours(otherUsage.weekTotal)}h</b></div>
          <div class="usage-row total"><span>本项目净可投入</span><b>${fmtHours(weekCap())}h</b>（日预算 ${c.workdayHours}h，来自时段合计）</div>`
    : `<div class="usage-row"><span>本项目净值</span><b>${fmtHours(weekCap())}h</b>（日预算 ${c.workdayHours}h，来自时段合计）</div>
          <div class="hint" style="margin-top:6px">尚未配置全局空闲时段——上方添加工作日/周末时段后，才会按「全局每周」校验全部项目承诺。</div>`;

  const mobile = isMobileLayout();
  const firstWeekBackup = journeyNeedsFirstWeekBackup();
  const highlightBackup = opts.highlightBackup || firstWeekBackup;
  // 手机只折叠原表单，不重建控件；桌面仍直接平铺各节。
  const group = (title, content, open = false) => mobile
    ? `<details class="fold gf-set-group"${open ? ' open' : ''}><summary tabindex="0">${esc(title)}</summary>${content}</details>`
    : content;
  const body = [
    group('个人资料与外观', `
      <div class="wfm-section">
        <h4>👤 个人资料</h4>
        <label class="wfm-row"><span>显示名 / 称呼</span><input id="setDisplayName" class="gf-input" maxlength="24" value="${esc(profile.displayName || '')}" placeholder="如：阿宁 · 出现在顶栏问候"></label>
      </div>

      <div class="wfm-section">
        <h4>🎨 外观</h4>
        <label class="wfm-row"><span>界面主题</span><span class="hint">小满 · 暖桃（固定）</span></label>
        <label class="wfm-row"><span>明暗模式</span>
          <select id="setMode" class="gf-input gf-select">
            <option value="dark"${curMode === 'dark' ? ' selected' : ''}>深色</option>
            <option value="light"${curMode === 'light' ? ' selected' : ''}>浅色</option>
          </select>
        </label>
      </div>`),
    group('空闲时段与容量', `
      <div class="wfm-section">
        <h4>🌍 我的空闲时段</h4>
        <div class="hint" style="margin-bottom:8px">人有空闲时段；项目可再收窄。容量与 AI 排期都按这些时段算；留空 = 不设全局限制。</div>
        <div class="wfm-wins">
          <div class="wfm-wins-h"><span>我的空闲时段 · 工作日 · 合计 ${wdHrs || 0}h</span><button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="setWdWinAdd">＋ 添加</button></div>
          <div id="setWdWinsList"></div>
        </div>
        <div class="wfm-wins" style="margin-top:10px">
          <div class="wfm-wins-h"><span>我的空闲时段 · 周末 · 合计 ${weHrs || 0}h</span><button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="setWeWinAdd">＋ 添加</button></div>
          <div id="setWeWinsList"></div>
        </div>
      </div>

      <div class="wfm-section">
        <h4>📊 容量一览</h4>
        <div class="set-usage-info">
          ${capOverview}
        </div>
      </div>`),
    group('晨晚提醒与通知', `
      <div class="wfm-section" id="setRitualSection">
        <h4>⏰ 晨晚提醒</h4>
        <div class="wfm-2col">
          <label class="wfm-row"><span>🌅 晨计划</span><input id="setRitualMorning" type="time" class="gf-input" value="${esc((state.meta.ritual && state.meta.ritual.morning) || '')}"></label>
          <label class="wfm-row"><span>🌙 晚总结</span><input id="setRitualEvening" type="time" class="gf-input" value="${esc((state.meta.ritual && state.meta.ritual.evening) || '')}"></label>
        </div>
        <div class="set-fs-row" style="margin-top:8px">
          <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="setNotifyPerm">🔔 开启系统通知</button>
          <span class="hint" id="setNotifyStatus"></span>
        </div>
      </div>`),
    group('今日界面、专注与收件箱', `
      <div class="wfm-section">
        <h4>今日界面</h4>
        <label class="set-fs-row" style="align-items:flex-start;gap:10px">
          <input type="checkbox" id="setSimpleMode"${prefsSimpleMode() ? ' checked' : ''}>
          <span>简洁模式：顶栏问候 + MIT + 执行清单；状态、需要关注、备选等次级区块默认隐藏（可在关闭后于设置里再开）</span>
        </label>
      </div>

      <div class="wfm-section">
        <h4>默认专注时长</h4>
        <div class="set-pomo-opts" id="setPomoOpts">
          ${[25, 50, 90].map(m => `<button type="button" class="gf-btn gf-btn--sm${pomoDef === m ? ' gf-btn--primary' : ' gf-btn--ghost'}" data-pomo="${m}">${m === 90 ? '🌊 90′ 深潜' : (m === 50 ? '🍅 50′ 长专注' : '🍅 25′ 标准')}</button>`).join('')}
        </div>
        <div class="hint" style="margin-top:6px">新建番茄钟时的默认值；MIT 行内下拉仍可临时改。</div>
        <label class="set-fs-row" style="align-items:flex-start;gap:10px;margin-top:10px">
          <input type="checkbox" id="setRestRemind"${prefsRestRemind() ? ' checked' : ''}>
          <span>番茄结束后提醒休息（25′→5′ / 50′→15′ / 90′→20′）</span>
        </label>
      </div>

      <div class="wfm-section">
        <h4>收件箱保鲜</h4>
        <label class="wfm-row"><span>超过 N 天未澄清 → 以后再说</span>
          <input id="setInboxFresh" type="number" class="gf-input" min="0" max="90" step="1" value="${inboxFreshDays()}" title="0 = 关闭自动迁入 someday">
        </label>
        <div class="hint" style="margin-top:6px">默认 7 天；填 0 关闭。迁入后仍可在「以后再说」收回。</div>
      </div>`),
    group('AI 接口、模型与密钥', `
      <div class="wfm-section" id="setApiBaseSection">
        <h4>🌐 AI · 接口地址</h4>
        <label class="wfm-row wfm-row--stack"><span>Chat Completions 地址</span><input id="setApiBase" type="url" class="gf-input" value="${esc(getLLMBaseUrl() || '')}" placeholder="默认 https://api.deepseek.com；或 OpenAI 兼容根地址"></label>
        <div class="hint">可填根地址、/v1 或完整 …/chat/completions；留空则用 DeepSeek 官方。仅存本机。</div>
      </div>

      <div class="wfm-section" id="setApiModelSection">
        <h4>🤖 AI · 模型</h4>
        <label class="wfm-row wfm-row--stack"><span>模型 id</span><input id="setApiModel" type="text" class="gf-input" list="llmModelSuggestions" value="${esc(getLLMModel())}" placeholder="deepseek-flash"></label>
        <div class="hint">须与网关/令牌授权的模型名一致；默认 deepseek-flash。留空则恢复默认。</div>
      </div>

      <div class="wfm-section" id="setApiKeySection">
        <h4>🔑 AI · API Key</h4>
        <label class="wfm-row"><span>密钥</span><input id="setApiKey" type="password" class="gf-input" value="${esc(getLLMKey() || '')}" placeholder="${hasKey ? '已保存 ' + keyMasked + ' · 留空清除' : 'sk-... 仅存本机'}"></label>
        <div class="hint">用于目标拆解 / SMART 评估；与上方地址配套使用。</div>
      </div>`),
    group('后台同步（实验）', `
      <div class="wfm-section" id="setCloudSyncSection">
        <h4>☁️ 可选后台同步（实验）</h4>
        <div class="hint" style="margin-bottom:8px">主数据仍在浏览器；换机/清缓存请用下方 JSON 导出。开启后会在保存时<strong>后台</strong>尝试上传到自建 API（须用 http 打开页面以便联调 CORS）。</div>
        <label class="set-fs-row" style="align-items:flex-start;gap:10px">
          <input type="checkbox" id="setCloudSyncEnabled"${ensureCloudSyncPrefs().enabled ? ' checked' : ''}>
          <span>启用后台同步</span>
        </label>
        <label class="wfm-row wfm-row--stack"><span>API 根地址</span>
          <input id="setCloudSyncApi" type="url" class="gf-input" value="${esc(normalizeApiBase(ensureCloudSyncPrefs().apiBase) || CLOUD_SYNC_DEFAULT_API)}" placeholder="${esc(CLOUD_SYNC_DEFAULT_API)}">
        </label>
        <label class="wfm-row wfm-row--stack"><span>同步密钥（prod）</span>
          <input id="setCloudSyncToken" type="password" class="gf-input" value="${esc(ensureCloudSyncPrefs().syncToken || '')}" placeholder="与服务器 GOALFLOW_SYNC_SECRET 一致；本地可留空" autocomplete="off">
        </label>
        <label class="wfm-row"><span>租户 Owner ID</span>
          <input id="setCloudSyncOwner" type="text" class="gf-input" readonly value="${esc(ensureSyncOwner())}">
        </label>
        <div class="set-fs-row" style="margin-top:6px">
          <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="setCloudSyncOwnerReset">重新生成 Owner</button>
          <button type="button" class="gf-btn gf-btn--sm" id="setCloudSyncPush">立即上传</button>
          <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="setCloudSyncPull">从服务器拉取</button>
        </div>
        <label class="set-fs-row" style="align-items:flex-start;gap:10px;margin-top:8px">
          <input type="checkbox" id="setCloudSyncPullStart"${ensureCloudSyncPrefs().pullOnStart ? ' checked' : ''}>
          <span>每次打开页面时，若云端版本更新且无未上传改动，则静默拉取（不阻塞界面）</span>
        </label>
        <div class="hint" id="setCloudSyncStatus" style="margin-top:8px">${esc(cloudSyncStatusLine())}</div>
      </div>`),
    group('备份与恢复', `
      <div class="wfm-section${highlightBackup ? ' wfm-section--journey-em' : ''}" id="setBackupSection">
        <h4>💾 数据安全 · 备份与恢复</h4>
        <div class="hint" style="margin-bottom:8px">备份入口只在设置里。滚动快照最近 ${SNAP_KEEP} 份（每小时一份）；也可导出 JSON / 绑定本地文件做多设备同步。${firstWeekBackup ? ' <b>首周建议至少导出一次 JSON。</b>' : ''}</div>
        <div class="set-snap-list" id="setSnapList"></div>
        <div class="set-fs-row">
          <span class="set-fs-status" id="setFsStatus">检测中…</span>
          <button type="button" class="gf-btn gf-btn--sm" id="setFsBind">绑定文件</button>
          <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="setFsLoad">从文件恢复</button>
          <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="setFsUnbind">解除</button>
        </div>
        <div class="set-fs-row" style="margin-top:8px">
          <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="setExportJson">💾 导出备份</button>
          <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="setImportJson">📂 恢复备份</button>
        </div>
      </div>`, highlightBackup),
    group('关于与快捷键', `
      <div class="wfm-section">
        <h4>ℹ️ 关于</h4>
        <div class="set-usage-info">
          <div class="usage-row"><span>版本</span><b id="setAboutVer">—</b></div>
          <div class="usage-row"><span>数据位置</span><b>本机 localStorage</b></div>
          <div class="usage-row"><span>项目数</span><b>${(state.workflows || []).length}</b></div>
        </div>
        <div class="set-shortcuts hint" style="margin-top:10px;line-height:1.7">
          <b>快捷键</b>（输入框/弹窗内无效，Esc 除外）<br>
          <code>1</code>/<code>2</code>/<code>3</code>/<code>4</code> 今日/规划/洞察/AI ·
          <code>t</code> 今日 · <code>c</code> 捕捉 ·
          <code>/</code> 或 <code>⌘/Ctrl+K</code> 搜索 ·
          <code>空格</code> 暂停番茄 · <code>Esc</code> 关弹窗
        </div>
      </div>`),
  ].join('');

  const html = buildModalHtml({
    wide: true,
    icon: '⚙',
    title: '基础设置',
    sub: '资料 · 外观 · 空闲时段 · 晨晚 · AI · 数据',
    closeId: 'setClose',
    bodyClass: 'wfm-body set-body',
    body,
    buttons: [
      { id: 'setSave', label: '保存设置', primary: true },
      { id: 'setCancel', label: '取消', ghost: true },
    ],
  });
  const api = openModalMask('settingsModal', html, {
    closeId: 'setClose',
    focusSelector: mobile && highlightBackup ? '.gf-set-group[open] > summary' : null,
  });
  if (!api) return;
  const overlay = api.overlay;
  const close = api.close;

  const bindWinList = (listEl, addBtn, init) => {
    const rebind = () => { listEl.querySelectorAll('.wfm-win-del').forEach(b => b.onclick = () => b.closest('.wfm-win-row').remove()); };
    listEl.innerHTML = (init || []).map(winRowHtml).join('');
    rebind();
    if (addBtn) addBtn.onclick = () => {
      listEl.insertAdjacentHTML('beforeend', winRowHtml({}));
      rebind();
      const inp = listEl.querySelector('.wfm-win-row:last-child .wfm-win-s');
      if (inp) inp.focus();
    };
  };
  const readWins = (listEl) => {
    const wins = [];
    for (const row of listEl.querySelectorAll('.wfm-win-row')) {
      const start = row.querySelector('.wfm-win-s');
      const duration = row.querySelector('.wfm-win-m');
      if (!start.value && !duration.value && !start.validity.badInput && !duration.validity.badInput) continue;
      const mins = Math.round(duration.valueAsNumber * 60);
      if (!start.value || !Number.isFinite(mins) || mins <= 0) {
        const groupEl = row.closest('.gf-set-group');
        if (groupEl) groupEl.open = true;
        (start.value ? duration : start).focus();
        showToast('请同时填写时段的开始时间和有效时长');
        return null;
      }
      wins.push({ start: start.value, mins });
    }
    return wins;
  };
  const capStore = (state.meta && state.meta.capacity) || {};
  const wdInit = Array.isArray(capStore.globalWorkdayWins) && capStore.globalWorkdayWins.length
    ? capStore.globalWorkdayWins.map(w => ({ start: parseAIStart(w && w.start) || (w && w.start) || '', mins: +(w && w.mins) || 0 }))
    : wdWins;
  const weInit = Array.isArray(capStore.globalWeekendWins) && capStore.globalWeekendWins.length
    ? capStore.globalWeekendWins.map(w => ({ start: parseAIStart(w && w.start) || (w && w.start) || '', mins: +(w && w.mins) || 0 }))
    : weWins;
  bindWinList(overlay.querySelector('#setWdWinsList'), overlay.querySelector('#setWdWinAdd'), wdInit);
  bindWinList(overlay.querySelector('#setWeWinsList'), overlay.querySelector('#setWeWinAdd'), weInit);

  let pickedPomo = pomoDef;
  overlay.querySelectorAll('#setPomoOpts [data-pomo]').forEach(b => {
    b.onclick = () => {
      pickedPomo = +b.dataset.pomo;
      overlay.querySelectorAll('#setPomoOpts [data-pomo]').forEach(x => {
        x.classList.toggle('gf-btn--primary', +x.dataset.pomo === pickedPomo);
        x.classList.toggle('gf-btn--ghost', +x.dataset.pomo !== pickedPomo);
      });
    };
  });

  const nStatus = overlay.querySelector('#setNotifyStatus');
  const refreshNotify = () => {
    if (!nStatus) return;
    if (typeof Notification === 'undefined') { nStatus.textContent = '当前环境不支持系统通知'; return; }
    nStatus.textContent = Notification.permission === 'granted' ? '已开启' : (Notification.permission === 'denied' ? '已被浏览器拒绝' : '未开启');
  };
  refreshNotify();
  overlay.querySelector('#setNotifyPerm').onclick = () => { requestAlarmPermission().then(refreshNotify); };

  {
    const verEl = overlay.querySelector('#setAboutVer');
    if (verEl) {
      const src = ((document.querySelector('script[src*="app.js"]') || {}).src || '');
      const m = src.match(/[?&]v=([\d.]+)/);
      verEl.textContent = m ? ('v' + m[1]) : '—';
    }
  }
  overlay.querySelector('#setClose').onclick = close;
  overlay.querySelector('#setCancel').onclick = close;
  overlay.querySelector('#setSave').onclick = () => {
    const wd = readWins(overlay.querySelector('#setWdWinsList'));
    if (!wd) return;
    const we = readWins(overlay.querySelector('#setWeWinsList'));
    if (!we) return;
    const resetMeta = captureFields(state, ['meta']);
    if (!state.meta) state.meta = {};
    const rollback = [resetMeta, captureFields(state.meta, ['capacity', 'profile', 'ritual', 'prefs'])];
    if (!state.meta.capacity || typeof state.meta.capacity !== 'object') state.meta.capacity = {};
    ensureScoreMeta();
    if (!state.meta.prefs) state.meta.prefs = {};
    if (!state.meta.profile || typeof state.meta.profile !== 'object') state.meta.profile = {};
    if (!state.meta.ritual || typeof state.meta.ritual !== 'object') state.meta.ritual = { morning: '08:30', evening: '21:30', on: true };
    rollback.unshift(
      captureFields(state.meta.capacity, ['globalWorkdayWins', 'globalWeekendWins', 'globalWorkdayHours', 'globalWeekendHours']),
      captureFields(state.meta.profile, ['displayName']),
      captureFields(state.meta.ritual, ['morning', 'evening']),
      captureFields(state.meta.prefs, ['pomoMinutes', 'simpleMode', 'restRemind', 'inboxFreshDays', 'cloudSync'])
    );

    state.meta.capacity.globalWorkdayWins = wd;
    state.meta.capacity.globalWeekendWins = we;
    // 同步派生小时（旧代码路径 / 备份可读）；v8.65 清空时段时归零回落字段，避免仍读旧 global*Hours
    state.meta.capacity.globalWorkdayHours = wd.length ? winsTotalHours(wd) : 0;
    state.meta.capacity.globalWeekendHours = we.length ? winsTotalHours(we) : 0;

    const dn = overlay.querySelector('#setDisplayName');
    state.meta.profile.displayName = dn ? String(dn.value || '').trim().slice(0, 24) : '';
    const rm = overlay.querySelector('#setRitualMorning');
    const re = overlay.querySelector('#setRitualEvening');
    if (rm) state.meta.ritual.morning = rm.value || '';
    if (re) state.meta.ritual.evening = re.value || '';
    state.meta.prefs.pomoMinutes = pickedPomo;
    const sm = overlay.querySelector('#setSimpleMode');
    if (sm) state.meta.prefs.simpleMode = !!sm.checked;
    const rr = overlay.querySelector('#setRestRemind');
    if (rr) state.meta.prefs.restRemind = !!rr.checked;
    const ifd = overlay.querySelector('#setInboxFresh');
    if (ifd) {
      const n = Math.round(+ifd.value);
      state.meta.prefs.inboxFreshDays = (!isFinite(n) || n < 0) ? 7 : Math.min(90, n);
    }

    const keyIn = overlay.querySelector('#setApiKey');
    const key = keyIn ? String(keyIn.value || '').trim() : null;
    const baseIn = overlay.querySelector('#setApiBase');
    const base = baseIn ? String(baseIn.value || '').trim() : null;
    const modelIn = overlay.querySelector('#setApiModel');
    const model = modelIn ? String(modelIn.value || '').trim() : null;
    const csEn = overlay.querySelector('#setCloudSyncEnabled');
    const csApi = overlay.querySelector('#setCloudSyncApi');
    const csPullStart = overlay.querySelector('#setCloudSyncPullStart');
    const csToken = overlay.querySelector('#setCloudSyncToken');
    if (csEn || csApi || csPullStart || csToken) {
      ensureCloudSyncPrefs();
      if (csEn) state.meta.prefs.cloudSync.enabled = !!csEn.checked;
      if (csApi) state.meta.prefs.cloudSync.apiBase = normalizeApiBase(csApi.value) || CLOUD_SYNC_DEFAULT_API;
      if (csPullStart) state.meta.prefs.cloudSync.pullOnStart = !!csPullStart.checked;
      if (csToken) state.meta.prefs.cloudSync.syncToken = String(csToken.value || '').trim();
      if (state.meta.prefs.cloudSync.enabled) ensureSyncOwner();
    }
    const md = overlay.querySelector('#setMode');
    const mode = md ? (md.value === 'light' ? 'light' : 'dark') : null;
    const switchMode = mode && mode !== (document.documentElement.dataset.mode || 'dark');
    const extras = [];
    if (key !== null) extras.push([LLM_KEY_STORAGE, key || null]);
    if (base !== null) extras.push([LLM_BASE_STORAGE, base || null]);
    if (model !== null) extras.push([LLM_MODEL_STORAGE, model || null]);
    if (switchMode) extras.push(['goalflow.mode', mode]);
    if (!saveMeta(extras)) {
      rollback.forEach(undo => undo());
      return;
    }
    if (key !== null || base !== null || model !== null) {
      persistLLMConfig({
        key: key !== null ? key : undefined,
        base: base !== null ? base : undefined,
        model: model !== null ? model : undefined,
      });
    }
    if (switchMode) { location.reload(); return; }
    syncSimpleModeClass();
    close();
    afterChange();
    try { renderAppTitle(); } catch (e) { }
    const tipBits = [];
    if (state.meta.profile.displayName) tipBits.push('称呼「' + state.meta.profile.displayName + '」');
    const wh = (winsTotalHours(wd) || 0) + (winsTotalHours(we) || 0);
    if (wh) tipBits.push('空闲 ' + wh + 'h/周');
    showToast('✅ 设置已永久保存' + (tipBits.length ? ' · ' + tipBits.join(' · ') : ''));
  };

  const snapBox = overlay.querySelector('#setSnapList');
  const renderSnaps = () => {
    const snaps = listSnapshots();
    snapBox.innerHTML = snaps.length
      ? snaps.map(s => {
        const d = new Date(s.at);
        const cnt = (() => { try { const p = JSON.parse(s.payload); return (p.workflows || []).reduce((a, w) => a + (w.nodes || []).length, 0); } catch (e) { return '?'; } })();
        return `<div class="set-snap-row"><span class="set-snap-t">${d.getMonth() + 1}/${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}</span><span class="set-snap-m">${cnt} 节点</span><button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" data-snap="${s.at}">↩ 恢复</button></div>`;
      }).join('')
      : '<div class="hint">暂无快照（保存后自动生成）。</div>';
    snapBox.querySelectorAll('[data-snap]').forEach(b => b.onclick = () => { restoreSnapshot(+b.dataset.snap); close(); });
  };
  renderSnaps();
  const fsStatus = overlay.querySelector('#setFsStatus');
  fsStatusText().then(t => { if (fsStatus) fsStatus.textContent = t; });
  overlay.querySelector('#setFsBind').onclick = async () => { await chooseBackupFile(); fsStatusText().then(t => { if (fsStatus) fsStatus.textContent = t; }); };
  overlay.querySelector('#setFsLoad').onclick = () => fsLoadFromFile();
  overlay.querySelector('#setFsUnbind').onclick = async () => { await fsUnbind(); fsStatusText().then(t => { if (fsStatus) fsStatus.textContent = t; }); };
  // v8.51：备份只走设置内入口（不再依赖顶栏隐藏按钮）
  const ex = overlay.querySelector('#setExportJson');
  if (ex) ex.onclick = () => { try { exportBackup(); } catch (e) { showToast('⚠️ 导出失败'); } };
  const im = overlay.querySelector('#setImportJson');
  if (im) im.onclick = () => {
    const fin = document.getElementById('importFile');
    if (fin) fin.click();
    else showToast('⚠️ 找不到恢复入口');
  };
  const readCloudSyncForm = () => {
    ensureCloudSyncPrefs();
    const csEn = overlay.querySelector('#setCloudSyncEnabled');
    const csApi = overlay.querySelector('#setCloudSyncApi');
    const csPullStart = overlay.querySelector('#setCloudSyncPullStart');
    const csToken = overlay.querySelector('#setCloudSyncToken');
    if (csEn) state.meta.prefs.cloudSync.enabled = !!csEn.checked;
    if (csApi) state.meta.prefs.cloudSync.apiBase = normalizeApiBase(csApi.value) || CLOUD_SYNC_DEFAULT_API;
    if (csPullStart) state.meta.prefs.cloudSync.pullOnStart = !!csPullStart.checked;
    if (csToken) state.meta.prefs.cloudSync.syncToken = String(csToken.value || '').trim();
    if (state.meta.prefs.cloudSync.enabled) ensureSyncOwner();
    return state.meta.prefs.cloudSync;
  };
  const persistCloudSyncForm = () => {
    readCloudSyncForm();
    return saveMeta([]);
  };
  const refreshCloudStatus = () => {
    const el = overlay.querySelector('#setCloudSyncStatus');
    if (el) el.textContent = cloudSyncStatusLine();
  };
  const owIn = overlay.querySelector('#setCloudSyncOwner');
  const owReset = overlay.querySelector('#setCloudSyncOwnerReset');
  if (owReset && owIn) {
    owReset.onclick = async () => {
      const ok = await confirmModal({
        icon: '🔑', title: '重新生成 Owner', danger: true, okText: '生成',
        text: '更换 Owner 等于切换到另一套云端数据空间，是否继续？',
      });
      if (!ok) return;
      owIn.value = resetSyncOwner();
      refreshCloudStatus();
    };
  }
  const btnPush = overlay.querySelector('#setCloudSyncPush');
  if (btnPush) btnPush.onclick = async () => {
    if (!persistCloudSyncForm()) { showToast('⚠️ 设置未保存'); return; }
    if (!cloudSyncEnabled()) { showToast('请先勾选启用并填写 API'); return; }
    btnPush.disabled = true;
    try {
      const ok = await pushCloudState({});
      refreshCloudStatus();
      if (ok) showToast('已上传到服务器');
    } finally { btnPush.disabled = false; }
  };
  const btnPull = overlay.querySelector('#setCloudSyncPull');
  if (btnPull) btnPull.onclick = async () => {
    if (!persistCloudSyncForm()) { showToast('⚠️ 设置未保存'); return; }
    if (!cloudSyncEnabled()) { showToast('请先勾选启用并填写 API'); return; }
    btnPull.disabled = true;
    try {
      const ok = await pullCloudState({ apply: true });
      refreshCloudStatus();
      if (ok) close();
    } finally { btnPull.disabled = false; }
  };
  overlay.onclick = e => { if (e.target === overlay) close(); };
  if (highlightBackup) {
    const sec = overlay.querySelector('#setBackupSection');
    if (mobile) sec.closest('.gf-set-group').scrollIntoView({ block: 'start' });
    else setTimeout(() => {
      if (sec && sec.isConnected) try { sec.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { }
    }, 120);
  }
}

/* v9.28：今日「换一批」与晨计划「换预选」文案区分 */
const MIT_SKIP_BTN_TITLE = '换一批：跳过今日 MIT，算法选下一条（可撤销；不是晨计划里的「换预选」）';

function refreshTodayJourneyUi() {
  try { renderTodayJourneyBar(); } catch (e) { }
  if (typeof isPeachMobile === 'function' && isPeachMobile() && currentView() === 'today' && _todaySubview !== 'hub') {
    try { renderTodayPanel(); } catch (e) { }
  }
}

/** @param {{ peachMobile?: boolean }} opts peach 移动：示例条 + scope，不含历史/备份条 */
function buildTodayJourneyStripsHtml(opts = {}) {
  const peachMobile = !!opts.peachMobile;
  ensureScoreMeta();
  const j = ensureJourneyMeta();
  const parts = [];
  const showOwnGoals = state.meta.onboarded && state.meta.journey && state.meta.journey.startedWithDemo && !j.ownGoalsDismissed;
  if (showOwnGoals) {
    parts.push(`<div class="journey-strip journey-strip--own">
      <span>${peachMobile ? '当前是示例数据。' : '示例玩腻了？'}去规划换成你的目标。</span>
      <button type="button" class="gf-btn gf-btn--sm gf-btn--primary" id="journeyGoPlan">去规划</button>
      <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost journey-x" id="journeyOwnDismiss" title="不再显示">✕</button>
    </div>`);
  }
  if (!j.scopeHintDismissed) {
    const fid = todayWfFilterId();
    const fw = fid ? workflowById(fid) : null;
    const scopeLbl = fw ? (fw.name || '当前项目') : '当前项目';
    const scopeTxt = peachMobile
      ? `<b>清单</b>可切「${esc(scopeLbl)}」等项目 · <b>本时间流</b>与汇总始终全项目 · <button type="button" class="journey-link" id="journeyOpenHub">📊 汇总</button>`
      : `<b>执行区只看「${esc(scopeLbl)}」</b> · 点侧栏项目名可切换 · <button type="button" class="journey-link" id="journeyOpenHub">📊 今日汇总</button> = 全项目排期全貌`;
    parts.push(`<div class="journey-strip journey-strip--scope">
      <span class="journey-scope-txt" title="多项目时如何理解今日池">${scopeTxt}</span>
      <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost journey-x" id="journeyScopeDismiss" title="不再显示口诀">✕</button>
    </div>`);
  }
  if (!peachMobile && typeof isMobileLayout === 'function' && isMobileLayout()) {
    parts.push(`<div class="journey-strip journey-strip--history m-only">
      <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="journeyHist">📜 晨晚记录</button>
      <span class="hint">晨/晚/周回顾记录 · 深链 #/history</span>
    </div>`);
  }
  if (!peachMobile && journeyNeedsFirstWeekBackup() && prefsSimpleMode()) {
    parts.push(`<div class="journey-strip journey-strip--backup">
      <span>首周提醒：数据只在本机，去 ⚙ 导出 JSON 备份。</span>
      <button type="button" class="gf-btn gf-btn--sm" id="journeyBkSet">去设置</button>
      <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost journey-x" id="journeyBkDismiss">知道了</button>
    </div>`);
  }
  return parts.join('');
}

function bindTodayJourneyStrips(root) {
  if (!root) return;
  const gp = root.querySelector('#journeyGoPlan');
  if (gp) gp.onclick = () => switchView('plan');
  const od = root.querySelector('#journeyOwnDismiss');
  if (od) od.onclick = () => { dismissJourneyHint('ownGoalsDismissed'); refreshTodayJourneyUi(); };
  const hub = root.querySelector('#journeyOpenHub');
  if (hub) hub.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openTodayScheduleHub(); };
  const sd = root.querySelector('#journeyScopeDismiss');
  if (sd) sd.onclick = () => { dismissJourneyHint('scopeHintDismissed'); refreshTodayJourneyUi(); };
  const hist = root.querySelector('#journeyHist');
  if (hist) hist.onclick = () => openHistory();
  const bk = root.querySelector('#journeyBkSet');
  if (bk) bk.onclick = () => openSettingsModal({ highlightBackup: true });
  const bkd = root.querySelector('#journeyBkDismiss');
  if (bkd) bkd.onclick = () => { dismissJourneyHint('firstBackupTipDismissed'); refreshTodayJourneyUi(); renderBackupTip(); };
}

/* v8.60 UX 旅程：今日执行区常驻条（简洁模式也可见）——换自己的目标 / 多项目口诀 / 移动历史入口 */
function renderTodayJourneyBar() {
  const box = document.getElementById('todayJourneyBar');
  if (!box) return;
  if (_todaySubview === 'hub') { box.replaceChildren(); return; }
  // v8.64：peach 移动走时间流上方条（见 fillTodayMobileStream），不在执行区堆旅程条
  if (typeof isPeachMobile === 'function' && isPeachMobile()) { box.replaceChildren(); return; }
  box.innerHTML = buildTodayJourneyStripsHtml({ peachMobile: false });
  bindTodayJourneyStrips(box);
}

function renderPlanJourneyHint() {
  const box = document.getElementById('planJourneyHint');
  if (!box) return;
  const j = ensureJourneyMeta();
  if (j.planBranchDismissed) { box.replaceChildren(); return; }
  const demo = !!(state.meta.journey && state.meta.journey.startedWithDemo);
  const hasTree = (state.nodes || []).length > 1;
  if (!demo && hasTree) { box.replaceChildren(); return; }
  const body = demo
    ? '当前多半是示例数据：可以继续在「今日」练两天；要正式开工 → 在下方粘贴你的计划并点「解析」，或清空后重来。'
    : '还没有目标树：先把年度计划粘进文本框 →「解析并生成」→ 按向导补里程碑/习惯；执行仍回到「今日」。';
  box.innerHTML = `<div class="journey-plan-hint">
    <span>${esc(body)}</span>
    ${demo ? '<button type="button" class="gf-btn gf-btn--sm" id="planHintToday">回今日练手</button>' : ''}
    <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost journey-x" id="planHintDismiss" title="不再显示">✕</button>
  </div>`;
  const pt = box.querySelector('#planHintToday');
  if (pt) pt.onclick = () => switchView('today');
  const pd = box.querySelector('#planHintDismiss');
  if (pd) pd.onclick = () => { dismissJourneyHint('planBranchDismissed'); renderPlanJourneyHint(); };
}

/* 行内编辑使用原节点身份，只写本次字段；失败时保留表单输入，不把草稿带进下一次保存。 */
function appendTodayNode(wf, node) {
  if (workflowById(wf.id) !== wf || wf.archived) { showToast('项目已变化，无法新增任务'); return false; }
  wf.nodes.push(node);
  if (!save()) { wf.nodes.pop(); return false; }
  afterChange();
  return true;
}
function editTodayNode(wfId, id, text) {
  const w = workflowById(wfId);
  const n = nodeInWorkflow(wfId, id);
  const t = String(text || '').trim();
  if (!n) { showToast('任务或所属项目已不存在'); return false; }
  if (!t) { showToast('任务名称不能为空'); return false; }
  if (t === n.text) return true;
  const draft = { ...n, text: t };
  applySuggestions(draft, t, { skipRecur: !!n.recurrence || n.role === 'habit' });
  const label = draft.deadline || n.deadline || n.deadlineText || n.deadlineDate;
  setNodeDeadline(draft, label, draft.deadline ? null : n.deadlineAnchor);
  const sc = inferScale(t, draft.deadlineDate, draft.daysLeft, w.nodes.some(x => x.parentId === id));
  draft.scale = sc === 'month' && !draft.deadlineDate && (n.scale === 'day' || n.slot) ? n.scale : sc;
  const fields = Object.fromEntries(Object.entries(draft).filter(([key, value]) => n[key] !== value));
  return commitNodeFields(wfId, id, fields, n);
}
function deleteTodayNode(wfId, id) {
  return deleteNode(id, wfId);
}
function addTodayNode(wfId, opts) {
  opts = opts || {};
  const w = workflowById(wfId);
  if (!w || !w.nodes || !w.nodes.length) { showToast('请先为该项目创建目标树'); return; }
  const root = w.nodes[0];
  let maxId = w.nodes.reduce((m, n) => Math.max(m, +(n.id || 'n0').slice(1) || 0), 0);
  const text = opts.habit ? '每天新习惯（点文字编辑）' : '新任务（点文字编辑）';
  const node = newNode({ id: 'n' + (++maxId), text, im: Math.min(5, root.im || 3), ur: 3, parentId: root.id, scale: 'day', source: 'insert' });
  if (opts.habit) { node.role = 'habit'; node.slot = 'h1'; node.estimateMinutes = 10; node.ur = 2; }
  else { node.estimateMinutes = 30; if (opts.slot) node.slot = opts.slot; }
  return appendTodayNode(w, node);
}
/* ============ 习惯编辑器（独立输入 + 灵活周期规划） ============ */
const HABIT_TYPES = [
  ['daily', '每天'],
  ['weekdays', '仅工作日（周一至周五）'],
  ['weekends', '仅周末（周六日）'],
  ['weekly', '每周指定几天'],
  ['interval', '每隔 N 天'],
  ['monthly', '每月指定日'],
  ['timesPerWeek', '每周 N 次（不限哪天）'],
];
function openHabitEditor(wfId, nodeId, taskMode) {
  if (!document.getElementById('habitModal')) return;
  ensureWorkflows();
  const w = workflowById(wfId || state.activeWorkflowId);
  if (!w || w.archived) { showToast('所属项目不存在或已归档'); return; }
  if (!w || !(w.nodes || []).length) { showToast('⚠️ 请先在「目标规划」解析一个目标，再添加习惯'); return; }
  const editing = nodeId ? (w.nodes.find(n => n.id === nodeId) || null) : null;
  if (nodeId && !editing) { showToast('任务已不存在'); return; }
  const r = editing ? habitRecurrence(editing) : { type: 'daily' };
  const days = r.days || [1, 3, 5];
  const wdChecks = WD_LABEL.map((l, i) => `<label class="hb-wd"><input type="checkbox" data-hbwd="${i}"${days.indexOf(i) >= 0 ? ' checked' : ''}><span>${l}</span></label>`).join('');
  const typeOpts = HABIT_TYPES.map(([k, l]) => `<option value="${k}"${r.type === k ? ' selected' : ''}>${l}</option>`).join('');
  const ttl = taskMode ? '循环周期' : (editing ? '编辑习惯' : '新建习惯');
  const sub = taskMode ? '给任务设循环 · 到期日自动出现在今日清单，完成本次后自动排下次' : '习惯贵在简单重复 · 选一种循环方式，到期日自动出现在今日打卡';
  const hbBody = `
      <label class="wfm-row"><span>${taskMode ? '任务名称' : '习惯名称'}</span><input id="hbText" class="gf-input" value="${esc(editing ? editing.text : '')}" placeholder="如：冥想 / 阅读 / 拉伸"></label>
      <label class="wfm-row"><span>循环方式</span><select id="hbType" class="gf-input gf-select">${typeOpts}</select></label>
      <div class="wfm-row hb-sub" id="hbWeekly" style="display:${r.type === 'weekly' ? 'flex' : 'none'}"><span>每周哪几天</span><div class="hb-wds">${wdChecks}</div></div>
      <label class="wfm-row hb-sub" id="hbInterval" style="display:${r.type === 'interval' ? 'flex' : 'none'}"><span>每隔几天</span><input id="hbIntervalN" type="number" min="1" max="60" class="gf-input" value="${r.interval || 2}"></label>
      <label class="wfm-row hb-sub" id="hbMonthly" style="display:${r.type === 'monthly' ? 'flex' : 'none'}"><span>每月几号</span><input id="hbMonthDay" type="number" min="1" max="31" class="gf-input" value="${r.dayOfMonth || 1}"></label>
      <label class="wfm-row hb-sub" id="hbTimes" style="display:${r.type === 'timesPerWeek' ? 'flex' : 'none'}"><span>每周几次</span><input id="hbTimesN" type="number" min="1" max="7" class="gf-input" value="${r.times || (editing && editing.timesPerWeek) || 3}"></label>
      <div class="wfm-2col">
        <label class="wfm-row"><span>计划时间（可选）</span><input id="hbTime" type="time" class="gf-input" value="${(editing && editing.time) || ''}" title="每天几点做 · 今日清单按此排序，不会弹提醒"></label>
        <label class="wfm-row"><span>预计时长（分钟）</span><input id="hbEst" type="number" min="1" max="999" step="5" class="gf-input" value="${editing ? (editing.estimateMinutes || 10) : 10}"></label>
      </div>
      <label class="wfm-row"><span>触发线索（可选 · 习惯叠加）</span><input id="hbAnchor" class="gf-input" value="${esc((editing && editing.anchor) || '')}" placeholder="在[既有行为]之后，如：早餐后 / 通勤后"></label>
      <div class="hb-preview" id="hbPreview"></div>
      <div class="wfm-actions">${taskMode && editing && editing.recurrence ? '<button type="button" class="gf-btn gf-btn--ghost" id="hbClearRec">清除循环</button>' : ''}<button type="button" class="gf-btn gf-btn--ghost" id="hbCancel">取消</button><button type="button" class="gf-btn gf-btn--primary" id="hbSave">${taskMode ? '保存周期' : (editing ? '保存' : '添加习惯')}</button></div>`;
  const html = buildModalHtml({
    icon: '🔁',
    title: ttl,
    sub,
    closeId: 'hbClose',
    bodyClass: 'wfm-body',
    body: hbBody,
    buttons: [],
  });
  const api = openModalMask('habitModal', html, { closeId: 'hbClose' });
  if (!api) return;
  const overlay = api.overlay;
  const close = api.close;
  const $ = id => overlay.querySelector('#' + id);
  const subMap = { weekly: 'hbWeekly', interval: 'hbInterval', monthly: 'hbMonthly', timesPerWeek: 'hbTimes' };
  function readRec() {
    const t = $('hbType').value;
    const rec = { type: t };
    if (t === 'weekly') rec.days = [...overlay.querySelectorAll('[data-hbwd]')].filter(c => c.checked).map(c => +c.dataset.hbwd);
    if (t === 'interval') { rec.interval = clamp(+$('hbIntervalN').value || 2, 1, 60); rec.anchorDate = (editing && editing.recurrence && editing.recurrence.anchorDate) || dateKey(); }
    if (t === 'monthly') rec.dayOfMonth = clamp(+$('hbMonthDay').value || 1, 1, 31);
    if (t === 'timesPerWeek') rec.times = clamp(+$('hbTimesN').value || 3, 1, 7);
    return rec;
  }
  const syncSub = () => {
    const t = $('hbType').value;
    Object.keys(subMap).forEach(k => { $(subMap[k]).style.display = 'none'; });
    if (subMap[t]) $(subMap[t]).style.display = 'flex';
    $('hbPreview').textContent = '循环：' + recurrenceLabel({ recurrence: readRec() });
  };
  $('hbType').onchange = syncSub;
  overlay.querySelectorAll('[data-hbwd]').forEach(c => c.onchange = syncSub);
  ['hbIntervalN', 'hbMonthDay', 'hbTimesN'].forEach(id => { $(id).oninput = syncSub; });
  syncSub();
  $('hbCancel').onclick = close;
  if ($('hbClearRec')) $('hbClearRec').onclick = () => {
    if (!editing) return;
    if (!commitNodeFields(w.id, nodeId, { recurrence: null, recur: false, timesPerWeek: 0, lastRecDone: '' }, editing)) return;
    close(); showToast('已清除循环 · 恢复为普通任务');
  };
  $('hbSave').onclick = () => {
    const text = ($('hbText').value || '').trim();
    if (!text) { showToast(taskMode ? '⚠️ 请填写任务名称' : '⚠️ 请填写习惯名称'); $('hbText').focus(); return; }
    const rec = readRec();
    if (rec.type === 'weekly' && !(rec.days || []).length) { showToast('⚠️ 请至少选择一天'); return; }
    const tpw = rec.type === 'timesPerWeek' ? rec.times
      : rec.type === 'weekly' ? rec.days.length
        : rec.type === 'weekdays' ? 5 : rec.type === 'weekends' ? 2 : rec.type === 'daily' ? 7 : 0;
    const time = $('hbTime').value || '';
    const est = clamp(+$('hbEst').value || 10, 1, 999);
    const anchor = ($('hbAnchor').value || '').trim();
    if (workflowById(w.id) !== w || w.archived) { showToast('项目已变化，请重新打开'); return; }
    const fields = { text, recurrence: rec, timesPerWeek: tpw, time, estimateMinutes: est, anchor };
    if (editing) {
      if (taskMode) fields.recur = false;
      else Object.assign(fields, { role: 'habit', recur: true, scale: 'day' });
      if (time !== editing.time) {
        fields.timeDk = time ? dateKey() : '';
        if (!editing._remindManual && editing._remindOff !== dateKey()) fields.remindAt = remindAtFromTime(time, today0());
      }
      if (!commitNodeFields(w.id, nodeId, fields, editing)) return;
    } else {
      const root = w.nodes[0];
      if (!root) { showToast('项目目标树已变化，请重新打开'); return; }
      const maxId = w.nodes.reduce((m, n) => Math.max(m, +(n.id || 'n0').slice(1) || 0), 0);
      if (!appendTodayNode(w, newNode({
        id: 'n' + (maxId + 1), text, im: Math.min(5, root.im || 3), ur: 2, parentId: root.id, scale: 'day',
        source: 'habit', role: 'habit', recur: true, ...fields, timeDk: time ? dateKey() : '',
      }))) return;
    }
    close();
    showToast(taskMode ? `已设循环 · ${recurrenceLabel({ recurrence: rec })}「${text.slice(0, 12)}」` : (editing ? '已更新习惯周期' : `已添加习惯 · ${recurrenceLabel({ recurrence: rec })}「${text.slice(0, 12)}」`));
  };
  setTimeout(() => { const t = $('hbText'); if (t) t.focus(); }, 30);
}
/* 行级渐进披露：展开状态跨重渲染保持 */
const _rowExpanded = new Set();
/* 情境标签过滤：'' = 全部；选中某标签后今日执行清单/习惯按此切片 */
let _ctxFilter = '';
let _todaySubview = 'exec'; /* exec | hub */
/* v8.48: 今日视图项目过滤 —— 与 activeWorkflowId 解耦；排期预算按 prefs.todayWfOrder，不按当前编辑项目。 */
function todayWfOnlyOn() { return !!todayWfFilterId(); }
function toggleTodayWfOnly() {
  if (todayWfFilterId()) clearTodayWfFilter();
  else setTodayWfFilter(state.activeWorkflowId);
  afterChange();
}
function toggleTodayWfFilter(wfId) {
  if (!wfId) return;
  // v8.59：汇总内联页藏了执行清单——点项目「只看」必须先退回 exec，否则主页看起来「点了没变」
  if (_todaySubview === 'hub') setTodaySubview('exec');
  // v8.72：再点同一项目不恢复「全部」（执行区恒为单项目过滤）
  setTodayWfFilter(wfId);
  afterChange();
}
function renderTodayCtxBar(entries) {
  const box = document.getElementById('todayCtxBar');
  if (!box) return;
  const counts = {};
  entries.forEach(e => (e.node.tags || []).forEach(t => { counts[t] = (counts[t] || 0) + 1; }));
  const tags = Object.keys(counts).sort();
  if (!tags.length) { box.replaceChildren(); if (_ctxFilter) _ctxFilter = ''; return; }
  if (_ctxFilter && !counts[_ctxFilter]) _ctxFilter = '';
  const chip = (label, val, cnt, on) => `<button type="button" class="ctx-chip${on ? ' on' : ''}" data-ctx="${esc(val)}">${esc(label)}${cnt != null ? ` <span class="ctx-n">${cnt}</span>` : ''}</button>`;
  box.innerHTML = `<span class="ctx-bar-lbl">🏷 情境</span>` +
    chip('全部', '', null, !_ctxFilter) +
    tags.map(t => chip(t, t, counts[t], _ctxFilter === t)).join('');
  box.querySelectorAll('[data-ctx]').forEach(b => b.onclick = () => { _ctxFilter = b.dataset.ctx || ''; afterChange(); });
}
function todayRowHtml(entry, opts) {
  opts = opts || {};
  const n = entry.node || entry;
  const wfId = entry.wfId || state.activeWorkflowId || '';
  const wfName = entry.wfName || '';
  const isWfTop = !!entry.isWfTop;
  const habit = n.recur || n.role === 'habit';
  const isMicro = (n.estimateMinutes || 99) <= 10;
  const expanded = _rowExpanded.has(wfId + '|' + n.id);
  const timeVal = n.time || '';
  const remind = todayRemindValue(n);
  const est = n.estimateMinutes ?? '';
  const streak = habitStreakOf(n, wfId);
  const hw = habit ? habitWeekLog(n, wfId) : null;
  const hs = hw && hw.rec ? habitStrength(hw.rec) : null;
  // v8.0 UX 精简：习惯 meta 合并为一条（详情都在 title 里），不再 4 段连排
  const habitMeta = habit
    ? `<span class="today-meta habit-freq" title="习惯分轨：本周 ${hw.done}/${hw.target}${hw.left ? ` · 差${hw.left}次` : ' · 已达成'}${hs && hs.samples ? ` · 强度${hs.pct}%（漏做按频率衰减不清零）` : ''}${streak ? ` · 连续${streak.cur}天` : ''}">📈 ${hw.done}/${hw.target}${streak ? ` 🔥${streak.cur}` : ''}</span>`
    : '';
  const recurMeta = (habit || (n.recurrence && n.recurrence.type)) ? `<span class="today-meta habit-recur" title="循环周期 · 点行尾「🔁 周期」可编辑">${esc(recurrenceLabel(n))}</span>` : '';
  const waitMeta = isNodeWaiting(n) ? `<span class="today-meta wait-tag" title="${esc(n.waitNote || '等待外部')}">⏳ 等待中${n.waitNote ? ' · ' + esc(n.waitNote) : ''}</span>` : '';
  const blockMeta = isNodeBlocked(n) ? `<span class="today-meta block-tag" title="${esc(n.waitNote || '被阻塞')}">🚫 阻塞${n.waitNote ? ' · ' + esc(n.waitNote) : ''}</span>` : '';
  const anchorCue = habit ? (n.anchor || '').trim() : '';
  const anchorWaiting = !!(anchorCue && !habitAnchorFiredToday(wfId, n.id));
  const anchorMeta = anchorCue
    ? (anchorWaiting
      ? `<span class="today-meta anchor-tag wait" title="触发线索尚未发生：完成含「${esc(anchorCue)}」的事项，或点「线索到了」后本习惯会提前">⏳ 等 ⚓ ${esc(anchorCue)}后</span>`
      : `<span class="today-meta anchor-tag on" title="触发线索已发生，该做这条习惯了">⚓ ${esc(anchorCue)}后 · 已触发</span>`)
    : '';
  const tagMeta = (n.tags && n.tags.length) ? `<span class="today-meta ctx-tag" title="情境标签">🏷 ${esc(n.tags.join(' '))}</span>` : '';
  const overflowMeta = n._overflow ? `<span class="today-meta overflow-tag" title="超出今日可投入预算（多项目共享同一每日容量），建议删减、顺延到明天或调大⚙每日投入">🌊 溢出</span>` : '';
  // v8.14: ② 次重要行直接显示优先级分（用户反馈「看不到第二项的分数」），title 带分解明细
  // v8.15: 「算法分」→「优先级分」并写明用途——与「今日表现分」（完成累计）区分，避免同名异义
  const nextScoreMeta = opts.nextTop ? (() => {
    const fsp = focusScoreParts(n);
    const brk = fsp.parts.filter(p => p.pts !== 0 && !p.note).slice(0, 4).map(p => `${p.label} ${p.pts > 0 ? '+' : ''}${p.pts}`).join(' · ');
    return `<span class="today-meta next-top-score" title="② 优先级分：算法排序用，决定「谁先做的」——不是完成评价｜分解：${esc(brk)}">② 优先 ${fsp.total}</span>`;
  })() : '';
  const listPinned = !!opts.listPinned || isTodayListPinned(wfId, n.id);
  // v8.31: 目标链高亮 —— 链上点亮，链外压暗（prefs.chainHighlight）
  const chainOn = !!opts.chainOn;
  const chainDim = !!opts.chainDim;
  const rowCls = [
    'today-row',
    isWfTop ? 'is-top' : '',
    opts.nextTop ? 'next-top' : '',
    listPinned ? 'is-list-pinned' : '',
    habit ? 'is-habit' : '',
    isNodeParked(n) ? 'is-parked' : '',
    n._overflow ? 'is-overflow' : '',
    chainOn ? 'chain-on' : '',
    chainDim ? 'chain-dim' : '',
    expanded ? 'expanded' : '',
    opts.peachSkin ? 'today-row--peach' : ''
  ].filter(Boolean).join(' ');
  const titleLine = `${opts.mitRow ? '<i class="today-pfx mit-badge" title="当下最重要（与时间流 / MIT 同源）">MIT</i>' : ''}${listPinned ? '<i class="today-pfx pin-badge" title="今日置顶 · 仅影响今日清单顺序">置顶</i>' : ''}${opts.nextTop ? '<i class="today-pfx next-top-badge" title="② 次重要 · 今日池算法排序仅次于 MIT，值得排进下一段专注">②</i>' : ''}${isWfTop ? '<i class="today-pfx" title="各流最重要">★</i>' : ''}${habit ? '<i class="today-pfx">循环</i>' : ''}${isMicro ? '<i class="today-pfx">微</i>' : ''}${isPeachMobile()
    ? `<textarea class="today-txt-in" rows="1" data-edit="${n.id}" data-wf="${wfId}" title="编辑文案 · 回车或失焦保存" aria-label="任务文案">${esc(n.text)}</textarea>`
    : `<input class="today-txt-in" data-edit="${n.id}" data-wf="${wfId}" value="${esc(n.text)}" title="编辑文案 · 回车或失焦保存" aria-label="任务文案">`}`;
  const metaLine = `${nextScoreMeta}${wfName ? `<span class="today-meta wf-tag">${esc(wfName)}</span>` : ''}${timeVal ? `<span class="today-meta">🕐 ${esc(timeVal)}</span>` : ''}${recurMeta}${habit ? habitMeta : (streak ? `<span class="today-meta streak" title="习惯连续天数（执行记录驱动）">🔥 ${streak.cur}天</span>` : '')}${anchorMeta}${tagMeta}${n.daysLeft != null ? `<span class="today-meta meta-dleft">${n.overdue ? '逾期' : '剩'}${Math.abs(n.daysLeft)}天</span>` : ''}${waitMeta}${blockMeta}${overflowMeta}`;
  const peachAmt = opts.peachSkin && est !== '' ? `<span class="peach-row-amt" title="计划时长">${est}′</span>` : '';
  // v8.32：提醒 / 开始 / 估时各成字段块，移动端两列+删除通栏，避免「只有提醒、开始时间无图标」
  const moreInner = `<div class="today-timing">
      <label class="today-time-field" title="到点弹通知（闹钟，可选）">
        <span class="ttf-lbl">⏰ 提醒</span>
        <input type="time" class="today-remind" data-remind="${n.id}" data-wf="${wfId}" value="${remind}" aria-label="提醒时间">
      </label>
      <label class="today-time-field" title="计划几点开始做（今日按此排序，不会弹提醒）">
        <span class="ttf-lbl">🕐 开始</span>
        <input type="time" class="today-time" data-time="${n.id}" data-wf="${wfId}" value="${timeVal}" aria-label="计划开始时间">
      </label>
      <label class="today-time-field today-est-field" title="计划时长（分钟）">
        <span class="ttf-lbl">⏳ 时长</span>
        <input type="number" class="today-est" min="1" max="999" step="5" data-est="${n.id}" data-wf="${wfId}" value="${est}" placeholder="分" aria-label="计划时长分钟">
      </label>
    </div>
    <div class="today-acts">
      ${opts.micro !== false ? `<button type="button" class="gf-btn gf-btn--sm" data-micro="${n.id}" data-wf="${wfId}" title="5分钟微动作">🫳 微动作</button>` : ''}
      <button type="button" class="gf-btn gf-btn--sm${n.ifThen ? ' woop-on' : ''}" data-woop="${n.id}" data-wf="${wfId}" title="障碍预案（执行意图：如果…就…）">🛡 预案</button>
      ${habit ? `<button type="button" class="gf-btn gf-btn--sm${n.anchor ? ' woop-on' : ''}" data-anchor="${n.id}" data-wf="${wfId}" title="触发线索（习惯叠加：在[既有行为]之后）">⚓ 线索</button>` : ''}
      ${habit && anchorWaiting ? `<button type="button" class="gf-btn gf-btn--sm gf-btn--primary" data-anchorfire="${n.id}" data-wf="${wfId}" title="手动确认触发线索已发生（等价于完成了「${esc(anchorCue)}」）">⚓ 线索到了</button>` : ''}
      ${habit ? `<button type="button" class="gf-btn gf-btn--sm" data-habitedit="${n.id}" data-wf="${wfId}" title="编辑习惯：循环周期 / 计划时间 / 估时 / 触发线索">🔁 周期</button>` : `<button type="button" class="gf-btn gf-btn--sm${(n.recurrence && n.recurrence.type) ? ' woop-on' : ''}" data-recurredit="${n.id}" data-wf="${wfId}" title="设循环周期：到期日自动出现，完成本次后自动排下次">🔁 循环</button>`}
      <button type="button" class="gf-btn gf-btn--sm${n.status === 'waiting' ? ' wait-on' : ''}" data-wait="${n.id}" data-wf="${wfId}" title="标记等待中（退出今日竞选，写清在等什么）">⏳ 等待</button>
      <button type="button" class="gf-btn gf-btn--sm${n.status === 'blocked' ? ' block-on' : ''}" data-block="${n.id}" data-wf="${wfId}" title="标记阻塞（退出今日竞选，写清被什么卡住）">🚫 阻塞</button>
      <button type="button" class="gf-btn gf-btn--sm${(n.tags && n.tags.length) ? ' woop-on' : ''}" data-tags="${n.id}" data-wf="${wfId}" title="情境标签（@电脑 / @外出 / @低能量 / @15分钟）">🏷 标签</button>
      ${!opts.micro && !habit ? `<button type="button" class="gf-btn gf-btn--sm${isTodayListPinned(wfId, n.id) ? ' woop-on' : ''}" data-todaypin="${n.id}" data-wf="${wfId}" title="${isTodayListPinned(wfId, n.id) ? '取消今日置顶（仅影响今日清单顺序，不是 MIT）' : '置顶到今日清单最前（仅今天有效，可多条）'}">${isTodayListPinned(wfId, n.id) ? '已置顶' : '置顶'}</button>` : ''}
      <button type="button" class="gf-btn gf-btn--sm today-del" data-del="${n.id}" data-wf="${wfId}" title="删除该任务（10 秒内可撤销）">🗑 删除</button>
    </div>
    <div class="today-ifthen" data-ifthenbox="${n.id}" style="display:${n.ifThen ? 'flex' : 'none'}">
      <span class="ti-shield">🛡</span>
      <input class="ti-input" data-ifthen="${n.id}" data-wf="${wfId}" value="${esc(n.ifThen || '')}" placeholder="如果[障碍]，我就[应对] · 回车保存">
    </div>
    ${habit ? `<div class="today-ifthen" data-anchorbox="${n.id}" style="display:${n.anchor ? 'flex' : 'none'}">
      <span class="ti-shield">⚓</span>
      <input class="ti-input" data-anchorin="${n.id}" data-wf="${wfId}" value="${esc(n.anchor || '')}" placeholder="在[既有行为]之后 · 如：早餐后 / 通勤后 / 午饭后 · 回车保存">
    </div>` : ''}
    <div class="today-tags-wrap" data-tagsbox="${n.id}" style="display:${(n.tags && n.tags.length) ? 'flex' : 'none'}">
      <div class="today-ifthen"><span class="ti-shield">🏷</span>
        <input class="ti-input" data-tagsin="${n.id}" data-wf="${wfId}" value="${esc((n.tags || []).join(', '))}" placeholder="情境标签，逗号分隔 · 如 @电脑, @15分钟 · 回车保存">
      </div>
      <div class="today-ctx-presets">${['@电脑', '@外出', '@低能量', '@15分钟'].map(t => `<button type="button" class="ctx-chip" data-ctxadd="${t}" data-node="${n.id}" data-wf="${wfId}">${t}</button>`).join('')}</div>
    </div>`;
  return rowChrome({
    cls: rowCls,
    attrs: `data-id="${n.id}" data-wf="${wfId}" draggable="true"`,
    checkLabelCls: 'today-check',
    checkAttrs: ` data-done="${n.id}" data-wf="${wfId}" aria-label="完成"`,
    titleHtml: `<span class="today-txt-line">${titleLine}</span>`,
    metaHtml: metaLine,
    extraHtml: `${peachAmt}<div class="today-row-quick${opts.mitRow && opts.peachSkin ? ' today-row-quick--mit' : ''}">
      ${opts.mitRow && opts.peachSkin ? `<button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="btnSkipMit" title="${esc(MIT_SKIP_BTN_TITLE)}">换一批</button>` : ''}
      ${isWfTop || opts.pomo ? `<button type="button" class="gf-btn gf-btn--sm gf-btn--primary" data-pomo="${n.id}" data-wf="${wfId}" title="番茄钟专注（时长取 MIT 区下拉，默认 25′）">🍅 专注</button>` : ''}
      <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost today-rowmore-btn" data-rowmore="${n.id}" title="更多：移动端可改提醒/计划时间/删除；预案·周期·等待等请用桌面" aria-expanded="${expanded}">${expanded ? '▲ 收起' : '⋯ 更多'}</button>
    </div>`,
    moreHtml: moreInner,
    moreCls: 'today-row-more'
  });
}
function bindTodayPanel(root) {
  if (!root) return;
  root.querySelectorAll('input[data-done]').forEach(cb => {
    cb.onchange = async () => {
      const n0 = nodeInWorkflow(cb.dataset.wf, cb.dataset.done);
      const snapTime = n0 && n0.time;
      const snapEst = n0 && n0.estimateMinutes;
      if (!setNodeDoneInWorkflow(cb.dataset.wf, cb.dataset.done, cb.checked)) { cb.checked = !!n0?.done; return; }
      if (cb.checked && snapTime) {
        try { await offerPullForwardAfterEarlyFinish(cb.dataset.wf, cb.dataset.done, snapTime, snapEst); } catch (e) { }
      }
      afterChange();
    };
  });
  root.querySelectorAll('input[data-remind]').forEach(inp => {
    // v8.3：填入提醒时间时，若系统通知权限还是 default（从未问过），顺势引导授权；
    // 授权失败也不影响 —— tickReminders 到点会走 toast+页头横幅兜底
    inp.onchange = () => {
      if (inp.value && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        requestAlarmPermission();
      }
      if (!setNodeRemind(inp.dataset.wf, inp.dataset.remind, inp.value)) return;
      tickReminders();
    };
  });
  root.querySelectorAll('input[data-est]').forEach(inp => {
    inp.onchange = () => {
      commitNodeFields(inp.dataset.wf, inp.dataset.est, { estimateMinutes: inp.value ? clamp(+inp.value, 1, 999) : null });
    };
  });
  root.querySelectorAll('input[data-time]').forEach(inp => {
    inp.onchange = () => {
      if (!setTodayTaskTime(inp.dataset.wf, inp.dataset.time, inp.value)) {
        inp.value = nodeInWorkflow(inp.dataset.wf, inp.dataset.time)?.time || '';
      }
    };
  });
  root.querySelectorAll('[data-todaypin]').forEach(b => b.onclick = () => {
    toggleTodayListPin(b.dataset.wf, b.dataset.todaypin);
  });
  root.querySelectorAll('[data-edit]').forEach(inp => {
    const fitTitle = () => {
      if (inp.tagName !== 'TEXTAREA') return;
      inp.style.height = 'auto';
      inp.style.height = inp.scrollHeight + 'px';
    };
    fitTitle();
    inp.oninput = fitTitle;
    inp.onkeydown = e => { submitOnEnter(e, () => { inp.blur(); }); };
    inp.onchange = () => editTodayNode(inp.dataset.wf, inp.dataset.edit, inp.value);
  });
  root.querySelectorAll('[data-del]').forEach(b => b.onclick = () => deleteTodayNode(b.dataset.wf, b.dataset.del));
  root.querySelectorAll('[data-rowmore]').forEach(b => b.onclick = () => {
    const row = b.closest('.today-row');
    if (!row) return;
    const key = row.dataset.wf + '|' + b.dataset.rowmore;
    const on = !_rowExpanded.has(key);
    if (on) _rowExpanded.add(key); else _rowExpanded.delete(key);
    row.classList.toggle('expanded', on);
    b.textContent = on ? '▲' : '⋯';
    b.setAttribute('aria-expanded', on ? 'true' : 'false');
  });
  root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
    if (b.dataset.add === 'habit') { openHabitEditor(b.dataset.addWf || state.activeWorkflowId, null); return; }
    addTodayNode(b.dataset.addWf || state.activeWorkflowId, { slot: b.dataset.addSlot || '' });
  });
  root.querySelectorAll('[data-habitedit]').forEach(b => b.onclick = () => openHabitEditor(b.dataset.wf, b.dataset.habitedit));
  root.querySelectorAll('[data-recurredit]').forEach(b => b.onclick = () => openHabitEditor(b.dataset.wf, b.dataset.recurredit, true));
  root.querySelectorAll('[data-micro]').forEach(b => b.onclick = () => {
    addMicroAction(b.dataset.micro, b.dataset.wf);
  });
  root.querySelectorAll('[data-woop]').forEach(b => b.onclick = () => {
    const row = b.closest('.today-row');
    const boxEl = row && row.querySelector('[data-ifthenbox]');
    if (!boxEl) return;
    const show = boxEl.style.display === 'none';
    boxEl.style.display = show ? 'flex' : 'none';
    if (show) { const inp = boxEl.querySelector('input'); if (inp) inp.focus(); }
  });
  root.querySelectorAll('input[data-ifthen]').forEach(inp => {
    inp.onchange = () => {
      commitNodeFields(inp.dataset.wf, inp.dataset.ifthen, { ifThen: inp.value.trim() });
    };
  });
  // v6.4 习惯触发线索（⚓ 习惯叠加）
  root.querySelectorAll('[data-anchor]').forEach(b => b.onclick = () => {
    const row = b.closest('.today-row');
    const boxEl = row && row.querySelector('[data-anchorbox]');
    if (!boxEl) return;
    const show = boxEl.style.display === 'none';
    boxEl.style.display = show ? 'flex' : 'none';
    if (show) { const inp = boxEl.querySelector('input'); if (inp) inp.focus(); }
  });
  root.querySelectorAll('input[data-anchorin]').forEach(inp => {
    inp.onchange = () => {
      commitNodeFields(inp.dataset.wf, inp.dataset.anchorin, { anchor: inp.value.trim() });
    };
  });
  // v8.45：手动确认触发线索已发生
  root.querySelectorAll('[data-anchorfire]').forEach(b => b.onclick = () => {
    const wfId = b.dataset.wf, id = b.dataset.anchorfire;
    const n = nodeInWorkflow(wfId, id);
    if (!n) return;
    if (markHabitAnchorFired(wfId, id)) {
      showToast(`⚓ 已确认「${(n.anchor || '').trim() || '线索'}」→ 该做「${(n.text || '').slice(0, 16)}」`);
      afterChange();
    }
  });
  root.querySelectorAll('[data-pomo]').forEach(b => b.onclick = () => {
    startTaskFocus(b.dataset.wf, b.dataset.pomo, root);
  });
  const setPark = (wfId, nodeId, status) => {
    const n = nodeInWorkflow(wfId, nodeId); if (!n) return;
    if (n.status === status) return commitNodeFields(wfId, nodeId, { status: '', waitNote: '', followUp: '' });
    openParkEditor(wfId, nodeId, status);
  };
  root.querySelectorAll('[data-wait]').forEach(b => b.onclick = () => setPark(b.dataset.wf, b.dataset.wait, 'waiting'));
  root.querySelectorAll('[data-block]').forEach(b => b.onclick = () => setPark(b.dataset.wf, b.dataset.block, 'blocked'));
  // 情境标签：🏷 展开编辑框 + 预设 chips
  root.querySelectorAll('[data-tags]').forEach(b => b.onclick = () => {
    const row = b.closest('.today-row');
    const boxEl = row && row.querySelector('[data-tagsbox]');
    if (!boxEl) return;
    const show = boxEl.style.display === 'none';
    boxEl.style.display = show ? 'flex' : 'none';
    if (show) { const inp = boxEl.querySelector('input'); if (inp) inp.focus(); }
  });
  root.querySelectorAll('input[data-tagsin]').forEach(inp => {
    inp.onkeydown = e => { submitOnEnter(e, () => { inp.blur(); }); };
    inp.onchange = () => {
      const tags = [...new Set(inp.value.split(/[,，]/).map(s => s.trim()).filter(Boolean))];
      commitNodeFields(inp.dataset.wf, inp.dataset.tagsin, { tags });
    };
  });
  root.querySelectorAll('[data-ctxadd]').forEach(b => b.onclick = () => {
    const n = nodeInWorkflow(b.dataset.wf, b.dataset.node);
    if (!n) return;
    const t = b.dataset.ctxadd;
    const tags = Array.isArray(n.tags) ? n.tags : [];
    if (!tags.includes(t)) commitNodeFields(b.dataset.wf, n.id, { tags: tags.concat(t) });
  });
}
/* 等待 / 阻塞条：今日面板底部可见——不竞选，但提醒去催 / 解锁 */
function parkedEntries() {
  ensureWorkflows(); flushActiveWorkflow();
  const out = [];
  state.workflows.forEach(wf => {
    const nodes = wf.nodes || [];
    if (!nodes.length) return;
    computeTree(nodes);
    nodes.filter(n => n.parentId && !n.done && isNodeParked(n)).forEach(n => out.push({ node: n, wfId: wf.id, wfName: wf.name || '' }));
  });
  return out;
}
function openParkEditor(wfId, nodeId, status) {
  if (!document.getElementById('parkModal')) return;
  const n = nodeInWorkflow(wfId, nodeId); if (!n) return;
  const waiting = status === 'waiting';
  const ttl = waiting ? '标记等待中' : '标记阻塞';
  const sub = waiting ? '写清在等什么 · 设个催办日期，到期自动提醒你去催' : '写清被什么卡住 · 解锁后再回到今日竞选';
  const presets = waiting ? `<div class="pk-presets">${[['+1天', 1], ['+3天', 3], ['+1周', 7]].map(([l, d]) => `<button type="button" class="ctx-chip" data-pkpre="${d}">${l}</button>`).join('')}<button type="button" class="ctx-chip" data-pkpre="0">清除日期</button></div>` : '';
  const html = buildModalHtml({
    icon: waiting ? '⏳' : '🚫',
    title: ttl,
    sub,
    closeId: 'pkClose',
    body: `
      <div class="pk-task">${esc(n.text)}</div>
      <label class="wfm-row"><span>${waiting ? '在等什么' : '被什么卡住'}</span><input id="pkNote" class="gf-input" value="${esc(n.waitNote || '')}" placeholder="${waiting ? '如：等客户回复报价' : '如：缺设计稿'}"></label>
      ${waiting ? `<label class="wfm-row"><span>催办日期</span><input id="pkDate" type="date" class="gf-input" value="${esc(n.followUp || '')}"></label>${presets}` : ''}
      <div class="wfm-actions">${n.status === status ? '<button type="button" class="gf-btn gf-btn--ghost" id="pkClear">解除标记</button>' : ''}<button type="button" class="gf-btn gf-btn--ghost" id="pkCancel">取消</button><button type="button" class="gf-btn gf-btn--primary" id="pkSave">保存</button></div>`,
    buttons: [],
  });
  const api = openModalMask('parkModal', html, { closeId: 'pkClose' });
  if (!api) return;
  const overlay = api.overlay;
  const close = api.close;
  const $ = id => overlay.querySelector('#' + id);
  $('pkCancel').onclick = close;
  if ($('pkClear')) $('pkClear').onclick = () => {
    if (!commitNodeFields(wfId, n.id, { status: '', waitNote: '', followUp: '' }, n)) return;
    close(); showToast('已解除标记 · 回到今日竞选');
  };
  overlay.querySelectorAll('[data-pkpre]').forEach(b => b.onclick = () => {
    const d = +b.dataset.pkpre;
    $('pkDate').value = d ? dateKey(addDays(today0(), d)) : '';
  });
  $('pkSave').onclick = () => {
    const fields = { status, waitNote: $('pkNote').value.trim(), followUp: waiting ? $('pkDate').value : '' };
    if (!commitNodeFields(wfId, n.id, fields, n)) return;
    close();
    showToast(waiting ? (n.followUp ? `已标记等待 · ${n.followUp} 提醒催办` : '已标记等待中') : '已标记阻塞');
  };
  setTimeout(() => { const t = $('pkNote'); if (t) t.focus(); }, 30);
}
function renderParkedStrip() {
  const box = document.getElementById('todayParked'); if (!box) return;
  const list = parkedEntries();
  if (!list.length) { box.replaceChildren(); return; }
  list.sort((a, b) => (followUpDue(b.node) ? 1 : 0) - (followUpDue(a.node) ? 1 : 0));
  const dueN = list.filter(ent => followUpDue(ent.node)).length;
  const rows = list.map(ent => {
    const n = ent.node;
    const blocked = isNodeBlocked(n);
    const tag = blocked ? '🚫 阻塞' : '⏳ 等待';
    const due = followUpDue(n);
    const fuMeta = !blocked && n.followUp ? `<span class="pk-fu${due ? ' due' : ''}">${due ? '📣 今天需催办' : '📅 ' + esc(n.followUp.slice(5)) + ' 催办'}</span>` : '';
    const fuBtn = !blocked ? `<button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" data-followup="${n.id}" data-wf="${ent.wfId}" title="已催办 · 自动顺延 3 天后再提醒">📣 已催办</button>` : '';
    return `<div class="pk-row${due ? ' pk-due' : ''}"><span class="pk-tag ${blocked ? 'blk' : 'wt'}">${tag}</span>
      <b>${esc(n.text.length > 22 ? n.text.slice(0, 22) + '…' : n.text)}</b>
      <span class="pk-note">${esc(n.waitNote || '（未注明原因）')}</span>${fuMeta}
      <span class="pk-acts">${fuBtn}<button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" data-parkedit="${n.id}" data-wf="${ent.wfId}" title="编辑原因 / 催办日期">✎</button><button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" data-unpark="${n.id}" data-wf="${ent.wfId}" title="恢复参与今日竞选">↩ 解除</button></span></div>`;
  }).join('');
  box.innerHTML = `<div class="today-parked"><div class="pk-h">⏸ 已暂停 ${list.length} 项${dueN ? ` · <b class="pk-due-n">${dueN} 项需催办</b>` : ''}（等待/阻塞 —— 退出竞选，但别忘了催）</div>${rows}</div>`;
  box.querySelectorAll('[data-unpark]').forEach(b => b.onclick = () => {
    commitNodeFields(b.dataset.wf, b.dataset.unpark, { status: '', waitNote: '', followUp: '' });
  });
  box.querySelectorAll('[data-parkedit]').forEach(b => b.onclick = () => {
    const n = nodeInWorkflow(b.dataset.wf, b.dataset.parkedit);
    if (n) openParkEditor(b.dataset.wf, b.dataset.parkedit, n.status || 'waiting');
  });
  box.querySelectorAll('[data-followup]').forEach(b => b.onclick = () => {
    const n = nodeInWorkflow(b.dataset.wf, b.dataset.followup);
    if (!n) return;
    if (commitNodeFields(b.dataset.wf, n.id, { followUpAt: Date.now(), followUp: dateKey(addDays(today0(), 3)) }, n)) {
      showToast('已催办 · 3 天后再提醒，收到回复就「↩ 解除」');
    }
  });
}

/* ============ 收件箱（GTD：先捕获，再澄清进目标树） ============ */
function inboxItems() { ensureScoreMeta(); return state.meta.inbox || []; }
function addInbox(text, opts) {
  text = String(text || '').trim(); if (!text) return null;
  ensureScoreMeta();
  const dl = parseDeadline(text);
  const it = {
    id: 'ib' + Date.now() + Math.floor(Math.random() * 1000),
    text, status: 'inbox', wfId: (opts && opts.wfId) || '', createdAt: Date.now(),
    deadline: dl.label || '', deadlineDate: dl.date ? dl.date.getTime() : null,
    remindAt: (opts && opts.remindAt) || null, est: (opts && opts.est) || parseEstimateMinutes(text),
    planTime: (opts && opts.planTime) || '',
    snoozeUntil: null,
  };
  state.meta.inbox.push(it);
  if (!saveMeta()) { state.meta.inbox.pop(); return null; }
  return it;
}
function inboxPending() { return inboxItems().filter(i => i.status === 'inbox' && !(i.snoozeUntil && i.snoozeUntil > Date.now())); }
/* 澄清四选一：变叶子 / 挂到目标 / 以后再说 / 丢掉 */
function clarifyInbox(id, action, wfId) {
  ensureScoreMeta();
  const it = (state.meta.inbox || []).find(x => x.id === id); if (!it) return;
  const rollbackItem = captureFields(it, ['status', 'clarifiedAt', 'wfId', 'snoozeUntil']);
  if (action !== 'task') {
    if (action === 'trash') it.status = 'trashed';
    else if (action === 'someday') it.status = 'someday';
    else if (action === 'restore') { it.status = 'inbox'; it.snoozeUntil = null; }
    else if (action === 'snooze') it.snoozeUntil = Date.now() + 86400000;
    else return;
    if (!saveMeta()) { rollbackItem(); return false; }
    afterChange();
    return true;
  }
  if (it.status !== 'inbox' && it.status !== 'someday') return false;
  // task：变成叶子，插到目标树根下（scale=day）
  const targetWf = wfId || it.wfId || state.activeWorkflowId;
  const w = workflowById(targetWf);
  if (!w || w.archived) { showToast('⚠️ 请选择一个可用项目再变成任务'); return false; }
  const active = () => state.activeWorkflowId === targetWf;
  const currentNodes = () => active() ? state.nodes : w.nodes;
  const assignNodes = nodes => { w.nodes = nodes; if (active()) state.nodes = nodes; };
  const previous = currentNodes();
  if (!previous?.[0]) { showToast('⚠️ 该项目还没有目标树，请先在「目标规划」解析一个目标'); return false; }
  const next = previous.slice();
  const node = appendActionLeaf(it.text, {
    deadline: it.deadline || '', deadlineDate: it.deadlineDate ? new Date(it.deadlineDate) : today0(),
    est: it.est || null, source: 'inbox', nodes: next,
  });
  if (!node) return false;
  try { ensureEstimate(node, true); } catch (e) { }
  const prefTime = (it.planTime || '').trim();
  const freeHm = prefTime || nextFreeTimeToday(targetWf, node.estimateMinutes || 30);
  if (freeHm) { node.time = freeHm; node.planDate = ''; stampNodeTimeDk(node); }
  assignNodes(next);
  it.status = 'clarified'; it.clarifiedAt = Date.now(); it.wfId = targetWf;
  if (!save()) { assignNodes(previous); rollbackItem(); return false; }
  afterChange();
  showUndoToast(`已加入今天：「${esc((it.text || '').slice(0, 14))}」${freeHm ? ` · 已自动排 ${freeHm}` : ''}`, () => {
    const nodes = currentNodes();
    if (workflowById(targetWf) !== w || !nodes.includes(node) || node.done ||
        nodes.some(n => n.parentId === node.id) || !state.meta.inbox.includes(it) || it.status !== 'clarified') {
      showToast('原条目或任务已变化，未撤回，现有编辑未覆盖。');
      return;
    }
    const undoItem = captureFields(it, ['status', 'clarifiedAt', 'wfId', 'snoozeUntil']);
    const dropped = new Set([node.id]);
    const undoRefs = captureNodeRefs(targetWf, dropped);
    const undoState = captureFields(state, ['topId', 'topWfId', 'topPin']);
    const undoWorkflow = captureFields(w, ['topId', 'topPin']);
    const undoPomo = state.pomo?.wfId === targetWf ? captureFields(state.pomo, ['nodeId']) : () => {};
    purgeNodeRefs(targetWf, dropped);
    if (w.topPin === node.id) w.topPin = null;
    if (active() && state.topPin === node.id) state.topPin = null;
    if (state.topWfId === targetWf && state.topId === node.id) { state.topId = null; state.topWfId = null; }
    if (state.pomo?.wfId === targetWf && state.pomo.nodeId === node.id) state.pomo.nodeId = null;
    assignNodes(nodes.filter(n => n !== node));
    rollbackItem();
    if (!save()) { assignNodes(nodes); undoItem(); undoRefs(); undoState(); undoWorkflow(); undoPomo(); return; }
    afterChange();
  });
  return true;
}
function captureQuickDefaults() {
  let time = '19:00';
  try {
    const hm = nextFreeTimeToday(state.activeWorkflowId, 30);
    if (hm) time = hm;
  } catch (e) { }
  return {
    wfId: state.activeWorkflowId || ((state.workflows || []).find(w => !w.archived) || {}).id || '',
    est: 30,
    time,
  };
}
function captureInboxFromText(v, extra) {
  extra = extra || {};
  v = String(v || '').trim(); if (!v) return null;
  // 自然语言里的时间词 → 提醒；其余 → 期限（解析在 addInbox 内做）
  let remindAt = null;
  const tm = v.match(/(今天|明天|后天)?\s*(上午|下午|晚上)?\s*(\d{1,2})[点时:：](\d{2})?/);
  if (tm) {
    const base = tm[1] === '明天' ? addDays(today0(), 1) : tm[1] === '后天' ? addDays(today0(), 2) : today0();
    let h = +tm[3];
    if ((tm[2] === '下午' || tm[2] === '晚上') && h < 12) h += 12;
    const d = new Date(base); d.setHours(h, +(tm[4] || 0), 0, 0);
    if (d.getTime() > Date.now()) remindAt = d.getTime();
  }
  const est = +extra.est > 0 ? +extra.est : 30;
  return addInbox(v, {
    remindAt,
    est,
    wfId: extra.wfId || '',
    planTime: extra.time || '',
  });
}
function captureFieldsHtml(prefix, opts) {
  opts = opts || {};
  prefix = prefix || 'ib';
  if (opts.minimal) {
    return '<p class="hint cap-hint-min">澄清成任务时再选项目；现在只进收件箱。</p>';
  }
  const defs = captureQuickDefaults();
  const wfOpts = (state.workflows || []).filter(w => !w.archived)
    .map(w => `<option value="${w.id}"${w.id === defs.wfId ? ' selected' : ''}>${esc(w.name || '项目')}</option>`).join('');
  return `<div class="cap-fields">
    <label class="cap-fl"><span>项目</span><select class="gf-input gf-select" id="${prefix}QuickWf">${wfOpts}</select></label>
    <label class="cap-fl"><span>意向开始</span><input type="time" class="gf-input" id="${prefix}QuickTime" value="${esc(defs.time)}"></label>
    <label class="cap-fl"><span>估时</span><input type="number" class="gf-input" id="${prefix}QuickEst" min="5" max="480" step="5" value="${defs.est}"></label>
  </div>`;
}
function readCaptureExtras(root, prefix) {
  prefix = prefix || 'ib';
  const rootEl = root && root.querySelector ? root : document;
  const wfEl = rootEl.querySelector(`#${prefix}QuickWf`);
  const tEl = rootEl.querySelector(`#${prefix}QuickTime`);
  const eEl = rootEl.querySelector(`#${prefix}QuickEst`);
  return {
    wfId: wfEl ? wfEl.value : '',
    time: tEl ? tEl.value : '',
    est: eEl ? (+eEl.value || 30) : 30,
  };
}
/* 常驻细捕获条：留在执行区，零摩擦「想到就丢」（澄清队列不在这里） */
function renderInboxCapture() {
  const box = document.getElementById('inboxCapture'); if (!box) return;
  const pend = inboxPending();
  const peachMin = isPeachTheme();
  const capPh = peachMin
    ? '想到就写一句——先进收件箱，澄清成任务时再选项目'
    : '想到什么就写：会自动带上右侧默认项目 / 时间 / 估时';
  box.innerHTML = `<div class="cap-bar">
    <span class="cap-ic">📥</span>
    <input class="gf-input cap-in" id="ibQuick" placeholder="${esc(capPh)}">
    <button type="button" class="gf-btn gf-btn--sm gf-btn--primary" id="ibAdd">捕获</button>
    ${pend.length ? `<button type="button" class="cap-pend" id="capPend" title="去「需要关注 · 收件箱」批量澄清">待澄清 ${pend.length} ›</button>` : '<span class="cap-zero">已清空</span>'}
  </div>${captureFieldsHtml('ib', peachMin ? { minimal: true } : {})}`;
  const inp = box.querySelector('#ibQuick');
  const doAdd = () => {
    const extra = peachMin ? Object.assign({}, captureQuickDefaults(), readCaptureExtras(box, 'ib')) : readCaptureExtras(box, 'ib');
    const item = captureInboxFromText(inp.value, extra);
    if (!item) { showToast('先写一句话'); if (inp) inp.focus(); return; }
    inp.value = '';
    revealInboxClarify();
    showToast('📥 已捕获 · 下方「需要关注 → 收件箱」可澄清成任务');
  };
  box.querySelector('#ibAdd').onclick = doAdd;
  if (inp) inp.onkeydown = e => { submitOnEnter(e, doAdd); };
  const pendBtn = box.querySelector('#capPend');
  if (pendBtn) pendBtn.onclick = () => revealInboxClarify();
}
let _inboxAll = false, _somedayOpen = false;
function renderInboxPanel() {
  const box = document.getElementById('inboxPanel'); if (!box) return;
  ensureScoreMeta();
  const pend = inboxPending();
  const somedayItems = inboxItems().filter(i => i.status === 'someday');
  if (!pend.length && !somedayItems.length) { box.replaceChildren(); return; }
  const wfOpts = activeWorkflows().map(w => `<option value="${esc(w.id)}"${w.id === state.activeWorkflowId ? ' selected' : ''}>${esc(w.name || '项目')}</option>`).join('');
  const ibRow = (it, mode) => {
    const dl = it.deadlineDate ? `<span class="ib-meta">⏱ ${esc(it.deadline || dateKey(new Date(it.deadlineDate)))}</span>` : '';
    const remind = it.remindAt ? `<span class="ib-meta">⏰ ${new Date(it.remindAt).getHours()}:${pad2(new Date(it.remindAt).getMinutes())}</span>` : '';
    const primary = mode === 'someday'
      ? `<button type="button" class="gf-btn gf-btn--sm gf-btn--primary" data-ibtask="${it.id}" title="把这条备选加入今天任务">→今天</button>`
      : `<button type="button" class="gf-btn gf-btn--sm gf-btn--primary" data-ibtask="${it.id}" title="澄清：变成叶子任务，进今日">→任务</button>`;
    const overflow = mode === 'someday'
      ? `<select class="gf-input gf-select ib-wf" data-ibwf="${it.id}" title="挂到哪个项目">${wfOpts}</select>
         <button type="button" class="gf-btn gf-btn--sm" data-ibrestore="${it.id}" title="收回收件箱，重新澄清">↩ 收回</button>
         <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" data-ibtrash="${it.id}" title="丢掉">× 丢弃</button>`
      : `<select class="gf-input gf-select ib-wf" data-ibwf="${it.id}" title="挂到哪个项目">${wfOpts}</select>
         <button type="button" class="gf-btn gf-btn--sm" data-ibsomeday="${it.id}" title="以后再说（不丢，收进 someday）">☁ 以后</button>
         <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" data-ibsnooze="${it.id}" title="明天再看">💤 明天</button>
         <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" data-ibtrash="${it.id}" title="丢掉">× 丢弃</button>`;
    return rowChrome({
      cls: 'ib-row',
      attrs: `data-ib="${it.id}"`,
      titleHtml: `<b>${esc(it.text)}</b>`,
      metaHtml: `${dl}${remind}`,
      extraHtml: `<div class="ib-acts">${primary}<button type="button" class="gf-btn gf-btn--sm gf-btn--ghost ib-morebtn" data-ibmore="${it.id}" title="更多：选项目 / 以后再说 / 明天 / 丢弃" aria-expanded="false">⋯</button></div>`,
      moreHtml: overflow,
      moreCls: 'ib-overflow',
      moreAttrs: `data-ibov="${it.id}" style="display:none"`
    });
  };
  const shown = _inboxAll ? pend : pend.slice(0, 6);
  const rows = shown.map(it => ibRow(it)).join('');
  const moreBtn = pend.length > 6
    ? `<button type="button" class="gf-btn gf-btn--sm gf-btn--ghost ib-more" id="ibMore">${_inboxAll ? '▴ 收起' : `▾ 展开全部 ${pend.length} 条`}</button>` : '';
  const somedayHtml = (_somedayOpen && somedayItems.length)
    ? `<div class="ib-someday"><div class="ib-someday-h">☁ 以后再说（${somedayItems.length}）——随时可收回或澄清</div>${somedayItems.map(it => ibRow(it, 'someday')).join('')}</div>` : '';
  box.innerHTML = `<div class="inbox-bar">
      <div class="ib-head"><span class="ib-tt">📥 收件箱 · 待澄清</span><span class="ib-cnt">${pend.length ? `${pend.length} 条` : '已清空'}${somedayItems.length ? ` · <button type="button" class="ib-someday-toggle" id="ibSomedayToggle" title="查看以后再说的条目">☁以后 ${somedayItems.length} ${_somedayOpen ? '▴' : '▾'}</button>` : ''}</span></div>
      ${rows ? `<div class="ib-list">${rows}</div>` : ''}
      ${moreBtn}
      ${somedayHtml}
    </div>`;
  box.querySelectorAll('[data-ibmore]').forEach(b => b.onclick = () => {
    const ov = box.querySelector(`[data-ibov="${b.dataset.ibmore}"]`);
    if (!ov) return;
    const show = ov.style.display === 'none';
    ov.style.display = show ? 'flex' : 'none';
    b.setAttribute('aria-expanded', show ? 'true' : 'false');
  });
  box.querySelectorAll('[data-ibtask]').forEach(b => b.onclick = () => {
    const sel = box.querySelector(`[data-ibwf="${b.dataset.ibtask}"]`);
    clarifyInbox(b.dataset.ibtask, 'task', sel ? sel.value : state.activeWorkflowId);
  });
  box.querySelectorAll('[data-ibsomeday]').forEach(b => b.onclick = () => clarifyInbox(b.dataset.ibsomeday, 'someday'));
  box.querySelectorAll('[data-ibsnooze]').forEach(b => b.onclick = () => clarifyInbox(b.dataset.ibsnooze, 'snooze'));
  box.querySelectorAll('[data-ibtrash]').forEach(b => b.onclick = () => clarifyInbox(b.dataset.ibtrash, 'trash'));
  box.querySelectorAll('[data-ibrestore]').forEach(b => b.onclick = () => clarifyInbox(b.dataset.ibrestore, 'restore'));
  const more = box.querySelector('#ibMore');
  if (more) more.onclick = () => { _inboxAll = !_inboxAll; renderInboxPanel(); };
  const sdToggle = box.querySelector('#ibSomedayToggle');
  if (sdToggle) sdToggle.onclick = () => { _somedayOpen = !_somedayOpen; renderInboxPanel(); };
}

function renderTodayAlarmBar() {
  const bar = document.getElementById('todayAlarmBar');
  if (!bar) return;
  ensureScoreMeta();
  const r = state.meta.ritual;
  if (r.on === undefined) r.on = true;
  const supported = typeof Notification !== 'undefined';
  const perm = supported ? Notification.permission : 'unsupported';
  // v7.7: 拆成两个互不矛盾的控件 ——
  //   ①「到点提醒」总开关：应用内横幅 + 晨/晚仪式弹窗，任何浏览器都能开关（真正可点、可关）
  //   ②「桌面通知」权限：浏览器安全模型下页面无法自行撤销授权，所以只在能行动时给按钮，
  //      不支持 / 已拒绝时显示说明而不是一个点了没反应的「开启提醒」。
  let permTag, permAct = '';
  if (!supported) permTag = '桌面通知：此浏览器不支持（用页面内横幅提醒即可）';
  else if (perm === 'granted') permTag = '桌面通知：已授权';
  else if (perm === 'denied') permTag = '桌面通知：已被拒绝';
  else permTag = '桌面通知：未授权';
  if (supported && perm === 'default') permAct = `<button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="btnEnableAlarm" title="向浏览器申请通知权限">🔔 授权</button>`;
  else if (supported && perm === 'granted') permAct = `<button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="btnEnableAlarm" title="浏览器不允许网页自行撤销，点击看关闭步骤">怎么关？</button>`;
  else if (supported && perm === 'denied') permAct = `<button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="btnEnableAlarm" title="去浏览器站点设置里恢复">⚙ 恢复步骤</button>`;

  // v8.35：晨/晚/周/历史入口只留侧栏；闹钟条菜单只留通知权限 + 改到点时间（不再与侧栏仪式重复）
  bar.innerHTML = `<label class="alarm-set" title="早上到点弹窗：制订 / 调整今日活动">🌅<input type="time" id="ritualMorning" value="${esc(r.morning || '')}"></label>
    <label class="alarm-set" title="晚上到点弹窗：自动评分与今日总结">🌙<input type="time" id="ritualEvening" value="${esc(r.evening || '')}"></label>
    <label class="alarm-toggle" title="关闭后不再弹晨/晚引导页与页面横幅提醒（不影响任务本身）">
      <input type="checkbox" id="ritualOn" ${r.on !== false ? 'checked' : ''}>
      <span>${r.on !== false ? '🔔' : '🔕'}</span>
    </label>
    <div class="alarm-menu-wrap">
      <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="btnRitualMenu" title="桌面通知与到点时间" aria-expanded="false">🔔 通知 ▾</button>
      <div class="alarm-menu" id="ritualMenu" style="display:none">
        <button type="button" class="am-item" id="btnRitualTimes">⚙ 改到点时间<span class="am-sub">晨 / 晚（设置）</span></button>
        <div class="am-foot">${permTag} ${permAct}</div>
      </div>
    </div>`;
  const on = document.getElementById('ritualOn');
  if (on) on.onchange = () => {
    state.meta.ritual.on = on.checked; saveMeta();
    renderTodayAlarmBar();
    showToast(on.checked ? '🔔 到点提醒已开启' : '🔕 到点提醒已关闭', 2000);
  };
  // 仪式菜单开合（点击外部关闭）
  const menuBtn = document.getElementById('btnRitualMenu');
  const menu = document.getElementById('ritualMenu');
  if (menuBtn && menu) {
    menuBtn.onclick = e => {
      e.stopPropagation();
      const show = menu.style.display === 'none';
      menu.style.display = show ? 'block' : 'none';
      menuBtn.setAttribute('aria-expanded', show ? 'true' : 'false');
      if (show) setTimeout(() => document.addEventListener('click', () => { menu.style.display = 'none'; }, { once: true }), 0);
    };
  }
  const btn = document.getElementById('btnEnableAlarm');
  if (btn) btn.onclick = () => {
    if (perm === 'default') {
      requestAlarmPermission().then(ok => {
        if (ok) showTodayAlarm('已获得桌面通知授权，到点会弹系统通知', 'success');
        renderTodayAlarmBar();
      });
    } else if (perm === 'granted') {
      showToast('系统通知已开启。可在网站设置中撤销权限，或关闭「到点提醒」暂停系统和页内通知。', 8500);
    } else {
      requestAlarmPermission();
    }
  };
  const mi = document.getElementById('ritualMorning');
  if (mi) mi.onchange = () => { state.meta.ritual.morning = mi.value || ''; saveMeta(); };
  const ev = document.getElementById('ritualEvening');
  if (ev) ev.onchange = () => { state.meta.ritual.evening = ev.value || ''; saveMeta(); };
  // v8.19/v8.35: 到点时间改走设置（移动端闹钟条本就隐藏，桌面菜单亦只留此捷径）
  const bt = document.getElementById('btnRitualTimes');
  if (bt) bt.onclick = () => {
    openSettingsModal();
    setTimeout(() => {
      const sec = document.getElementById('setRitualSection');
      if (sec) try { sec.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { }
    }, 80);
  };
}

/* v8.29：今日脉搏条——对标 Things 进度 / Todoist 完成感 / Sunsama 下一项；
   简洁模式下折叠区被藏时仍常驻，避免「今日空空」的错觉 */
function renderTodayPulse() {
  const box = document.getElementById('todayPulse'); if (!box) return;
  if (isPeachTheme()) { box.replaceChildren(); return; }
  // v8.45：与执行清单同一口径 todayProgressCounts（完成 + 未溢出待办）
  const pc = todayProgressCounts();
  const doneN = pc.doneN, leftN = pc.openN, totalN = pc.totalN, left = pc.open;
  const pct = totalN ? Math.min(100, Math.round(doneN / totalN * 100)) : 0;
  let nextTxt = '暂无下一项';
  let nextTitle = '';
  try {
    const pins = todayListPinsFor();
    const ordered = sortTodayExecEntries(left, { pins });
    const next = ordered[0] || left[0];
    if (next && next.node) {
      const hm = next.node.time ? String(next.node.time).slice(0, 5) : '';
      const label = (next.node.text || '').slice(0, 18) + ((next.node.text || '').length > 18 ? '…' : '');
      nextTxt = (hm ? hm + ' · ' : '') + (label || '未命名');
      nextTitle = next.node.text || '';
    }
  } catch (e) { }
  let streak = 0;
  try { streak = (completionStreaks() || {}).cur || 0; } catch (e) { }
  let capTxt = '—';
  let capOver = false;
  try {
    const d = dayPlanFeasibilityAll();
    capOver = !!d.over;
    capTxt = d.over ? `超 ${d.est - d.cap}′` : `余 ${Math.max(0, d.cap - d.est)}′`;
  } catch (e) { }
  let grade = '—';
  try { grade = (todayScore() || {}).grade || '—'; } catch (e) { }
  // v8.41：底栏脉搏改瘦条——进度+下一项主信息；连续/容量/表现收进 title，少占纵向空间
  const metaTitle = [
    streak ? `连续 ${streak} 天` : '',
    capTxt && capTxt !== '—' ? `容量 ${capTxt}` : '',
    grade && grade !== '—' ? `表现 ${grade}` : '',
  ].filter(Boolean).join(' · ');
  box.innerHTML =
    `<div class="pulse-cell pulse-progress" title="今日已完成 / 清单待办（不含溢出，与执行清单一致）${metaTitle ? ' · ' + metaTitle : ''}">` +
    `<span class="pulse-k">进度 ${doneN}/${totalN || '—'}${capOver ? ' · ' + esc(capTxt) : ''}</span>` +
    `<span class="pulse-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>` +
    `</div>` +
    `<div class="pulse-cell pulse-next" title="${esc(nextTitle || metaTitle || '下一项待办')}">` +
    `<span class="pulse-k">下一项</span>` +
    `<span class="pulse-v">${esc(nextTxt)}</span>` +
    `</div>`;
}

// v7.7 需要关注汇总信号外露：执行区头部只放两个可点数字，细节仍在「需要关注」里
function renderTodayAttnPill() {
  const box = document.getElementById('todayAttnPill'); if (!box) return;
  const due = parkedEntries().filter(e => followUpDue(e.node));
  const stale = stagnationAlerts(STALE_DAYS);
  if (!due.length && !stale.length) { box.replaceChildren(); return; }
  // v8.15: chip title 写明口径（与「需要关注」角标的全部事项区分），且超 3 条时补「等」
  box.innerHTML =
    (due.length ? `<button type="button" class="attn-chip due" data-attn="due" title="到期的跟进：暂停事项里设了跟进时间且到点了（全部暂停项在「需要关注」里）｜${esc(due.slice(0, 3).map(e => e.node.text).join(' / '))}${due.length > 3 ? ' 等' : ''}">📣 ${due.length} 需催办</button>` : '') +
    (stale.length ? `<button type="button" class="attn-chip stale" data-attn="stale" title="停滞：重要但 ${STALE_DAYS} 天没碰过的叶子｜${esc(stale.slice(0, 3).map(a => a.node.text).join(' / '))}${stale.length > 3 ? ' 等' : ''}">⚠️ ${stale.length} 停滞</button>` : '');
  box.querySelectorAll('[data-attn]').forEach(b => b.onclick = () => {
    const att = document.getElementById('zoneAttention');
    if (att) att.open = true;
    const target = document.getElementById(b.dataset.attn === 'due' ? 'todayParked' : 'todayStale');
    const inner = target && target.querySelector('details');
    if (inner) inner.open = true;
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}

// v7.6: 显示临时提醒消息（页头顶栏 + toast + 浏览器通知）
/* v7.7: 「到点提醒」总开关的唯一判定入口（state.meta.ritual.on，默认开）。
   以前 alarm bar 显示「不支持通知」却还挂着一个「开启提醒」按钮，且 granted 后没有关闭途径；
   现在开关只管应用内/定时提醒，浏览器授权状态单独一行说明，两者不再互相打脸。 */
function remindersOn() {
  try { ensureScoreMeta(); return state.meta.ritual.on !== false; } catch (e) { return true; }
}
function showTodayAlarm(message, type = 'info', options) {
  // 1. 显示 toast 通知（带 ✕ 关闭；到点提醒默认 12s，success 稍长）
  const dur = type === 'success' ? 10000 : type === 'error' ? 15000 : 12000;
  showToast(message, dur);

  // 2. 尝试浏览器桌面通知（已授权 且「到点提醒」总开关开着才发）
  if (options?.system !== false && remindersOn() && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      new Notification('GoalFlow 目标流', {
        body: message,
        icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><text y="20" font-size="20">🎯</text></svg>',
        tag: 'goalflow-alarm',
      });
    } catch (e) {
      console.warn('Notification failed:', e);
    }
  }

  // 3. 在页头显示临时横幅（5秒后自动消失）
  const topbar = document.querySelector('header.topbar');
  if (topbar) {
    const banner = document.createElement('div');
    banner.className = `topbar-banner ${type}`;
    banner.innerHTML = `<span>${esc(message)}</span><button type="button" class="banner-close">✕</button>`;
    topbar.parentNode.insertBefore(banner, topbar.nextSibling);
    banner.querySelector('.banner-close').onclick = () => banner.remove();
    setTimeout(() => { if (banner.parentNode) banner.remove(); }, 5000);
  }
}
/* —— 今日执行清单模板（peachDesk / peachMobile / legacyToday）—— */
function todayExecShellHtml(mode, opts) {
  const { chainBtn, addWf, execCount } = opts || {};
  if (mode.peachDesk) {
    return `<div class="peach-section peach-section--exec"><h3 class="peach-sec-h"><span>执行清单</span><span class="peach-sec-sub">点 ⋯ 番茄 / 改时 / 更多</span></h3>` +
      `<div class="peach-sec-tools">${chainBtn}<button type="button" class="help-icon" id="todayExecHelp" title="排序说明">❓</button><span style="flex:1"></span><button type="button" class="today-add" data-add="task" data-add-wf="${addWf}">＋ 任务</button></div>` +
      `<div class="peach-sec-list">`;
  }
  if (mode.peachMobile) {
    return `<div class="peach-exec-tools"><button type="button" class="help-icon" id="todayExecHelp" aria-label="排序说明">❓</button>${chainBtn}` +
      `<button type="button" class="today-add" data-add="task" data-add-wf="${addWf}">＋ 任务</button>` +
      `<button type="button" class="today-add" data-add="habit" data-add-wf="${addWf}">＋ 习惯</button></div>`;
  }
  // LEGACY: 非 peach 今日壳（linear 等主题预览）；主产品路径勿扩展
  return `<div class="today-block-h">📋 今日执行 · 按时间 <span class="cnt">${execCount}</span><button type="button" class="help-icon" id="todayExecHelp" title="排序规则 · 点击展开/收起说明">❓</button>${chainBtn}<span style="flex:1"></span><button type="button" class="today-add" data-add="task" data-add-wf="${addWf}" title="新增今日任务">＋ 任务</button><button type="button" class="today-add" data-add="habit" data-add-wf="${addWf}" title="新增每日习惯">＋ 习惯</button></div>`;
}
function todayShiftedPlanHintHtml() {
  const tmrw = [];
  const dk1 = dateKey(new Date(today0().getTime() + 86400000));
  const dk3 = dateKey(new Date(today0().getTime() + 3 * 86400000));
  activeWorkflows().forEach(wf => {
    if (!wfStarted(wf)) return;
    (wf.nodes || []).forEach(n => {
      if (!n || n.done || !n.parentId) return;
      if ((wf.nodes || []).some(x => x.parentId === n.id)) return;  // 只要叶子
      const pd = String(n.planDate || '');
      if (pd.length >= 10 && pd.slice(0, 10) >= dk1 && pd.slice(0, 10) <= dk3) {
        tmrw.push({ n, wfName: wf.name || '', dk: pd.slice(0, 10), hm: pd.length >= 16 ? pd.slice(11, 16) : '' });
      }
    });
  });
  if (!tmrw.length) return '';
  tmrw.sort((a, b) => a.dk.localeCompare(b.dk) || a.hm.localeCompare(b.hm));
  const lbl = dk => dk === dk1 ? '明天' : (dk === dateKey(new Date(today0().getTime() + 2 * 86400000)) ? '后天' : dk.slice(5));
  const tops = tmrw.slice(0, 3).map(t => `${esc(t.n.text.slice(0, 12))}（${lbl(t.dk)}${t.hm ? ' ' + t.hm : ''}）`).join('、');
  return `<div class="today-shifted-hint" title="这些叶子排到了今后几天，到当天会自动转入今日清单">🗓 ${tmrw.length} 项排在今后几天：${tops}${tmrw.length > 3 ? ` 等 ${tmrw.length} 项` : ''}</div>`;
}
/** LEGACY: 非 peach MIT pin（番茄档 + 得分折叠）；peach 走英雄卡 / 时间流 */
function todayLegacyMitPinHtml(mitEntry, rowChainOpts) {
  if (!mitEntry) return '';
  const mitN = mitEntry.node;
  const mitFs = focusScoreParts(mitN);
  const mitParts = mitFs.parts.filter(p => p.pts !== 0 && !p.note).slice(0, 4);
  const mitPartsHtml = mitParts.map(p => `<span class="fs-item${p.pts < 0 ? ' neg' : ''}">${esc(p.label)} <b>${p.pts > 0 ? '+' + p.pts : p.pts}</b></span>`).join('<span class="fs-sep">·</span>');
  const mitProg = subtreeProgress(mitN);
  const mitProgPill = mitProg ? `<span class="pill">📈 子树 ${mitProg.pct}%（${mitProg.done}/${mitProg.total}）</span>` : '';
  const mitSprint = mitProg && mitProg.pct >= 80 && mitProg.pct < 100
    ? `<span class="pill pill-sprint" title="目标梯度效应：越接近完成动力越强">🔥 冲刺 · 还剩 ${mitProg.total - mitProg.done} 个叶子</span>` : '';
  const mitPace = paceStatus(mitN);
  const mitPacePill = mitPace ? `<span class="pill pace" title="相对期限应有进度">节奏 ${mitPace.ahead >= 0 ? '领先' : '落后'} ${Math.abs(mitPace.ahead)}</span>` : '';
  const mitMp = metricProgress(mitN);
  const mitMpPill = mitMp && mitMp.kind !== 'leaf' ? `<span class="pill">📊 ${mitMp.done}/${mitMp.tgt}</span>` : '';
  const pomoDef = +((state.meta && state.meta.prefs && state.meta.prefs.pomoMinutes) || 25);
  const skipN = (todaySkipsFor() || []).length;
  return `<div class="today-mit-pin"><div class="mit-pin-head"><span class="mit-pin-lbl">MIT · 当下最重要</span>` +
    `<select class="gf-input gf-select mit-pomo-len" id="pomoLen" title="专注时长：25′ 标准 / 50′ 长专注 / 90′ 深潜（BRAC 完整周期，评分加权）——配合行内「🍅 专注」启动"><option value="25"${pomoDef === 25 ? ' selected' : ''}>25′ 标准</option><option value="50"${pomoDef === 50 ? ' selected' : ''}>50′ 长专注</option><option value="90"${pomoDef === 90 ? ' selected' : ''}>90′ 深潜</option></select>` +
    `<button type="button" class="mit-skip" id="btnSkipMit" title="${esc(MIT_SKIP_BTN_TITLE)}${skipN ? ' · 已跳过 ' + skipN + ' 条' : ''}">换一批</button>` +
    ((workflowById(mitEntry.wfId) || {}).topPin === mitN.id ? `<button type="button" class="mit-unpin" id="btnUnpinTop" title="你在日历/洞察里手动固定了这件，算法暂不接管">已固定 · 取消</button>` : '') +
    `</div>${chainBreadcrumbHtml(mitEntry.wfId, mitN.id)}` +
    `${todayRowHtml(mitEntry, Object.assign({ micro: true, pomo: true }, rowChainOpts(mitEntry)))}` +
    `<details class="mit-score-fold"><summary title="优先级分：算法排序用，决定「先做谁」——不是完成评价（那个在今日状态里看表现分）">优先级 ${mitFs.total} · 为什么排最前</summary><div class="hero-more">${mitProgPill}${mitMpPill}${mitPacePill}${mitSprint}</div><div class="hero-score" title="为什么选这个：${mitParts.map(p => p.label).join('、')}">${mitPartsHtml}</div></details>` +
    `</div>`;
}
function todayExecOrderedRowsHtml(opts) {
  const { ordered, pins, overflowed, nextTopId, isMitEntry, rowChainOpts, rowSkin, peachDesk, habitPoolLen } = opts || {};
  if (!ordered.length) {
    return habitPoolLen ? '' : `<div class="empty-state">📋 暂无其他任务<br><span class="es-sub">专注 MIT 即可，或点右上「＋ 任务」追加</span></div>`;
  }
  let pinSplit = false, odSplit = false, ovfSplit = false;
  const pinSet = new Set(pins);
  return ordered.map(ent => {
    const k = todayListPinKey(ent.wfId, ent.node.id);
    let div = '';
    if (!pinSplit && pinSet.has(k)) {
      pinSplit = true;
      const nPin = ordered.filter(e => pinSet.has(todayListPinKey(e.wfId, e.node.id))).length;
      div += `<div class="today-sec-div">置顶 <span class="cnt">${nPin}</span></div>`;
    }
    if (!odSplit && !ent.node._overflow && !pinSet.has(k) && !ent.node.time && (ent.node.overdue || (ent.node.daysLeft != null && ent.node.daysLeft < 0))) {
      odSplit = true;
      div += `<div class="today-sec-div">补做 · 逾期未完成（已清昨日排程时间）</div>`;
    }
    if (!ovfSplit && ent.node._overflow) {
      ovfSplit = true;
      div += `<div class="today-sec-div">溢出 · 超出今日可投入，建议顺延或删减 <span class="cnt">${overflowed.length}</span></div>`;
    }
    const opts = Object.assign({}, rowChainOpts(ent), rowSkin);
    if (ent.node.id === nextTopId) opts.nextTop = true;
    if (pinSet.has(k)) opts.listPinned = true;
    if (isMitEntry(ent)) {
      opts.mitRow = true;
      if (peachDesk) { opts.micro = true; opts.pomo = true; }
    }
    return div + todayRowHtml(ent, opts);
  }).join('');
}
function todayHabitsBlockHtml(mode, opts) {
  const { habitPool, rowChainOpts, rowSkin, addWf } = opts || {};
  if (!habitPool || !habitPool.length) return mode.peachDesk ? '</div></div>' : '';
  const groups = Object.groupBy(habitPool, ent => (ent.node.anchor || '').trim());
  const sortHabitGroup = arr => arr.toSorted((a, b) => {
    const aw = (a.node.anchor || '').trim() && !habitAnchorFiredToday(a.wfId, a.node.id) ? 1 : 0;
    const bw = (b.node.anchor || '').trim() && !habitAnchorFiredToday(b.wfId, b.node.id) ? 1 : 0;
    return aw - bw;
  });
  const aKeys = Object.keys(groups).filter(k => k).sort((a, b) => {
    const aReady = groups[a].some(e => habitAnchorFiredToday(e.wfId, e.node.id));
    const bReady = groups[b].some(e => habitAnchorFiredToday(e.wfId, e.node.id));
    if (aReady !== bReady) return aReady ? -1 : 1;
    return a.localeCompare(b);
  });
  const una = groups[''] || [];
  if (mode.peachDesk) {
    let sh = `</div></div><div class="peach-section peach-section--habits"><h3 class="peach-sec-h"><span>习惯</span><span class="peach-sec-sub">日课 · 线索生效</span></h3>` +
      `<div class="peach-sec-tools"><button type="button" class="today-add" data-add="habit" data-add-wf="${addWf}">＋ 习惯</button></div><div class="peach-sec-list">`;
    sh += aKeys.map(k => {
      const readyN = groups[k].filter(e => habitAnchorFiredToday(e.wfId, e.node.id)).length;
      return `<div class="habit-anchor-h">⚓ ${esc(k)}之后${readyN ? ' · 已触发' : ' · 等待中'}</div>` +
        sortHabitGroup(groups[k]).map(ent => todayRowHtml(ent, Object.assign({}, rowChainOpts(ent), rowSkin))).join('');
    }).join('');
    if (una.length) sh += (aKeys.length ? '<div class="habit-anchor-h dim">未设触发线索 · 点行尾 ⚓ 补上</div>' : '') + una.map(ent => todayRowHtml(ent, Object.assign({}, rowChainOpts(ent), rowSkin))).join('');
    return sh + '</div></div>';
  }
  // peachMobile + LEGACY 共用分区标题式习惯块
  let sh = `<div class="today-sec-div">习惯打卡 <span class="cnt">${habitPool.length}</span></div>`;
  sh += aKeys.map(k => `<div class="habit-anchor-h">⚓ ${esc(k)}之后</div>` + sortHabitGroup(groups[k]).map(ent => todayRowHtml(ent, rowChainOpts(ent))).join('')).join('');
  if (una.length) sh += (aKeys.length ? '<div class="habit-anchor-h dim">未设触发线索 · 点行尾 ⚓ 补上，习惯更容易活下来</div>' : '') + una.map(ent => todayRowHtml(ent, rowChainOpts(ent))).join('');
  return sh;
}
function wrapPeachExecAllHtml(inner, opts) {
  const { execCount, addWf, expanded } = opts || {};
  const scope = addWf ? workflowById(todayWfFilterId())?.name : '';
  return `<details class="peach-exec-all" id="peachExecAll"${expanded ? ' open' : ''}><summary class="peach-exec-sum">查看全部任务 <span class="cnt">${execCount}</span></summary>` +
    `<div class="peach-exec-body">${scope ? `<p class="hint">执行清单只看：${esc(scope)}</p>` : ''}${inner}</div></details>`;
}
function buildTodaySlotsMarkup(ctx) {
  const {
    mode, slots, mit, mitEntry, pool, mitId, ordered, pins, overflowed, nextTopId,
    habitPool, execCount, addWf, chainBtn, rowChainOpts, isMitEntry,
  } = ctx || {};
  const rowSkin = mode.peachDesk ? { peachSkin: true } : {};
  let sh = todayExecShellHtml(mode, { chainBtn, addWf, execCount });
  try { sh += renderTodayTimelineHtml(pool, mitId, mitEntry && mitEntry.wfId) || ''; } catch (e) { }
  sh += todayShiftedPlanHintHtml();
  if (mitEntry && mode.peachDesk && mit) {
    mit.innerHTML = renderPeachMitHeroHtml(mitEntry);
    bindPeachMitHero(mit);
  }
  if (!execCount) {
    sh += `<div class="empty-state">📋 暂无任务<br><span class="es-sub">从「目标规划」生成，或点右上「＋ 任务」</span><br><button type="button" class="gf-btn gf-btn--sm" style="margin-top:8px" data-add="task" data-add-wf="${addWf}">＋ 新增任务</button></div>`;
    if (mode.peachDesk) sh += '</div></div>';
  } else {
    if (mitEntry && mode.legacyToday) sh += todayLegacyMitPinHtml(mitEntry, rowChainOpts);
    sh += todayExecOrderedRowsHtml({
      ordered, pins, overflowed, nextTopId, isMitEntry, rowChainOpts, rowSkin,
      peachDesk: mode.peachDesk, habitPoolLen: habitPool.length,
    });
    sh += todayHabitsBlockHtml(mode, { habitPool, rowChainOpts, rowSkin, addWf });
  }
  if (mode.peachMobile) {
    const expanded = slots.querySelector('#peachExecAll')?.open;
    sh = wrapPeachExecAllHtml(sh, { execCount, addWf, expanded });
  }
  return { html: sh, peachSlots: !!mode.peachDesk };
}
function renderTodayPanel() {
  const mit = document.getElementById('todayMit');
  const slots = document.getElementById('todaySlots');
  const micro = document.getElementById('todayMicro');
  const list = document.getElementById('todayChecklist');
  const cap = document.getElementById('todayCapacity');
  const hint = document.getElementById('todayHint');
  const flowIndicator = document.getElementById('flowIndicator');
  // v6.7 流程指示器：首次显示，点击可隐藏
  if (flowIndicator) {
    const flowSeen = localStorage.getItem('goalflow.flowSeen');
    if (flowSeen === '1') {
      flowIndicator.style.display = 'none';
    } else {
      flowIndicator.style.display = 'flex';
      const closeBtn = document.getElementById('flowIndicatorClose');
      if (closeBtn) {
        closeBtn.onclick = (e) => {
          e.stopPropagation();
          flowIndicator.style.display = 'none';
          try { localStorage.setItem('goalflow.flowSeen', '1'); } catch (e) { }
        };
      }
    }
  }
  if (!mit || !list) return;
  ensureWorkflows();
  flushActiveWorkflow();
  // v8.23: 渲染前换日自愈 + 清陈旧 time（否则昨日排程仍按「今日时间」混排）
  try { rolloverTodayState(); } catch (e) { }
  if (_todaySubview === 'hub') {
    renderTodayHubPanel();
    return;
  }
  const wfCount = activeWorkflows().filter(w => (w.nodes || []).length).length;
  if (!wfCount) {
    renderTodayCtxBar([]);
    const wfEmpty = emptyStateHtml({
      icon: '🎯', title: '还没有目标流', hint: '去「目标规划」输入并解析你的计划',
      btnLabel: '去规划', btnOnclick: "switchView('plan')"
    });
    if (slots) slots.innerHTML = wfEmpty; else mit.innerHTML = wfEmpty;
    if (mit && slots) mit.replaceChildren();
    if (micro) micro.replaceChildren();
    list.replaceChildren(); if (cap) cap.replaceChildren();
    renderTodayScore();
    renderTodayRocks();
    renderTodayStale();
    renderEnergyWidget();
    renderTimeAudit();
    renderInboxCapture();
    renderInboxPanel();
    renderParkedStrip();
    renderTodayAlarmBar();
    renderTodayAttnPill();
    renderTodayPulse();
    renderBackupTip();
    renderBurnoutTip();
    renderOnboard();
    renderTodayJourneyBar();
    try { renderPeachTodayPulse(); renderPeachTodaySub(); renderTodayAside([]); } catch (e) { }
    return;
  }
  // 时间流与今日汇总共享全项目池；查看不触发排程或写盘。
  const poolFull = todaySchedulePoolAll();
  syncTop(poolFull);
  const pool = poolFull.filter(ent => !todayWfFilterBlocks(ent.wfId));
  const { mitEntry } = resolveTodayStreamMit(poolFull);
  // v8.2/v8.18: 有计划时间 → 开始前 5 分钟提醒；MIT 可能不在 pool（跨项目 Top1），必须单独并入
  const remindNodes = poolFull.map(x => x.node);
  if (mitEntry && mitEntry.node && !remindNodes.includes(mitEntry.node)) remindNodes.push(mitEntry.node);
  ensureRemindDefaults(remindNodes);
  const d = dayPlanFeasibilityAll(poolFull);
  if (cap) {
    const pct = pctOf(d.est, d.cap);
    const wk = weekPlanFeasibility();
    const wpct = pctOf(wk.est, wk.cap);
    const ppg = pctOf(wk.projEst, wk.projCap);
    // v8.0 UX 精简：默认只留「今日可做完性」一条；本周/本项目预算收进折叠
    cap.innerHTML = `<div class="day-capacity${d.over ? ' over' : ''}" title="全部项目今日候选任务预估合计 vs 你在⚙设置里的每日可投入。清单主区已按该预算收敛，超出项标「🌊 溢出」，建议删减或顺延">
      <span>今日可做完性</span><span class="dc-bar"><i style="width:${pct}%"></i></span>
      <span class="dc-num">预估 ${d.est}′ / ${fmtHours(d.cap)}h</span><span class="dc-tag">${d.over ? `超出 ${d.est - d.cap}′` : '可承载'}</span>
    </div>
    <details class="dc-fold"><summary title="本周承诺时长 vs 可投入容量：全局行统计全部项目合计（需在⚙设置全局小时），本项目行只看当前项目">周预算 ${wk.global ? (wk.over ? '<span class="dc-tag over">⚠ 超支</span>' : '<span class="dc-tag">✓</span>') : (wk.projOver ? '<span class="dc-tag over">⚠ 本项目超支</span>' : '')}</summary>
      ${wk.global ? `<div class="day-capacity${wk.over ? ' over' : ''}" title="全部项目本周承诺合计 vs 全局每周容量（⚙设置里的工作日/周末小时）">
        <span>本周总预算</span><span class="dc-bar"><i style="width:${wpct}%"></i></span>
        <span class="dc-num">已承诺 ${fmtHours(wk.est)}h / ${fmtHours(wk.cap)}h${wk.free >= 0 ? ' · 余 ' + fmtHours(wk.free) + 'h' : ' · 超 ' + fmtHours(-wk.free) + 'h'}</span>
      </div>` : `<div class="hint dc-no-global">🌐 全局周预算未设置（全部项目合计 ${fmtHours(wk.est)}h）——⚙ 设置里配置「工作日/周末空闲时段」后，这里显示全局预算与超支判定</div>`}
      <div class="day-capacity${wk.projOver ? ' over' : ''}" title="仅当前项目本周承诺 vs 当前项目净可投入（全局 − 其他项目占用）">
        <span>本项目预算</span><span class="dc-bar"><i style="width:${ppg}%"></i></span>
        <span class="dc-num">${fmtHours(wk.projEst)}h / ${fmtHours(wk.projCap)}h${wk.projFree >= 0 ? ' · 余 ' + fmtHours(wk.projFree) + 'h' : ' · 超 ' + fmtHours(-wk.projFree) + 'h'}</span>
      </div>
    </details>`;
  }
  renderTodayScore();
  renderTodayRocks();
  renderTodayStale();
  renderEnergyWidget();
  renderTimeAudit();
  renderInboxCapture();
  renderInboxPanel();
  renderBackupTip();
  renderBurnoutTip();
  renderOnboard();
  renderTodayJourneyBar();
  // 教学条只保留 flowIndicator 一条；有目标后隐藏静态 hint，避免双重 onboarding
  if (hint) hint.style.display = 'none';
  renderTodayAlarmBar();
  renderTodayAttnPill();
  renderTodayPulse();
  try { renderPeachTodayPulse(); renderPeachTodaySub(); } catch (e) { }
  // v7.7 执行区三块合一：MIT 置顶钉住 + 按时间任务 + 习惯子区段，共用一张执行清单
  if (mit) {
    mit.replaceChildren();
    mit.classList.toggle('peach-mit-off', layoutMode().peachMobile);
  }
  if (micro) micro.replaceChildren();
  const isHabitEnt = ent => !!(ent.node.recur || ent.node.role === 'habit');
  const mitId = mitEntry ? mitEntry.node.id : null;
  const matchCtx = ent => !_ctxFilter || (ent.node.tags || []).includes(_ctxFilter);
  const isMitEntry = ent => !!(mitEntry && ent.wfId === mitEntry.wfId && ent.node.id === mitId);
  renderTodayCtxBar(pool);
  const taskPool = pool.filter(ent => !isHabitEnt(ent) && matchCtx(ent));
  const habitPool = pool.filter(ent => isHabitEnt(ent) && matchCtx(ent));
  if (slots) {
    const addWf = esc(todayWfFilterId());
    // v8.23: 置顶 → 有 time 升序 → 未设时间 → 逾期补做 → 溢出（统一走 sortTodayExecEntries）
    const pins = todayListPinsFor();
    const ordered = sortTodayExecEntries(taskPool, { pins });
    const inPool = taskPool.filter(ent => !ent.node._overflow);
    const overflowed = taskPool.filter(ent => ent.node._overflow);
    // v8.13 英雄卡去重：清单内高亮「② 次重要」（算法分仅次于 MIT 的一条），替代原执行栈 #2/#3
    const nextTopId = pickNextTopId(inPool, inPool.some(isMitEntry) ? mitId : null);
    // 清单角标统计当前可见行，含溢出；不能用全局进度决定筛选项目是否为空。
    const execCount = taskPool.length + habitPool.length;
    // v8.31: 目标链高亮集合（默认跟 MIT；用户可点面包屑改锚）
    const chainIds = prefsChainHighlight() ? chainFocusIdSet() : null;
    const chainFocusWf = chainIds ? (currentChainFocus() || {}).wfId : null;
    const rowChainOpts = (ent) => {
      if (!chainIds || !ent || !ent.node) return {};
      if (chainFocusWf && ent.wfId !== chainFocusWf) return {};
      const on = chainIds.has(ent.node.id);
      return on ? { chainOn: true } : { chainDim: true };
    };
    // v8.48: 过滤仅影响展示；排期预算按 prefs.todayWfOrder
    const chainBtn = `<button type="button" class="today-chain-tog${prefsChainHighlight() ? ' on' : ''}" id="todayChainTog" title="${prefsChainHighlight() ? '目标链高亮开：链上点亮、链外压暗——点击关闭' : '开启目标链高亮（Goalloom 式：看见「为什么做」）'}">${prefsChainHighlight() ? '链 · 开' : '链 · 关'}</button>`;
    const mode = layoutMode();
    const built = buildTodaySlotsMarkup({
      mode, slots, mit, mitEntry, pool, mitId, ordered, pins, overflowed, nextTopId,
      habitPool, execCount, addWf, chainBtn, rowChainOpts, isMitEntry,
    });
    slots.classList.toggle('peach-slots', built.peachSlots);
    slots.innerHTML = built.html;
    // v8.7: 工作流过滤开关接线（innerHTML 重建后需重绑）
    const chainTog = slots.querySelector('#todayChainTog');
    if (chainTog) chainTog.onclick = () => toggleChainHighlightPref();
    // v8.14: ❓ 可点击展开/收起排序说明（原只有 hover title——移动端无 hover，桌面用户也习惯点击）
    const helpEl = slots.querySelector('#todayExecHelp');
    if (helpEl) helpEl.onclick = () => {
      const old = slots.querySelector('.today-exec-help');
      if (old) { old.remove(); helpEl.classList.remove('on'); return; }
      helpEl.classList.add('on');
      (helpEl.closest('.today-block-h, .peach-sec-tools, .peach-exec-tools') || helpEl).insertAdjacentHTML('afterend',
        `<div class="today-exec-help">排序规则：置顶（⋯里点「置顶」，仅今日有效）→ 设了计划时间的按时间升序 → 未设时间按重要度 → 补做（逾期）→ 溢出沉底。隔夜会清掉昨日的计划时间，避免「上一天」混进今日。MIT / ② 由算法钉选。<b>换一批</b>＝今日页跳过当前 MIT（可撤销）。晨计划里的<b>换预选</b>＝另选昨晚定的明日 MIT，不是同一件事。</div>`);
    };
    // v8.13: MIT 区「📌 取消固定」（英雄卡移除后的承接入口）
    const unpinEl = slots.querySelector('#btnUnpinTop');
    if (unpinEl) unpinEl.onclick = () => {
      commitMitPin(null, null, '已取消固定，交回算法排序');
    };
    const skipEl = slots.querySelector('#btnSkipMit');
    if (skipEl) skipEl.onclick = () => skipTodayMit();
    slots.querySelectorAll('[data-chain-focus]').forEach(b => {
      b.onclick = () => setChainFocus(b.dataset.wf, b.dataset.chainFocus);
    });
    try { bindTodayTimeline(slots); } catch (e) { }
  }
  // 等待 / 阻塞区：可见但退出竞选（提醒在等什么）
  renderParkedStrip();
  const todayLog = ((state.meta && state.meta.executionLog) || {})[dateKey()] || null;
  const doneEntries = todayLog ? (todayLog.entries || []) : [];
  // v8.14: 已完成行补「完成时刻 + 单项得分」——用户反馈完成两项后「看不到第 N 项的分数/顺序摸不着头脑」；
  // 列表保持完成时间升序（日志 append 序），时刻戳让顺序自明
  const scoreLogToday = (state.meta && state.meta.scoreLog) ? state.meta.scoreLog[dateKey()] : null;
  if (list) {
    // v8.18: 今日已完成默认折叠（FOLD_DEFAULT.done=false）——完成后清单太长抢执行区注意力
    const doneRows = doneEntries.length
      ? doneEntries.map(en => {
        const dsc = scoreOfDoneEntry(en, scoreLogToday);
        const hm = en.t ? (() => { const dt = new Date(en.t); return pad2(dt.getHours()) + ':' + pad2(dt.getMinutes()); })() : '';
        return `<div class="today-done-row">${hm ? `<span class="today-meta done-hm" title="完成时刻 · 列表按完成先后排序">${hm}</span>` : ''}<b>${esc(en.text)}</b>${en.wfName ? `<span class="today-meta wf-tag">${esc(en.wfName)}</span>` : ''}${en.act ? `<span class="today-meta">实计 ${en.act}′</span>` : ''}${dsc ? `<span class="today-meta done-score" title="完成得分 · ${esc(dsc.reason || '按重要度/期限/时长加权')}">${dsc.score >= 0 ? '+' : ''}${dsc.score}分</span>` : ''}</div>`;
      }).join('')
      : '<div class="empty-state">✅ 完成后会显示在这里</div>';
    list.innerHTML = foldSectionHtml({
      fold: 'done', open: foldOpen('done'), cls: 'today-done-fold',
      titleHtml: `✅ 今日已完成 <span class="cnt fold-sum">${doneEntries.length}</span>`,
      body: doneRows
    });
    bindFoldPersist(list, 'done');
  }
  bindTodayPanel(mit); bindTodayPanel(micro); bindTodayPanel(slots); bindTodayPanel(list);
  try { renderTodayAside(poolFull); } catch (e) { }
}
/* ============ 今日三区：状态摘要 / 提醒角标 / 折叠记忆 ============ */
function zoneOpenPref(id, def) {
  try { const v = localStorage.getItem('goalflow.zone.' + id); if (v === '1') return true; if (v === '0') return false; } catch (e) { }
  return def;
}
function bindZonePersist(el) {
  if (!el || el._zoneBound) return; el._zoneBound = true;
  const syncAria = () => {
    const sum = el.querySelector('summary');
    if (sum) sum.setAttribute('aria-expanded', el.open ? 'true' : 'false');
  };
  syncAria();
  el.addEventListener('toggle', () => {
    syncAria();
    try { localStorage.setItem('goalflow.zone.' + el.id, el.open ? '1' : '0'); } catch (e) { }
  });
}
function updateTodayZones() {
  syncSimpleModeClass();
  const att = document.getElementById('zoneAttention');
  const st = document.getElementById('zoneStatus');
  const fo = document.getElementById('zoneFocus');
  // v8.15: badge 数「实际事项」而非非空区块——旧口径下收件箱 pend=0 但 someday 有货时
  // inboxPanel 仍渲染「已清空」占位（innerHTML 非空）→ 点掉后数字还在却找不到内容；
  // 且 onboard 欢迎卡/备份提示混入计数，「关注的东西不对」
  const _so = attentionStaleOverdue();
  const odN = _so.od.length, staleN = _so.stale.length;
  const parkedN = parkedEntries().length;
  const inboxN = inboxPending().length;
  let tipN = 0;
  ['todayBackupBar', 'todayBurnout'].forEach(id => { const el = document.getElementById(id); if (el && el.innerHTML.trim()) tipN++; });
  const rb = document.getElementById('reviewBanner'); if (rb && rb.classList.contains('show')) tipN++;
  const n = odN + staleN + parkedN + inboxN + tipN;
  try { document.body.classList.toggle('has-inbox-pend', inboxN > 0); } catch (e) { }
  const badge = document.getElementById('attentionBadge');
  if (badge) {
    badge.textContent = n ? `(${n})` : '';
    badge.title = n ? `需要关注 ${n} 项 = 🚨逾期 ${odN} + ⚠️停滞 ${staleN} + ⏸暂停 ${parkedN} + 📥待澄清 ${inboxN} + 💡提示 ${tipN}` : '';
  }
  if (att) {
    const onboard = document.getElementById('onboardCard');
    const hasOnboard = !!(onboard && onboard.innerHTML.trim());
    // v8.46：待澄清时强制展开（简洁模式也不藏入口）
    if (inboxN > 0) att.open = true;
    else att.open = prefsSimpleMode() ? false : (hasOnboard ? true : zoneOpenPref('zoneAttention', false));
    bindZonePersist(att);
    // v8.15: 全部清空时给明确空态（否则展开是一片空白，以为数字出 bug）
    const body = att.querySelector('.zone-body');
    let empty = document.getElementById('attentionEmpty');
    if (n === 0 && !hasOnboard) {
      if (!empty && body) {
        empty = document.createElement('div');
        empty.id = 'attentionEmpty';
        empty.className = 'hint attention-empty';
        body.appendChild(empty);
      }
      if (empty) empty.textContent = '✨ 没有需要关注的事——逾期 / 停滞 / 暂停 / 待澄清都已清空';
    } else if (empty) empty.remove();
  }
  if (st) {
    st.open = prefsSimpleMode() ? false : zoneOpenPref('zoneStatus', false);
    bindZonePersist(st);
    const sum = document.getElementById('statusSum');
    if (sum) {
      const ts = todayScore();
      const d = dayPlanFeasibilityAll();
      // v8.15: 「分」→「表现分」+ title 说口径，与 MIT 的「优先级分」区分（同名异义曾是最大困惑源）
      sum.textContent = `${ts.total} 表现分 · ${ts.grade || '—'} · ${d.over ? `超出预算 ${d.est - d.cap}′` : '可承载'}`;
      sum.title = '今日表现分：已完成事项的加分累计（日目标 100 分，番茄另计）｜可做完性：今日清单预估时长是否超出可支配时间';
    }
  }
  if (fo) {
    fo.open = prefsSimpleMode() ? false : zoneOpenPref('zoneFocus', false);
    bindZonePersist(fo);
  }
}
/* ============ 多视图导航（今日 / 规划 / 洞察） ============ */
const VIEWS = {
  today: '今日行动', plan: '目标规划', insights: '归纳洞察', history: '晨晚记录', review: '周期回顾', ai: 'AI 分析',
};
let _reviewCycle = 'week';
let _reviewReturnView = 'today';
let _reviewOpenerEl = null;
let _weekPlanOpen = false;
let _weekPlanStep = 'pick';
let _weekPlanPicks = null;
let _weekPlanIntent = '';
let _weekPlanKey = '';
let _ritualApi = null;
let _sessionView = '';
function currentView() {
  if (_sessionView) return _sessionView;
  try { const v = localStorage.getItem('goalflow.view'); if (VIEWS[v]) return v; } catch (e) { }
  return 'today';
}
/* 布局断点真源（CSS/JS 对齐）。isMobileLayout / isPeachMobile 仍保留字面量供 verify/smoke 抠函数。 */
const GF_LAYOUT_BP = { mobile: 900, narrowDesk: 1100 };
function layoutMode() {
  let mobile = false, narrowDesk = false;
  try {
    if (typeof window !== 'undefined' && window.matchMedia) {
      mobile = window.matchMedia('(max-width: ' + GF_LAYOUT_BP.mobile + 'px)').matches;
      narrowDesk = window.matchMedia('(max-width: ' + GF_LAYOUT_BP.narrowDesk + 'px)').matches;
    }
  } catch (e) { }
  const peach = typeof isPeachTheme === 'function' ? isPeachTheme() : false;
  return {
    mobile,
    narrowDesk,
    peach,
    peachMobile: peach && mobile,
    peachDesk: peach && !mobile,
    /** 非 peach 今日 UI：仅主题预览遗留，勿再扩展 */
    legacyToday: !peach,
  };
}
function isMobileLayout() {
  try { return window.matchMedia('(max-width: 900px)').matches; } catch (e) { return false; }
}
/* v8.33：移动端规划挂在 AI Tab 下 —— 底栏高亮 AI，子导航互跳 */
function syncAiPlanSubnav(name) {
  const tab = name === 'plan' ? 'plan' : (name === 'ai' ? 'ai' : null);
  document.querySelectorAll('[data-ai-plan]').forEach(b => {
    const on = tab && b.dataset.aiPlan === tab;
    b.classList.toggle('on', !!on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
}
function ensureMobileCanvasFit() {
  if (!isMobileLayout()) return;
  const wrap = document.getElementById('canvasWrap');
  const btn = document.getElementById('btnFitWidth');
  if (!wrap) return;
  if (!wrap.classList.contains('fit')) {
    wrap.classList.add('fit');
    if (btn) { btn.classList.add('on'); btn.textContent = '↔ 原始尺寸'; }
  }
  syncMobileCanvasWrapHeight();
}
function syncMobileCanvasWrapHeight() {
  if (!isMobileLayout()) return;
  const wrap = document.getElementById('canvasWrap');
  const svg = document.getElementById('diagram-svg');
  if (!wrap) return;
  if (!svg || svg.style.display === 'none') {
    wrap.style.minHeight = '0';
    return;
  }
  try {
    const h = svg.getBoundingClientRect().height;
    const floor = 168;
    const cap = 320;
    if (wrap.classList.contains('fit')) {
      wrap.style.minHeight = h > 12
        ? `${Math.min(Math.max(Math.ceil(h) + 4, floor), cap)}px`
        : `${floor}px`;
    } else {
      wrap.style.minHeight = h > 12 ? `${Math.max(Math.ceil(h) + 4, floor)}px` : `${floor}px`;
    }
  } catch (e) { wrap.style.minHeight = ''; }
}
function syncNavAria(navOn) {
  document.querySelectorAll('[data-nav]').forEach(b => {
    const on = b.dataset.nav === navOn;
    if (b.getAttribute('role') === 'tab') {
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    } else if (on) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
}
function switchView(name, opts) {
  if (!VIEWS[name]) name = 'today';
  if (name !== 'review' && currentView() === 'review') {
    const ws = document.getElementById('reviewWorkspace');
    if (ws) {
      ws.replaceChildren();
      delete ws.reviewDrafts;
      delete ws.reviewKey;
    }
    _viewStale.review = true;
    _reviewOpenerEl = null;
  }
  // v8.89：已在「今日汇总」子页时再点底栏/导航「今日」→ 退回执行清单
  if (name === 'today' && currentView() === 'today' && _todaySubview === 'hub') {
    setTodaySubview('exec');
    document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === 'today'));
    syncNavAria('today');
    return;
  }
  if (name !== 'today' && _todaySubview === 'hub') setTodaySubview('exec');
  if (name !== 'today' && _weekPlanOpen) closeWeekPlanPanel();
  // v6.8 显示加载状态
  const targetView = document.querySelector(`.main-scroll .view[data-view="${name}"]`);
  if (targetView && !opts?.silent) {
    targetView.classList.add('loading');
    targetView.setAttribute('aria-busy', 'true');
  }
  document.querySelectorAll('.main-scroll .view').forEach(v => v.classList.toggle('on', v.dataset.view === name));
  // v8.64：底栏五键已外置规划/AI，视图与高亮一一对应
  const navOn = name;
  document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === navOn));
  syncNavAria(navOn);
  syncAiPlanSubnav(name);
  // v8.18: body[data-view] 供移动端 CSS 按视图减负（今日藏大标题，顶栏常显迷你标题）
  try { document.body.dataset.view = name; } catch (e) { }
  const crumb = document.getElementById('crumbSection'); if (crumb) crumb.textContent = VIEWS[name];
  // v8.34：仪式组「📜 历史」高亮（非 data-nav，避免与 bindRit 抢 onclick）
  const sideHis = document.getElementById('sideHistory');
  if (sideHis) sideHis.classList.toggle('on', name === 'history');
  const sideRev = document.getElementById('sideWeekReview');
  if (sideRev) sideRev.classList.toggle('on', name === 'review');
  const sideWp = document.getElementById('sideWeekPlan');
  if (sideWp) sideWp.classList.toggle('on', name === 'today' && _weekPlanOpen);
  _sessionView = name;
  renderAppTitle();
  try { localStorage.setItem('goalflow.view', name); } catch (e) { }
  const ms = document.querySelector('.main-scroll'); if (ms) ms.scrollTop = 0;
  if (!opts || !opts.silent) { try { history.replaceState(null, '', '#/' + name); } catch (e) { } }
  // 此时 .view.on 已切好，补渲染的是可见状态的 DOM，不必再等一帧
  if (_viewStale[name]) renderViewGroup(name);
  if (name === 'insights') {
    try { setInsightsSubTab(insightsSubTabPref()); } catch (e) { }
    try { ensureMobileCanvasFit(); } catch (e) { }
    // 切回洞察时重绘，避免隐藏态尺寸错乱导致滚动异常
    requestAnimationFrame(() => {
      try {
        const tab = insightsSubTabPref();
        if (tab === 'flow') { renderCanvas(); syncMobileCanvasWrapHeight(); }
        else if (tab === 'quad') renderQuadrant();
        else if (tab === 'history') renderCompletionHistory();
        else { renderCanvas(); renderQuadrant(); syncMobileCanvasWrapHeight(); }
      } catch (e) { }
    });
  }
  // v6.8 渲染完成后移除加载状态
  if (targetView) {
    setTimeout(() => {
      targetView.classList.remove('loading');
      targetView.removeAttribute('aria-busy');
    }, 300);
  }
}
function bindCanvasHelp() {
  const btn = document.getElementById('btnCanvasHelp');
  const pop = document.getElementById('canvasHelpPop');
  if (!btn || !pop || btn._bound) return;
  btn._bound = true;
  const close = () => {
    pop.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  };
  btn.onclick = (e) => {
    e.stopPropagation();
    const open = pop.hidden;
    pop.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  document.addEventListener('click', (e) => {
    if (pop.hidden) return;
    if (e.target === btn || btn.contains(e.target) || pop.contains(e.target)) return;
    close();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}
function bindAiPlanSubnav() {
  document.querySelectorAll('[data-ai-plan]').forEach(b => {
    if (b._bound) return;
    b._bound = true;
    b.onclick = () => switchView(b.dataset.aiPlan === 'plan' ? 'plan' : 'ai');
  });
}
const INS_SUB_TABS = { flow: 1, quad: 1, history: 1 };
function insightsSubTabPref() {
  try {
    const t = localStorage.getItem('goalflow.insTab');
    if (t && INS_SUB_TABS[t]) return t;
  } catch (e) { }
  return 'history';
}
function setInsightsSubTab(tab) {
  if (!INS_SUB_TABS[tab]) tab = 'history';
  const view = document.getElementById('view-insights');
  if (!view) return;
  view.classList.remove('ins-tab-flow', 'ins-tab-quad', 'ins-tab-history');
  view.classList.add('ins-tab-' + tab);
  document.querySelectorAll('[data-ins-tab]').forEach(b => {
    const on = b.dataset.insTab === tab;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  try { localStorage.setItem('goalflow.insTab', tab); } catch (e) { }
  const qp = document.getElementById('quadPanel');
  const hp = document.getElementById('historyPanel');
  if (tab === 'quad' && qp && qp.tagName === 'DETAILS') qp.open = true;
  if (tab === 'history' && hp && hp.tagName === 'DETAILS') hp.open = true;
  if (tab === 'flow') {
    try { ensureMobileCanvasFit(); renderCanvas(); syncMobileCanvasWrapHeight(); } catch (e) { }
  } else if (tab === 'quad') {
    try { renderQuadrant(); } catch (e) { }
  } else if (tab === 'history') {
    try { renderCompletionHistory(); } catch (e) { }
  }
}
function bindInsightsSubnav() {
  document.querySelectorAll('[data-ins-tab]').forEach(b => {
    if (b._boundIns) return;
    b._boundIns = true;
    b.onclick = () => setInsightsSubTab(b.dataset.insTab);
  });
  try { setInsightsSubTab(insightsSubTabPref()); } catch (e) { }
}
function scrollToToday() { switchView('today'); }
/* v8.46：捕捉后打开「需要关注 → 收件箱」，避免简洁模式藏区导致找不到入口 */
function attentionItemsSnapshot() {
  const snap = { od: [], stale: [], parked: [], inbox: [] };
  try {
    const _so = attentionStaleOverdue();
    snap.od = _so.od || [];
    snap.stale = _so.stale || [];
    snap.parked = parkedEntries();
    snap.inbox = inboxPending();
  } catch (e) { }
  snap.total = () => snap.od.length + snap.stale.length + snap.parked.length + snap.inbox.length;
  return snap;
}
/** 查看全部关注：peach/简洁/移动用弹窗；经典桌面仍展开 zoneAttention */
function openFullAttentionPanel() {
  try { switchView('today'); } catch (e) { }
  if (_todaySubview === 'hub') setTodaySubview('exec');
  const snap = attentionItemsSnapshot();
  const emptyTxt = '✨ 没有需要关注的事——逾期、停滞、暂停与待澄清都已清空';
  const useModal = isPeachTheme() || prefsSimpleMode() || isMobileLayout();
  if (useModal) {
    openAttentionPanelModal(snap, emptyTxt);
    return;
  }
  try {
    renderTodayStale();
    renderParkedStrip();
    renderInboxPanel();
    updateTodayZones();
  } catch (e) { }
  const z = document.getElementById('zoneAttention');
  if (z) {
    z.open = true;
    try { z.classList.add('force-inbox'); } catch (e) { }
    setTimeout(() => {
      try { z.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { try { z.scrollIntoView(); } catch (e2) { } }
    }, 80);
  }
  if (!snap.total()) showToast(emptyTxt, 5000);
}
function openAttentionPanelModal(snap, emptyTxt) {
  const n = snap.total();
  const rowBtn = (cls, title, meta, wfId, nodeId) => {
    const inner = `<b>${esc(title)}</b><span class="hint">${esc(meta)}</span>`;
    if (wfId && nodeId) {
      return `<button type="button" class="attn-m-row attn-m-row--btn${cls ? ' ' + cls : ''}" data-attn-wf="${esc(wfId)}" data-attn-node="${esc(nodeId)}">${inner}</button>`;
    }
    return `<div class="attn-m-row${cls ? ' ' + cls : ''}">${inner}</div>`;
  };
  const rowInbox = (title) =>
    `<button type="button" class="attn-m-row attn-m-row--btn inbox" data-attn-inbox="1"><b>${esc(title)}</b><span class="hint">收件箱 · 点此去澄清</span></button>`;
  let body;
  if (!n) {
    body = `<p class="hint">${esc(emptyTxt)}</p><p class="hint">可用底栏「捕捉」记灵感，或在「规划」里排任务。</p>`;
  } else {
    const parts = [];
    if (snap.od.length) {
      parts.push(`<div class="attn-m-sec"><h4>🚨 逾期 ${snap.od.length}</h4>${snap.od.map(a => rowBtn('od', (a.node && a.node.text) || '逾期项', a.wfName || '', a.wfId, a.node && a.node.id)).join('')}</div>`);
    }
    if (snap.stale.length) {
      parts.push(`<div class="attn-m-sec"><h4>⚠️ 停滞 ${snap.stale.length}</h4>${snap.stale.map(a => {
        const meta = a.days >= 999 ? '从未激活' : `${a.days} 天无动静`;
        return rowBtn('stale', (a.node && a.node.text) || '停滞项', `${meta} · ${a.wfName || ''}`, a.wfId, a.node && a.node.id);
      }).join('')}</div>`);
    }
    if (snap.parked.length) {
      parts.push(`<div class="attn-m-sec"><h4>⏸ 暂停 ${snap.parked.length}</h4>${snap.parked.map(p => rowBtn('parked', (p.node && p.node.text) || '暂停中', p.node && p.node.waitNote ? p.node.waitNote : '等待 / 阻塞', p.wfId, p.node && p.node.id)).join('')}</div>`);
    }
    if (snap.inbox.length) {
      parts.push(`<div class="attn-m-sec"><h4>📥 待澄清 ${snap.inbox.length}</h4>${snap.inbox.map(it => rowInbox((it.text || '待澄清').slice(0, 40))).join('')}</div>`);
    }
    body = parts.join('');
  }
  const html = buildModalHtml({
    icon: '👀',
    title: '需要关注',
    sub: n ? `共 ${n} 项` : '当前无待办关注项',
    closeId: 'attnAllClose',
    bodyClass: 'attn-modal-body',
    body,
    buttons: [
      { id: 'attnAllOk', label: n ? '知道了' : '好的', primary: true },
      ...(snap.inbox.length ? [{ id: 'attnAllInbox', label: '📥 去澄清收件箱', ghost: true }] : []),
    ],
  });
  const api = openModalMask('smartModal', html, { closeId: 'attnAllClose' });
  if (!api) {
    showToast(n ? `需要关注 ${n} 项` : emptyTxt, 5000);
    return;
  }
  const { overlay, close } = api;
  const ok = overlay.querySelector('#attnAllOk');
  if (ok) ok.onclick = close;
  const ib = overlay.querySelector('#attnAllInbox');
  if (ib) ib.onclick = () => { close(); revealInboxClarify(); };
  overlay.querySelectorAll('[data-attn-wf][data-attn-node]').forEach(btn => {
    btn.onclick = () => {
      const wfId = btn.dataset.attnWf;
      const nodeId = btn.dataset.attnNode;
      close();
      if (wfId && nodeId) locateNode(wfId, nodeId, { today: true });
    };
  });
  overlay.querySelectorAll('[data-attn-inbox]').forEach(btn => {
    btn.onclick = () => { close(); revealInboxClarify(); };
  });
  if (!n) showToast(emptyTxt, 5000);
}
function revealInboxClarify() {
  try { switchView('today'); } catch (e) { }
  if (_todaySubview === 'hub') setTodaySubview('exec');
  try { renderInboxCapture(); renderInboxPanel(); updateTodayZones(); } catch (e) { }
  const z = document.getElementById('zoneAttention');
  if (z) {
    z.open = true;
    try { z.classList.add('force-inbox'); } catch (e) { }
  }
  // 捕捉只更新收件箱；移动预览也要刷新。直接定位可操作的列表，不能重开关注摘要。
  if (isPeachMobile()) refreshTodayAsideTimeline();
  setTimeout(() => {
    const ip = document.getElementById('inboxPanel');
    if (ip) {
      try { ip.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { try { ip.scrollIntoView(); } catch (e2) { } }
    } else if (z) {
      try { z.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { }
    }
  }, 100);
}
/* v8.44：移动/peach 底栏闪电 → 收件箱捕捉弹层（#inboxCapture 在 ≤900 peach 被藏，仅 focus 无效） */
function openQuickCaptureModal() {
  const html = buildModalHtml({
    icon: '⚡',
    title: '快速捕捉',
    sub: '一句话进收件箱；澄清成任务时再选项目',
    closeId: 'qcClose',
    body: `<input class="gf-input" id="qcInput" placeholder="如：给 Anna 回电话 明天下午3点" autocomplete="off" style="width:100%;box-sizing:border-box;font-size:16px;min-height:44px;margin-bottom:6px">${captureFieldsHtml('qc', { minimal: true })}`,
    buttons: [
      { id: 'qcAdd', label: '捕获', primary: true },
      { id: 'qcCancel', label: '取消' },
    ],
  });
  const api = openModalMask('smartModal', html, { closeId: 'qcClose' });
  if (!api) { showToast('⚠️ 无法打开捕捉框'); return; }
  const { overlay, close } = api;
  const inp = overlay.querySelector('#qcInput');
  const doAdd = () => {
    const item = captureInboxFromText(inp ? inp.value : '', readCaptureExtras(overlay, 'qc'));
    if (!item) { showToast('先写一句话'); if (inp) inp.focus(); return; }
    close();
    revealInboxClarify();
    showToast('📥 已捕获 · 在收件箱中可转为任务');
  };
  const addBtn = overlay.querySelector('#qcAdd');
  if (addBtn) addBtn.onclick = doAdd;
  const cancel = overlay.querySelector('#qcCancel');
  if (cancel) cancel.onclick = close;
  if (inp) {
    inp.onkeydown = e => { submitOnEnter(e, doAdd); };
    setTimeout(() => { try { inp.focus(); } catch (e) { } }, 60);
  }
}
// v6.4 / v8.44 快速捕捉：桌面聚焦常驻条；移动（尤其 peach 藏条）走弹层
function quickCapture() {
  switchView('today');
  setTimeout(() => {
    let narrow = false;
    try { narrow = layoutMode().mobile; } catch (e) { }
    const cap = document.getElementById('inboxCapture');
    let capVisible = false;
    try {
      if (cap) {
        const st = window.getComputedStyle(cap);
        capVisible = st.display !== 'none' && st.visibility !== 'hidden' && cap.offsetParent !== null;
      }
    } catch (e) { }
    if (narrow || !capVisible) { openQuickCaptureModal(); return; }
    const inp = document.getElementById('ibQuick');
    if (!inp) { openQuickCaptureModal(); return; }
    try { inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { try { inp.scrollIntoView(); } catch (e2) { } }
    try { inp.focus(); } catch (e) { }
  }, 80);
}

/* ============ 全局搜索 + 快速捕获（跨工作流找回 / 无摩擦捕获） ============ */
function searchNodes(q) {
  ensureWorkflows(); flushActiveWorkflow();
  const ql = String(q || '').toLowerCase();
  if (!ql) return [];
  const out = [];
  (state.workflows || []).forEach(wf => {
    (wf.nodes || []).forEach(n => {
      const hay = [n.text, (n.tags || []).join(' '), n.waitNote || '', n.ifThen || ''].join(' ').toLowerCase();
      if (hay.includes(ql)) {
        const tl = (n.text || '').toLowerCase();
        const rank = tl.startsWith(ql) ? 0 : tl.includes(ql) ? 1 : 2;
        out.push({ kind: 'node', node: n, wfId: wf.id, wfName: wf.name || '', rank });
      }
    });
  });
  out.sort((a, b) => a.rank - b.rank || (a.node.done ? 1 : 0) - (b.node.done ? 1 : 0));
  return out.slice(0, 40);
}
/* v8.31: Cmd+K 统一搜索 —— 节点 + 收件箱 + 项目名 */
function searchAll(q) {
  const ql = String(q || '').toLowerCase().trim();
  if (!ql) return [];
  const out = searchNodes(ql).slice(0, 28);
  ensureScoreMeta();
  (state.meta.inbox || []).forEach(it => {
    if (!it || (it.status !== 'inbox' && it.status !== 'someday')) return;
    const hay = String(it.text || '').toLowerCase();
    if (!hay.includes(ql)) return;
    out.push({
      kind: 'inbox',
      id: it.id,
      text: it.text,
      status: it.status,
      rank: hay.startsWith(ql) ? 0 : 1,
    });
  });
  (state.workflows || []).forEach(wf => {
    const name = String(wf.name || '').toLowerCase();
    if (!name.includes(ql)) return;
    out.push({ kind: 'workflow', wfId: wf.id, wfName: wf.name || '', rank: name.startsWith(ql) ? 0 : 1 });
  });
  out.sort((a, b) => (a.rank || 9) - (b.rank || 9) || String(a.kind).localeCompare(String(b.kind)));
  return out.slice(0, 40);
}
function locateNode(wfId, id, opts) {
  opts = opts || {};
  const targetWfId = wfId || state.activeWorkflowId;
  if (!nodeInWorkflow(targetWfId, id)) { showToast('任务或所属项目已不存在'); return; }
  if (targetWfId !== state.activeWorkflowId && !switchWorkflow(targetWfId)) return;
  let inToday = false;
  try {
    inToday = todayAggregatedPool().some(e => e.wfId === targetWfId && e.node.id === id);
  } catch (e) { }
  const view = opts.today || inToday ? 'today' : 'plan';
  if (view === 'today' && _todaySubview === 'hub') setTodaySubview('exec');
  switchView(view);
  afterChange();
  setTimeout(() => {
    if (document.body.dataset.view !== view || state.activeWorkflowId !== targetWfId) return;
    const row = view === 'today'
      ? [...document.querySelectorAll('.today-row, [data-stream-id][data-stream-wf]')].find(el =>
        (el.dataset.wf === targetWfId && el.dataset.id === id ||
         el.dataset.streamWf === targetWfId && el.dataset.streamId === id) && el.getClientRects().length)
      : [...document.querySelectorAll('#treeEditor .trow')].find(el => el.dataset.id === id);
    if (row) {
      try { row.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { row.scrollIntoView(); }
      row.classList.add('trow-hl');
      setTimeout(() => row.classList.remove('trow-hl'), 1600);
    }
  }, 80);
}
function openGlobalSearch() {
  const overlay = document.getElementById('searchModal');
  if (!overlay) return;
  overlay.innerHTML = `<div class="modal search-modal" role="dialog" aria-modal="true" aria-label="全局搜索">
    <div class="gs-bar"><span class="gs-ic">🔍</span><input id="gsInput" class="gs-input" placeholder="搜索任务 / 项目 / 收件箱… 回车捕获新事项 · ⌘/Ctrl+K" autocomplete="off"><button type="button" class="gs-x" id="gsClose" aria-label="关闭">×</button></div>
    <div class="gs-results" id="gsResults"></div>
    <div class="gs-foot" id="gsFoot"></div>
  </div>`;
  overlay.classList.add('show');
  const close = () => {
    teardownA11y();
    overlay.classList.remove('show');
    overlay.replaceChildren();
  };
  let teardownA11y = attachModalA11y(overlay, { onEscape: close, focusSelector: '#gsInput' });
  const inp = overlay.querySelector('#gsInput');
  const results = overlay.querySelector('#gsResults');
  const foot = overlay.querySelector('#gsFoot');
  const gsX = overlay.querySelector('#gsClose');
  if (gsX) gsX.onclick = close;
  overlay.onclick = e => { if (e.target === overlay) close(); };
  let active = -1, current = [];
  const paint = () => {
    results.querySelectorAll('.gs-row').forEach((r, i) => r.classList.toggle('on', i === active));
    const on = results.querySelector('.gs-row.on');
    if (on) { try { on.scrollIntoView({ block: 'nearest' }); } catch (e) { } }
  };
  const capture = q => {
    const it = addInbox(q);
    if (!it) return false;
    showToast(`⚡ 已捕获到收件箱：「${q.slice(0, 16)}」`);
    afterChange();
    return true;
  };
  const openHit = (e) => {
    if (!e) return;
    if (e.kind === 'inbox') {
      close();
      switchView('today');
      afterChange();
      showToast(e.status === 'someday' ? '在收件箱「以后再说」里' : '在收件箱待澄清里');
      return;
    }
    if (e.kind === 'workflow') {
      close();
      if (e.wfId && !switchWorkflow(e.wfId)) return;
      switchView('plan');
      afterChange();
      return;
    }
    close();
    locateNode(e.wfId, e.node.id);
  };
  const render = () => {
    const q = inp.value.trim();
    current = searchAll(q);
    active = current.length ? 0 : -1;
    if (!q) {
      results.innerHTML = `<div class="gs-empty">输入关键词搜索全部项目、任务与收件箱。<br><span>快捷键 ⌘/Ctrl+K 或 / · 回车无匹配时捕获到收件箱 · 选中任务可「→今天」</span></div>`;
      foot.replaceChildren();
      return;
    }
    results.innerHTML = current.length
      ? current.map((e, i) => {
        if (e.kind === 'inbox') {
          return `<div class="gs-row" data-i="${i}"><span class="gs-txt">📥 ${esc(e.text)}</span><span class="gs-meta">${e.status === 'someday' ? '以后再说' : '待澄清'}</span></div>`;
        }
        if (e.kind === 'workflow') {
          return `<div class="gs-row" data-i="${i}"><span class="gs-txt">🗂 ${esc(e.wfName)}</span><span class="gs-meta">项目</span></div>`;
        }
        const n = e.node;
        const canToday = n && !n.done && n.parentId;
        const meta = [e.wfName, n.deadline ? '⏱ ' + n.deadline : '', (n.tags && n.tags.length) ? n.tags.join(' ') : '', n.done ? '✓ 已完成' : ''].filter(Boolean).join(' · ');
        return `<div class="gs-row${n.done ? ' done' : ''}" data-i="${i}"><span class="gs-txt">${esc(n.text)}</span><span class="gs-meta">${esc(meta)}</span>${canToday ? `<button type="button" class="gs-today" data-today-i="${i}" title="提到今天">→今天</button>` : ''}</div>`;
      }).join('')
      : `<div class="gs-empty">没有匹配「${esc(q)}」——回车可捕获到收件箱。</div>`;
    foot.innerHTML = `<button type="button" class="gf-btn gf-btn--sm gf-btn--primary" id="gsCapture">⚡ 捕获「${esc(q.slice(0, 18))}」到收件箱</button><span class="gs-hint">回车打开 · ↑↓ 选择 · Esc 关闭</span>`;
    const cap = foot.querySelector('#gsCapture');
    if (cap) cap.onclick = () => { if (capture(q)) close(); };
    results.querySelectorAll('.gs-row').forEach(r => r.onclick = (ev) => {
      if (ev.target && ev.target.closest && ev.target.closest('.gs-today')) return;
      openHit(current[+r.dataset.i]);
    });
    results.querySelectorAll('[data-today-i]').forEach(b => {
      b.onclick = (ev) => {
        ev.stopPropagation();
        const hit = current[+b.dataset.todayI];
        if (!hit || hit.kind !== 'node') return;
        close();
        if (hit.wfId && !switchWorkflow(hit.wfId)) return;
        promoteNodeToToday(hit.node.id);
      };
    });
    paint();
  };
  inp.oninput = render;
  inp.onkeydown = e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); if (current.length) { active = (active + 1) % current.length; paint(); } return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); if (current.length) { active = (active - 1 + current.length) % current.length; paint(); } return; }
    if (e.key === 'Enter') {
      submitOnEnter(e, () => {
        if (current.length && active >= 0) openHit(current[active]);
        else if (inp.value.trim() && capture(inp.value.trim())) close();
      });
      return;
    }
  };
  overlay.onclick = e => { if (e.target === overlay) close(); };
  render();
  setTimeout(() => inp.focus(), 30);
}

/* ============ 聚焦清单（按尺度过滤） ============ */
function renderFocus() {
  const box = document.getElementById('todayFocus');
  let items = state.nodes.filter(n => n.parentId && !n.done);
  if (state.scale !== 'all') items = items.filter(n => n.scale === state.scale);
  const vis = state.nodes.length ? buildView(state.nodes, state.scale) : [];
  const top3 = pickRanked(vis, 3);
  const now = items.filter(n => n.im >= 4 && n.ur >= 4).sort((a, b) => focusScore(b) - focusScore(a));
  const core = items.filter(n => n.im >= 4 && n.ur < 4).sort((a, b) => focusScore(b) - focusScore(a));
  const li = (n, rank, showToday) => {
    const dl = n.deadline ? (n.overdue ? `<span class="dl">⏰ 逾期${-n.daysLeft}天</span>` : `<span class="dl">⏱ ${esc(n.deadline)}·剩${n.daysLeft}天</span>`) : '';
    const slot = n.slot ? `<span class="dl">🕐 ${esc((DAY_SLOTS.find(s => s[0] === n.slot) || ['', ''])[1])}</span>` : '';
    const est = n.estimateMinutes != null ? `<span class="dl">⏳ ${n.estimateMinutes}分</span>` : '';
    const act = n.actualMinutes != null ? `<span class="dl">✓ ${n.actualMinutes}分</span>` : '';
    const rk = rank != null ? `<span class="dl">#${rank}</span>` : '';
    // v8.16: 备选区所有行都能「→今天」（原只有 Backlog 两条 lane 有按钮）；
    // 已在今日清单的（已排时间/排到今日/今天到期）显示标记而非按钮——重复点击会把已排时间顺延
    const inToday = !!(n.time || n.planDate === dateKey() || n.daysLeft === 0);
    const todayBtn = inToday
      ? '<span class="dl fitem-in-today" title="已在今日清单（见上方「今日执行」区）">✓ 今日</span>'
      : (showToday ? `<button type="button" class="gf-btn gf-btn--sm gf-btn--primary fitem-today" data-today="${n.id}" title="把这条加入今天任务（自动排空闲时间，可撤回）">→今天</button>` : '');
    return `<div class="fitem ${n.overdue ? 'overdue' : ''}">${rk}${esc(n.text)}${dl}${slot}${est}${act}${todayBtn}</div>`;
  };
  const sc = state.scale === 'all' ? '全部' : (SCALE_LABEL[state.scale] + '重点');
  const top3Html = top3.length ? `<div class="fgroup top3"><h3>★ 可完成焦点 Top ${top3.length}<span class="cnt">算法排序 · 不含 Backlog</span></h3>${top3.map((n, i) => li(n, i + 1, true)).join('')}</div>` : '';
  const lanes = backlogLanes();
  const lane = arr => arr.length ? arr.map(n => li(n, null, true)).join('') : '<div class="hint" style="color:var(--muted-2)">暂无</div>';
  box.innerHTML = `<div class="empty-hint">当前视图：${sc}${state.scale === 'all' ? '（含各尺度）' : ''}</div>
    ${top3Html}
    <div class="fgroup now"><h3>🔴 立即做（重要且紧急）<span class="cnt">${now.length} 项</span></h3>${now.length ? now.map(n => li(n, null, true)).join('') : '<div class="hint" style="color:var(--muted-2)">暂无</div>'}</div>
    <div class="fgroup core"><h3>🔵 核心投入（重要不紧急）<span class="cnt">${core.length} 项</span></h3>${core.length ? core.map(n => li(n, null, true)).join('') : '<div class="hint" style="color:var(--muted-2)">暂无</div>'}</div>
    <div class="fgroup backlog lw"><h3>🌊 上周未完成 Backlog<span class="cnt">${lanes.lastWeek.length} 项</span></h3>${lane(lanes.lastWeek)}</div>
    <div class="fgroup backlog nm"><h3>🔭 下月预告<span class="cnt">${lanes.nextMonth.length} 项</span></h3>${lane(lanes.nextMonth)}</div>`;
  box.querySelectorAll('[data-today]').forEach(b => b.onclick = () => promoteNodeToToday(b.dataset.today));
}
/* v8.71：MIT 不应晚于池中更早的开始时间——前移到下一个可用空隙 */
function ensureMitLeadsSchedule(mitEntry, pool) {
  const mitN = mitEntry && mitEntry.node;
  if (!mitN || !mitN.time || mitN.done || mitN.timeLockDk === dateKey()) return false;
  const mitM = hmToMin(mitN.time);
  if (!isFinite(mitM)) return false;
  let earliest = null;
  (pool || []).forEach(e => {
    if (!e || !e.node || e.node.done || !e.node.time || (e.wfId === mitEntry.wfId && e.node.id === mitN.id)) return;
    const m = hmToMin(e.node.time);
    if (!isFinite(m)) return;
    if (earliest == null || m < earliest) earliest = m;
  });
  if (earliest == null || mitM <= earliest) return false;
  const wfId = mitEntry.wfId || state.activeWorkflowId;
  const wins = wfTimeWindows(wfId);
  const dayStart = wins.length ? hmToMin(wins[0].start) : 8 * 60;
  let hm = nextFreeTimeToday(wfId, mitN.estimateMinutes || 30, { excludeIds: [mitN.id], nowMin: dayStart });
  if (!hm || hmToMin(hm) >= mitM) {
    hm = nextFreeTimeToday(wfId, mitN.estimateMinutes || 30, { excludeIds: [mitN.id] });
  }
  if (!hm) return false;
  if (hmToMin(hm) >= mitM) return false;
  mitN.time = hm;
  try { stampNodeTimeDk(mitN); } catch (e) { mitN.timeDk = dateKey(); }
  try { ensureRemindDefaults([mitN]); } catch (e2) { }
  return true;
}
/* 晨计划确认后：MIT 仍无开始时刻时，占下一个空档。窗口已满则保持未排，不覆盖已有时刻。 */
function ensureTodayMitHasStartTime(opts) {
  opts = opts || {};
  const wfId = state.topWfId || state.activeWorkflowId;
  const n = state.topId && nodeInWorkflow(wfId, state.topId);
  if (!n || n.done || n.time || n.timeLockDk === dateKey()) return false;
  const hm = nextFreeTimeToday(wfId, n.estimateMinutes || 30, { excludeIds: [n.id], nowMin: opts.nowMin });
  if (!hm) return false;
  const undo = captureFields(n, ['time', 'timeDk', 'remindAt', '_remindOff', '_remindManual']);
  n.time = hm;
  try { stampNodeTimeDk(n); } catch (e) { n.timeDk = dateKey(); }
  try { ensureRemindDefaults([n]); } catch (e2) { }
  if (opts.persist === false) return true;
  if (!save()) { undo(); return false; }
  return true;
}
/* 仅显式请求时补空档。查看页面不能把用户刚清空的时间重新排回去。 */
function todaySchedulePoolAll(opts) {
  opts = opts || {};
  const skipMitLead = opts.skipMitLead !== false; // v8.81：查看/渲染默认不改用户已设时间
  let pool = [];
  try {
    pool = todayAggregatedPool({ respectFilter: false }) || [];
    if (opts.skipPack === false) {
      packTodayExecSchedule({ pool, quiet: opts.quiet !== false, preserveExisting: true });
      pool = todayAggregatedPool({ respectFilter: false }) || [];
    }
    if (!skipMitLead && state.topId && !state.topPin) {
      const twf = state.topWfId || state.activeWorkflowId;
      const tn = nodeInWorkflow(twf, state.topId);
      if (tn && !tn.done) {
        try {
          ensureMitLeadsSchedule({ node: tn, wfId: twf, wfName: '' }, pool);
        } catch (e2) { }
      }
    }
  } catch (e) {
    console.error('[todaySchedulePoolAll]', e);
    if (typeof document !== 'undefined') showToast('读取今日排期失败');
    pool = [];
  }
  return pool;
}
/* v8.47：提前完成 → 询问是否把后续任务前挪到空闲 */
async function offerPullForwardAfterEarlyFinish(wfId, nodeId, snapTime, snapEst) {
  const n = nodeInWorkflow(wfId, nodeId);
  if (!n || !n.done || !snapTime) return false;
  const start = hmToMin(snapTime);
  if (start == null || isNaN(start)) return false;
  const est = Math.max(+(snapEst) || +(n.estimateMinutes) || 30, 5);
  const plannedEnd = start + est;
  const now = new Date();
  const nowM = now.getHours() * 60 + now.getMinutes();
  const early = plannedEnd - nowM;
  if (early < 10) return false;
  const later = [];
  activeWorkflows().filter(wfStarted).forEach(wf => (wf.nodes || []).forEach(x => {
    if (!x || x.done || !x.time || (wf.id === wfId && x.id === nodeId)) return;
    if (!isSchedulableExecLeaf(x) || x.timeLockDk === dateKey()) return;
    const s = hmToMin(x.time);
    if (s != null && s > start) later.push({ wfId: wf.id, node: x, time: x.time });
  }));
  if (!later.length) return false;
  const options = { pool: later, includeOverflow: true, repack: true };
  const expected = todayScheduleDraft(options);
  if (expected.retained || !expected.rows.some(r => compareHm(r.to, r.from) < 0) ||
      expected.rows.some(r => compareHm(r.to, r.from) > 0)) return false;
  const ok = await confirmModal({
    icon: '⏩',
    title: '提前完成了',
    text: `比计划早约 ${early}′。要把后面 ${later.length} 项往前挪、填进空闲吗？`,
    sub: '仍只排在每日窗口的空闲空隙里，并保持不重叠。',
    details: schedulePreviewLines(expected),
    okText: '调整后续',
    cancelText: '保持原排期',
  });
  if (!ok) return false;
  if (later.some(e => nodeInWorkflow(e.wfId, e.node.id) !== e.node || e.node.done || e.node.time !== e.time)) {
    showToast('后续任务已变化，未重新排程'); return false;
  }
  const r = packTodayExecSchedule({ ...options, quiet: true, expected });
  if (r.saveFailed || r.stale) return false;
  if (!r.packed) { showToast('未找到可前移的空闲，已保留原排期'); return false; }
  showToast(`⏩ 已调整后续 ${r.packed} 项`);
  return true;
}
/* 把一条既有节点（Backlog / 备选）提升为今日任务 —— v8.8: 自动分配今日空闲时间 + 可撤回 */
function promoteNodeToToday(id) {
  const wfId = state.activeWorkflowId;
  const dk = dateKey();
  const n = nodeInWorkflow(wfId, id);
  if (!n || workflowById(wfId).archived || n.done) { showToast('项目或任务已不可用'); return false; }
  // 字段级快照用于撤回（不动子树，只恢复本节点的排期相关字段）
  const snap = {
    scale: n.scale, deadline: n.deadline, deadlineText: n.deadlineText, deadlineDate: n.deadlineDate,
    daysLeft: n.daysLeft, overdue: n.overdue, deadlineAnchor: n.deadlineAnchor,
    time: n.time, timeDk: n.timeDk || '', planDate: n.planDate, estimateMinutes: n.estimateMinutes,
    remindAt: n.remindAt, _remindManual: n._remindManual, _remindOff: n._remindOff,
  };
  const keys = Object.keys(snap);
  const rollback = captureFields(n, keys);
  const estimate = n.estimateMinutes || parseEstimateMinutes(n.text) || 30;
  const keepTime = n.time && (!n.timeDk || n.timeDk === dk);
  const hm = keepTime ? n.time : nextFreeTimeToday(wfId, estimate);
  n.scale = 'day';
  setNodeDeadline(n, '今天');
  n.estimateMinutes = estimate;
  // v8.44：提到今天必须清掉未来 planDate（窗口已满也一样），否则仍挂着「明天排期」却已是今日尺度
  n.planDate = '';
  n.time = hm || '';
  stampNodeTimeDk(n);
  if (!hm && !n._remindManual) n.remindAt = null;
  ensureRemindDefaults([n]);
  if (!commitWorkflowChanges(rollback)) return false;
  const changed = keys.filter(key => snap[key] !== n[key]);
  const check = [...new Set([...changed, 'time', 'timeDk', 'timeLockDk', 'planDate'])];
  const value = key => n[key] instanceof Date ? n[key].getTime() : n[key];
  const applied = check.map(value);
  afterChange();
  const whenTxt = keepTime ? ` · 保留 ${hm}` : hm ? ` · 已自动排 ${hm}` : ' · 今日窗口已满，未自动排时间';
  showUndoToast(`已加入今天：「${esc((n.text || '').slice(0, 16))}」${whenTxt}`, () => {
    if (dk !== dateKey() || nodeInWorkflow(wfId, id) !== n || n.done ||
        check.some((key, i) => value(key) !== applied[i])) {
      showToast('任务排期已变化，未撤回'); return;
    }
    commitNodeFields(wfId, id, Object.fromEntries(changed.map(key => [key, snap[key]])), n);
  });
  return true;
}

/* ============ 内联树编辑（Planner 式维护） ============ */
const _treeRowExpanded = new Set();

/* v8.9 节点级引用级联清理：节点（或整树）被删后，把指向它们的散落引用一并清掉，
   否则会出现「删了还在 / 点了没反应」的孤儿（大石头、明晚预选、习惯打卡）。
   backup=true 时返回被清内容，供 undo 一并还原。 */
function purgeNodeRefs(wfId, droppedIds, backup) {
  const bak = backup ? { rocks: {}, tomorrowMit: null, streaks: {}, pendingActions: [] } : null;
  if (!wfId || !droppedIds || !droppedIds.size) return bak;
  try {
    const wp = (state.meta && state.meta.weekPlans) || {};
    Object.keys(wp).forEach(wk => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(wk) && wk < weekKey()) return; // 往周承诺属于历史，即使旧档缺快照
      const plan = wp[wk];
      if (!plan || !Array.isArray(plan.rocks)) return;
      const rocks = plan.rocks;
      // 只清明确归属的活跃引用；旧无归属引用与冻结快照都不改。
      const rockHit = r => r && r.wfId === wfId && droppedIds.has(r.nodeId);
      const dead = rocks.filter(rockHit);
      if (dead.length) {
        if (bak) bak.rocks[wk] = dead;
        plan.rocks = rocks.filter(r => !rockHit(r));
      }
    });
    const tm = state.meta && state.meta.tomorrowMit;
    if (tm && tm.wfId === wfId && droppedIds.has(tm.nodeId)) {
      if (bak) bak.tomorrowMit = tm;
      delete state.meta.tomorrowMit;
    }
    if (Array.isArray(state.meta && state.meta.pendingActions)) {
      state.meta.pendingActions = state.meta.pendingActions.filter(a => {
        const hit = a && a.status === 'pending' && a.wfId === wfId && droppedIds.has(a.sourceNodeId);
        if (hit && bak) bak.pendingActions.push(a);
        return !hit;
      });
    }
    if (wfId) {
      const hs = (state.meta && state.meta.habitStreaks) || {};
      const prefix = wfId + '|';
      Object.keys(hs).forEach(k => {
        if (k.indexOf(prefix) === 0 && droppedIds.has(k.slice(prefix.length))) {
          if (bak) bak.streaks[k] = hs[k];
          delete hs[k];
        }
      });
    }
  } catch (e) { }
  return bak;
}
function restoreNodeRefs(bak) {
  if (!bak) return;
  try {
    const wp = (state.meta && state.meta.weekPlans) || {};
    Object.keys(bak.rocks || {}).forEach(wk => {
      if (!wp[wk]) return;
      const current = wp[wk].rocks || [];
      wp[wk].rocks = current.concat(bak.rocks[wk].filter(r =>
        !current.some(other => other?.wfId === r.wfId && other.nodeId === r.nodeId)));
    });
    if (bak.tomorrowMit && !state.meta.tomorrowMit) state.meta.tomorrowMit = bak.tomorrowMit;
    if (bak.pendingActions && bak.pendingActions.length) {
      const current = state.meta.pendingActions || [];
      state.meta.pendingActions = current.concat(bak.pendingActions.filter(a => !a.id || !current.some(other => other?.id === a.id)));
    }
    const hs = (state.meta && state.meta.habitStreaks) || {};
    Object.keys(bak.streaks || {}).forEach(k => { if (!Object.prototype.hasOwnProperty.call(hs, k)) hs[k] = bak.streaks[k]; });
  } catch (e) { }
}

/* v8.9 整树替换前置清理：当前流旧节点 id 即将全作废 → 先清掉指向它们的引用。
   新建流/空树时为空集，天然 no-op；doParse / AI 分解 / 模板应用共用。 */
function purgeCurrentTreeRefs(persist = true) {
  const oldIds = new Set((state.nodes || []).map(x => x.id));
  if (!oldIds.size) return;
  purgeNodeRefs(state.activeWorkflowId, oldIds);
  if (state.topPin && oldIds.has(state.topPin)) state.topPin = null;
  if (state.pomo && state.pomo.wfId === state.activeWorkflowId && oldIds.has(state.pomo.nodeId)) state.pomo.nodeId = null;
  if (persist) saveMeta();
}

// 解析和生成的树在提交前不写入任何旧引用；同 ID 的新节点也不能继承旧置顶。
function stageActiveTreeReplacement(nodes) {
  const wfId = state.activeWorkflowId;
  const workflow = workflowById(wfId);
  const oldIds = new Set(state.nodes.map(node => node.id));
  const undo = [
    captureFields(state, ['nodes', 'topId', 'topWfId', 'topPin']),
    captureFields(workflow, ['nodes', 'topId', 'topPin']),
    captureNodeRefs(wfId, oldIds),
  ];
  if (state.pomo?.wfId === wfId) undo.push(captureFields(state.pomo, ['nodeId']));
  purgeCurrentTreeRefs(false);
  if (!state.topWfId || state.topWfId === wfId) { state.topId = null; state.topWfId = null; }
  workflow.topId = null;
  workflow.topPin = null;
  state.topPin = null;
  state.nodes = workflow.nodes = nodes;
  return () => undo.forEach(revert => revert());
}

function replaceTreeWithAITasks(root, tasks, anchor) {
  const rollback = stageActiveTreeReplacement([root]);
  try {
    if (insertAITasks(root.id, tasks, anchor)) return true;
  } catch (e) {
    rollback();
    throw e;
  }
  rollback();
  return false;
}

/* v8.9 项目级引用清理：删除/清空工作流时，清掉 meta 里指向它的散落引用
   （大石头/待办行动/明晚预选/计划带宽/时间预算/习惯打卡/全局置顶/番茄钟）。
   deleteWorkflow 与 clearAll 共用；节点级清理用 purgeNodeRefs。 */
function captureNodeRefs(wfId, ids) {
  const meta = state.meta || {};
  const undos = [captureFields(meta, ['tomorrowMit', 'pendingActions'])];
  if (meta.habitStreaks) undos.push(captureFields(meta.habitStreaks, [...ids].map(id => wfId + '|' + id)));
  Object.values(meta.weekPlans || {}).forEach(plan => {
    if (Array.isArray(plan?.rocks)) undos.push(captureFields(plan, ['rocks']));
  });
  return () => undos.forEach(undo => undo());
}

function deleteNode(id, wfId = state.activeWorkflowId) {
  const workflow = workflowById(wfId);
  const isActive = () => state.activeWorkflowId === wfId;
  const readNodes = () => isActive() ? state.nodes : workflow?.nodes;
  const setNodes = nodes => {
    workflow.nodes = nodes;
    if (isActive()) state.nodes = nodes;
  };
  const original = readNodes();
  const target = original?.find(n => n.id === id);
  if (!workflow || !target || !target.parentId || target === original[0]) return false;
  const originalParent = original.find(n => n.id === target.parentId);
  const children = new Map();
  original.forEach(n => {
    if (!children.has(n.parentId)) children.set(n.parentId, []);
    children.get(n.parentId).push(n.id);
  });
  const drop = new Set();
  const visit = [id];
  while (visit.length) {
    const nodeId = visit.pop();
    if (drop.has(nodeId) || nodeId === original[0].id) continue;
    drop.add(nodeId);
    for (const childId of children.get(nodeId) || []) visit.push(childId);
  }
  const stage = () => {
    const undos = [captureFields(workflow, ['nodes', 'topId', 'topPin']), captureNodeRefs(wfId, drop)];
    if (isActive() || state.topWfId === wfId) undos.push(captureFields(state, ['nodes', 'topId', 'topWfId', 'topPin']));
    if (state.pomo?.wfId === wfId) undos.push(captureFields(state.pomo, ['nodeId']));
    return () => undos.forEach(undo => undo());
  };
  const rollback = stage();
  const refBackup = purgeNodeRefs(wfId, drop, true);
  const oldPin = isActive() ? state.topPin : workflow.topPin;
  setNodes(original.filter(n => !drop.has(n.id)));
  if (drop.has(workflow.topId)) workflow.topId = null;
  if (drop.has(oldPin)) { workflow.topPin = null; if (isActive()) state.topPin = null; }
  if ((state.topWfId === wfId || (!state.topWfId && isActive())) && drop.has(state.topId)) {
    state.topId = null;
    state.topWfId = null;
  }
  if (state.pomo?.wfId === wfId && drop.has(state.pomo.nodeId)) state.pomo.nodeId = null;
  if (!save()) { rollback(); return false; }
  afterChange();
  showUndoToast(`已删除「${esc(target.text.slice(0, 14))}」及其子树（${drop.size} 个节点）`, () => {
    const current = readNodes();
    if (workflowById(wfId) !== workflow || !current?.includes(originalParent) || current.some(n => drop.has(n.id))) {
      showToast('原项目、父节点或任务编号已变化，未撤销，现有编辑未覆盖。');
      return;
    }
    const undoRollback = stage();
    const alive = new Set(current);
    const before = new Map();
    let restored = [];
    original.forEach(n => {
      if (drop.has(n.id)) restored.push(n);
      else if (alive.has(n) && restored.length) { before.set(n, restored); restored = []; }
    });
    setNodes(current.flatMap(n => [...(before.get(n) || []), n]).concat(restored));
    if (drop.has(oldPin) && !state.topPin && !state.workflows.some(w => w.topPin)) {
      workflow.topPin = oldPin;
      if (isActive()) state.topPin = oldPin;
    }
    restoreNodeRefs(refBackup);
    if (!save()) { undoRollback(); return; }
    afterChange();
  });
  return true;
}
function addTreeChild(pid) {
  const parent = byId(pid); if (!parent) return;
  insertChildren(pid, ['新子任务（可在此编辑）']);
}
function renderTreeEditor() {
  const box = document.getElementById('treeEditor'); if (!box) return;
  const hint = document.getElementById('treeEditorHint');
  if (!state.nodes.length) {
    box.innerHTML = emptyStateHtml({ icon: '🌳', title: '还没有目标树', hint: '在上方文本框粘贴计划后点「解析并生成」' });
    if (hint) hint.textContent = '';
    return;
  }
  getCachedTree(state.nodes);
  ensureAllEstimates();
  box.replaceChildren();

  // 说明块：首见可关（与今日教学条同一模式）
  let hintSeen = false;
  try { hintSeen = localStorage.getItem('goalflow.treeHintSeen') === '1'; } catch (e) { }
  if (!hintSeen) {
    const hintDiv = document.createElement('div');
    hintDiv.className = 'tree-editor-hint';
    hintDiv.innerHTML = `
      <b>📝 树形维护说明</b><button type="button" class="tree-hint-close" title="不再显示">✕</button><br>
      · <b>文案</b>：直接编辑，回车保存 · <b>⋯</b>：展开 重要/紧急/预估/实际 等高级字段<br>
      · <b>枝/叶</b>：枝=有子任务，叶=最底层任务 · <b>✓</b>：叶子可勾选完成 · 拖拽行可换父
    `;
    hintDiv.querySelector('.tree-hint-close').onclick = () => {
      hintDiv.remove();
      try { localStorage.setItem('goalflow.treeHintSeen', '1'); } catch (e) { }
    };
    box.appendChild(hintDiv);
  }

  treeOrder(state.nodes).forEach(n => {
    const isLeaf = n.parentId && n._children.length === 0;
    const expanded = _treeRowExpanded.has(n.id);
    const row = document.createElement('div');
    row.className = 'trow gf-row' + (state.topWfId === state.activeWorkflowId && n.id === state.topId ? ' trow-top' : '') + (expanded ? ' expanded' : '');
    row.draggable = true;
    row.dataset.id = n.id;
    row.style.paddingLeft = (n.depth * 12 + 6) + 'px';
    const txt = document.createElement('input');
    txt.className = 'gf-input trow-txt gf-row-title'; txt.value = n.text; txt.dataset.id = n.id;
    txt.title = n.text;
    const meta = document.createElement('span');
    meta.className = 'trow-meta gf-row-meta';
    // v7.8: 叶子直接露出「哪天几点」，AI 排期一眼可核对
    const schedMeta = isLeaf && (n.deadlineDate || n.time)
      ? (n.deadlineDate ? ' 📅' + dateKey(new Date(n.deadlineDate)).slice(5) : '') + (n.time ? ' 🕐' + n.time : '')
      : '';
    meta.textContent = (isLeaf ? '叶' : '枝') + schedMeta;
    if (isLeaf) {
      const done = document.createElement('label');
      done.className = 'trow-done gf-row-check';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!n.done; cb.dataset.id = n.id;
      done.appendChild(cb); done.appendChild(document.createTextNode('✓'));
      row.appendChild(done);
    }
    row.appendChild(txt); row.appendChild(meta);
    const moreBtn = document.createElement('button');
    moreBtn.type = 'button'; moreBtn.className = 'gf-btn gf-btn--sm gf-btn--ghost trow-more-btn';
    moreBtn.dataset.act = 'more'; moreBtn.dataset.id = n.id;
    moreBtn.title = '展开高级字段：重要 / 紧急 / 预估 / 实际 / 子任务';
    moreBtn.textContent = expanded ? '▲' : '⋯';
    moreBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    row.appendChild(moreBtn);
    // 高级字段：收进行展开（重要/紧急手动后不被文本重推断覆盖）
    const more = document.createElement('div');
    more.className = 'trow-more gf-row-more';
    const imInp = document.createElement('input');
    imInp.type = 'number'; imInp.min = '1'; imInp.max = '5'; imInp.className = 'trow-im';
    imInp.value = n.im; imInp.title = '重要度（1-5，手动后文本推断不再覆盖）'; imInp.dataset.id = n.id;
    const urInp = document.createElement('input');
    urInp.type = 'number'; urInp.min = '1'; urInp.max = '5'; urInp.className = 'trow-ur';
    urInp.value = n.ur; urInp.title = '紧急度（1-5，手动后文本推断不再覆盖）'; urInp.dataset.id = n.id;
    more.appendChild(imInp); more.appendChild(urInp);
    if (isLeaf) {
      const est = document.createElement('input');
      est.type = 'number'; est.min = '0'; est.step = '5'; est.className = 'trow-est';
      est.value = n.estimateMinutes ?? ''; est.placeholder = '分'; est.title = '预估时长'; est.dataset.id = n.id;
      const act = document.createElement('input');
      act.type = 'number'; act.min = '0'; act.step = '5'; act.className = 'trow-act';
      act.value = n.actualMinutes ?? ''; act.placeholder = '实'; act.title = '实际时长'; act.dataset.id = n.id;
      more.appendChild(est); more.appendChild(act);
    }
    const child = document.createElement('button');
    child.type = 'button'; child.className = 'gf-btn gf-btn--sm'; child.textContent = '+子'; child.dataset.act = 'child'; child.dataset.id = n.id;
    more.appendChild(child);
    if (n.parentId) {
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'gf-btn gf-btn--sm gf-btn--ghost'; del.textContent = '×'; del.dataset.act = 'del'; del.dataset.id = n.id;
      more.appendChild(del);
    }
    row.appendChild(more);
    box.appendChild(row);
  });
  bindTreeEditorDelegation();
  if (hint) hint.textContent = `本项目共 ${state.nodes.length} 节点 · 顶栏汇总全项目叶子进度 · 拖拽行可换父`;
}
/* 树编辑器的行会整批重建，监听只挂在容器上：一次重绘少挂 O(行数×8) 个 handler */
let _treeBound = false;
function bindTreeEditorDelegation() {
  if (_treeBound) return;
  const box = document.getElementById('treeEditor'); if (!box) return;
  _treeBound = true;
  box.addEventListener('change', e => {
    const t = e.target; const id = t.dataset && t.dataset.id; if (!id) return;
    const n = byId(id); if (!n) return;
    const cl = t.classList;
    const edit = fields => commitNodeFields(state.activeWorkflowId, id, fields, n);
    if (cl.contains('trow-txt')) editTodayNode(state.activeWorkflowId, id, t.value);
    else if (cl.contains('trow-im')) edit({ im: clamp(+t.value || 3, 1, 5), _manualIm: true });
    else if (cl.contains('trow-ur')) edit({ ur: clamp(+t.value || 3, 1, 5), _manualUr: true });
    else if (cl.contains('trow-est')) edit({ estimateMinutes: t.value ? clamp(+t.value, 1, 999) : null });
    else if (cl.contains('trow-act')) edit({ actualMinutes: t.value ? clamp(+t.value, 0, 9999) : null });
    else if (t.matches('.trow-done input')) {
      if (setNodeDoneInWorkflow(state.activeWorkflowId, id, t.checked)) afterChange();
      else t.checked = !!n.done;
    }
  });
  box.addEventListener('click', async e => {
    const btn = e.target.closest ? e.target.closest('button[data-act]') : null; if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.act === 'more') {
      const on = !_treeRowExpanded.has(id);
      if (on) _treeRowExpanded.add(id); else _treeRowExpanded.delete(id);
      const row = btn.closest('.trow');
      if (row) row.classList.toggle('expanded', on);
      btn.textContent = on ? '▲' : '⋯';
      btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    else if (btn.dataset.act === 'child') addTreeChild(id);
    else if (btn.dataset.act === 'del') {
      const wfId = state.activeWorkflowId, node = byId(id);
      const ok = await confirmModal({
        icon: '🗑', title: '删除节点', danger: true, okText: '删除',
        text: '删除该节点及其子树？',
      });
      if (!ok) return;
      if (!node || nodeInWorkflow(wfId, id) !== node) { showToast('原节点已变化，未删除'); return; }
      deleteNode(id, wfId);
    }
  });
  const rowOf = t => (t && t.closest) ? t.closest('.trow') : null;
  box.addEventListener('dragstart', e => {
    const row = rowOf(e.target); if (!row || !e.dataTransfer) return;
    const inp = row.querySelector('.trow-txt');
    if (inp) e.dataTransfer.setData('text/plain', inp.dataset.id);
  });
  box.addEventListener('dragover', e => { const row = rowOf(e.target); if (!row) return; e.preventDefault(); row.classList.add('drop-target'); });
  box.addEventListener('dragleave', e => { const row = rowOf(e.target); if (row && !row.contains(e.relatedTarget)) row.classList.remove('drop-target'); });
  box.addEventListener('drop', e => {
    const row = rowOf(e.target); if (!row) return;
    e.preventDefault(); row.classList.remove('drop-target');
    const inp = row.querySelector('.trow-txt');
    void reparentNode(e.dataTransfer.getData('text/plain'), inp && inp.dataset.id);
  });
  box.addEventListener('dragend', () => box.querySelectorAll('.drop-target').forEach(r => r.classList.remove('drop-target')));
  bindScrollMemory(box);
}
/* 拖拽换父：把 dragId 挂到 targetId 下（含防环与确认） */
async function reparentNode(dragId, targetId) {
  if (!dragId || !targetId || dragId === targetId) return;
  const dragN = byId(dragId), targetN = byId(targetId);
  if (!dragN || !targetN) return;
  const wfId = state.activeWorkflowId;
  const validParent = () => {
    const seen = new Set([dragId]);
    for (let anc = targetN; anc; anc = anc.parentId ? byId(anc.parentId) : null) {
      if (seen.has(anc.id)) return false;
      seen.add(anc.id);
    }
    return true;
  };
  if (!validParent()) { showToast('不能挂到自己的子树或存在循环的分支下'); return; }
  const ok = await confirmModal({
    icon: '↕', title: '调整层级', okText: '挂到下方',
    text: `把「${dragN.text}」挂到「${targetN.text}」下？`,
  });
  if (!ok) return;
  if (state.activeWorkflowId !== wfId || byId(dragId) !== dragN || byId(targetId) !== targetN || !validParent()) {
    showToast('项目或节点层级已变化，未移动任务');
    return;
  }
  const previous = { parentId: dragN.parentId, scale: dragN.scale };
  dragN.parentId = targetN.id;
  if (dragN.scale == null) dragN.scale = targetN.scale;
  if (save() === false) { Object.assign(dragN, previous); return; }
  afterChange();
}
function syncTreeToInput() {
  const ta = document.getElementById('input');
  if (ta) ta.value = state.nodes.length ? nodesToIndentedText() : '';
}

/* ============ SMART 体检面板 ============ */
function renderSmart() {
  renderPremortemCard();
  const box = document.getElementById('smartList'); if (!box) return;
  if (!state.nodes.length) {
    box.innerHTML = emptyStateHtml({
      icon: '📝', title: '还没有目标', hint: '粘贴你的计划，或点「载入示例」',
      btnLabel: '载入示例', btnOnclick: 'loadDemo()'
    });
    return;
  }
  const weak = state.nodes.filter(n => !smartEval(n).smart && n.parentId);
  if (!weak.length) {
    box.innerHTML = emptyStateHtml({ icon: '✅', title: '所有目标都够 SMART', hint: '具体 · 可衡量 · 有期限' });
    return;
  }
  box.replaceChildren();
  weak.forEach(n => {
    const ev = smartEval(n);
    // v7.7: 期限措辞统一走 deadlineBadge()，与英雄卡同一口径（含「今天到期」）
    const dl = deadlineBadge(n);
    const est = n.estimateMinutes ? `约 ${n.estimateMinutes} 分钟` : '未估时';
    // v7.7: 时段用节点词表 DAY_SLOTS，不再用 energyLog 的 am/pm/eve
    const slot = n.slot ? ('🕐 ' + slotLabelOf(n.slot)) : '';
    const smartDots = ['s', 'm', 'a', 'r', 'tb'].map(k => {
      const v = ev[k] || 1;
      const colors = ['var(--err)', 'var(--warn)', 'var(--ok)'];
      return `<span class="smart-dot" style="background:${colors[v - 1]}" title="${['具体', '可衡量', '可达', '相关', '时限'][['s', 'm', 'a', 'r', 'tb'].indexOf(k)]}: ${v}/3"></span>`;
    }).join('');
    const item = document.createElement('div'); item.className = 'smart-item';
    item.innerHTML = `<div class="si-tt">
        <span class="dot" style="background:${category(n.im, n.ur).color}"></span>
        <b>${esc(n.text.slice(0, 30))}</b>
        ${ev.fromAI ? '<span class="ai-badge" title="AI 生成">🤖</span>' : ''}
      </div>
      <div class="si-meta">
        <span class="si-tag">📅 ${esc(dl)}</span>
        <span class="si-tag">⏳ ${esc(est)}</span>
        ${slot ? `<span class="si-tag">${slot}</span>` : ''}
        <span class="si-tag">重要 ${n.im} · 紧急 ${n.ur}</span>
        <span class="si-smart">${smartDots}</span>
      </div>
      <div class="si-gaps">⚠ ${ev.gaps.join('；')}</div>
      <div class="si-btns">
        <button class="${BTN.aiSm || 'gf-btn gf-btn--ai gf-btn--sm'}" data-ai-decomp="${n.id}" title="AI 智能拆解（需要 API Key）">🤖 AI 拆解</button>
        <details class="si-more"><summary>更多方式</summary>
          <button class="${BTN.sm || 'gf-btn gf-btn--sm gf-btn--ghost'}" data-smart="${n.id}" title="逐项问答补全，不联网">💬 对话拆解<span class="si-cost">逐项问答 · 本地</span></button>
          <button class="${BTN.sm || 'gf-btn gf-btn--sm gf-btn--ghost'}" data-decomp="${n.id}" title="按内置规则即时生成子任务">⚡ 一键拆解<span class="si-cost">规则引擎 · 即时</span></button>
        </details>
      </div>`;
    box.appendChild(item);
  });
  box.querySelectorAll('button[data-smart]').forEach(b => b.onclick = () => openSmart(b.dataset.smart));
  box.querySelectorAll('button[data-decomp]').forEach(b => b.onclick = () => { const id = b.dataset.decomp; quickDecompose(id); });
  box.querySelectorAll('button[data-ai-decomp]').forEach(b => b.onclick = () => { const id = b.dataset.aiDecomp; aiDecompose(id); });
}
function quickDecompose(id) {
  const n = byId(id); if (!n) return;
  const sugg = decomposeSuggestions(n);
  insertChildren(id, sugg);
}

/* ============ v7.4 AI 分析视图 ============ */
// AI 历史记录管理
const AI_HISTORY_KEY = 'goalflow.aiHistory';
function getAIHistory() {
  try {
    return JSON.parse(localStorage.getItem(AI_HISTORY_KEY) || '[]');
  } catch (e) { return []; }
}
function saveAIHistory(history) {
  try { localStorage.setItem(AI_HISTORY_KEY, JSON.stringify(history)); } catch (e) { }
}
function addAIHistoryEntry(entry) {
  const history = getAIHistory();
  history.unshift(entry); // 最新的在前
  if (history.length > 50) history.pop(); // 最多保留 50 条
  saveAIHistory(history);
}

function renderAIView() {
  // 加载 API Key
  const keyInput = document.getElementById('aiApiKey');
  if (keyInput) keyInput.value = getLLMKey() || '';
  const baseInput = document.getElementById('aiApiBase');
  if (baseInput) baseInput.value = getLLMBaseUrl() || '';
  const modelInput = document.getElementById('aiApiModel');
  if (modelInput) modelInput.value = getLLMModel() || '';

  // 加载 Skill Prompt
  const skillInput = document.getElementById('aiSkillPrompt');
  if (skillInput) {
    const customSkill = localStorage.getItem('goalflow.aiSkill') || AI_DECOMPOSE_SYSTEM;
    skillInput.value = customSkill;
  }

  // v8.29：枢纽条——Key / 历史 / SMART 弱项一眼可见（v8.6 拆掉页内分解后的「空页」修复）
  const hasKey = !!getLLMKey();
  const histN = getAIHistory().length;
  const weakAll = (state.nodes || []).filter(n => n.parentId && !smartEval(n).smart);
  const strip = document.getElementById('aiUsageStrip');
  if (strip) {
    strip.innerHTML =
      `<span class="ai-chip${hasKey ? ' ok' : ' warn'}" title="API 地址与 Key">${hasKey ? '🔑 API 已配置' : '⚠ 未配置 API'}</span>` +
      `<span class="ai-chip" title="本机 AI 分解历史">${histN ? `📜 ${histN} 次记录` : '📜 尚无记录'}</span>` +
      `<span class="ai-chip${weakAll.length ? ' warn' : ' ok'}" title="当前流不够 SMART 的目标数">${weakAll.length ? `🩺 ${weakAll.length} 个待补强` : '✅ SMART 全过'}</span>` +
      `<span class="ai-chip" title="分解入口在新建项目">入口：新建项目</span>`;
  }
  const btnNew = document.getElementById('aiOpenNewProject');
  if (btnNew && !btnNew._aiBound) {
    btnNew._aiBound = true;
    btnNew.onclick = () => openWorkflowMetaModal('create');
  }
  const btnSet = document.getElementById('aiOpenSettings');
  if (btnSet && !btnSet._aiBound) {
    btnSet._aiBound = true;
    btnSet.onclick = () => {
      const cfg = document.getElementById('panelAIConfigDetails');
      if (cfg) { cfg.open = true; cfg.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
      else openSettingsModal();
      const keyEl = document.getElementById('aiApiKey');
      if (keyEl) setTimeout(() => keyEl.focus(), 120);
    };
  }
  const btnSmart = document.getElementById('aiJumpSmart');
  if (btnSmart && !btnSmart._aiBound) {
    btnSmart._aiBound = true;
    btnSmart.onclick = () => {
      const p = document.getElementById('panelSMART');
      if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  }

  // 诊断前置：把最弱的 3 个目标直接推到分解入口旁
  const suggest = document.getElementById('aiSmartSuggest');
  if (suggest) {
    const weak = weakAll
      .map(n => ({ n, ev: smartEval(n) }))
      .sort((a, b) => b.ev.gaps.length - a.ev.gaps.length || b.n.im - a.n.im)
      .slice(0, 3);
    if (!weak.length) { suggest.replaceChildren(); suggest.style.display = 'none'; }
    else {
      suggest.style.display = '';
      suggest.innerHTML = `<div class="ai-suggest-h">🩺 体检发现 ${weakAll.length} 个目标不够 SMART，先拆这几个：</div>` +
        weak.map(({ n, ev }) => `<button type="button" class="ai-suggest-item" data-suggest="${n.id}" title="${esc(ev.gaps.join('；'))}">
          <span class="dot" style="background:${category(n.im, n.ur).color}"></span>
          <b>${esc(n.text.slice(0, 22))}${n.text.length > 22 ? '…' : ''}</b>
          <span class="ai-suggest-gap">缺 ${ev.gaps.length} 项</span>
          <span class="ai-suggest-go">🤖 拆解 →</span>
        </button>`).join('');
      suggest.querySelectorAll('[data-suggest]').forEach(b => b.onclick = () => aiDecompose(b.dataset.suggest));
    }
  }

  // 显示上下文信息
  const contextInfo = document.getElementById('aiContextInfo');
  if (contextInfo) {
    const c = capacitySettings();
    const wc = weekCap();
    const wf = workflowById(state.activeWorkflowId);
    // v7.6: 读取时间偏好
    const timePrefEl = document.getElementById('aiTimePreference');
    const timePrefMap = {
      '': '不限（AI 自动安排）',
      'morning': '上午（8:00-12:00）',
      'afternoon': '下午（13:00-18:00）',
      'evening': '晚上（19:00-22:00）',
      'weekday-only': '仅工作日',
      'weekend-only': '仅周末',
    };
    const timePref = timePrefEl ? timePrefMap[timePrefEl.value] || timePrefEl.value : '不限';
    const otherWfs = activeWorkflows().filter(w => w.id !== state.activeWorkflowId);
    const schedCtx = aiScheduleContext();
    const schedBlockCount = (schedCtx.match(/（\d+h?\d*\s*分?）\s/g) || []).length;
    const budgetText = (c.workdayHours > 0 || c.weekendHours > 0)
      ? `工作日 ${fmtHours(c.workdayHours * 60)}h/天 × 5 + 周末 ${fmtHours(c.weekendHours * 60)}h/天 × 2 = 每周${fmtHours(wc)}小时`
      : `每天约 ${fmtHours(dayCap())} 小时 = 每周${fmtHours(wc)}小时`;
    contextInfo.innerHTML = `
      <div class="ai-context-row">
        <span class="ai-context-label">当前项目</span>
        <span class="ai-context-value">${esc(wf ? wf.name : '未选择')}</span>
      </div>
      <div class="ai-context-row">
        <span class="ai-context-label">时间预算</span>
        <span class="ai-context-value">${budgetText}</span>
      </div>
      <div class="ai-context-row">
        <span class="ai-context-label">项目周期</span>
        <span class="ai-context-value">${wf && wf.startDate ? wf.startDate : '未设置'} ~ ${wf && wf.endDate ? wf.endDate : '未设置'}</span>
      </div>
      <div class="ai-context-row">
        <span class="ai-context-label">时间偏好</span>
        <span class="ai-context-value">${esc(timePref)}</span>
      </div>
      <div class="ai-context-row">
        <span class="ai-context-label">其他工作流</span>
        <span class="ai-context-value">${otherWfs.length} 个 · 已排 ${schedBlockCount} 个时间块（会一并发给 AI 避让）</span>
      </div>
      <details class="ai-ctx-sched">
        <summary>👁 查看将发给 AI 的排期上下文</summary>
        <pre>${esc(schedCtx)}</pre>
      </details>
    `;
  }

  // 渲染历史记录
  renderAIHistory();

  const resultBox = document.getElementById('aiDecomposeResult');
  if (resultBox && !resultBox.innerHTML) {
    resultBox.innerHTML = '<div class="hint">输入目标后点击"AI 分解目标"，系统会自动生成完整的任务树。</div>';
  }
}

let _aiHistoryExpanded = false;
function renderAIHistory() {
  const historyBox = document.getElementById('aiHistoryList');
  if (!historyBox) return;

  const history = getAIHistory();
  if (!history.length) {
    historyBox.innerHTML = '<div class="ai-history-empty">还没有 AI 使用记录。第一次分解目标后，记录会显示在这里。</div>';
    return;
  }

  const shown = _aiHistoryExpanded ? history : history.slice(0, 5);
  historyBox.innerHTML = shown.map((entry, idx) => {
    const date = new Date(entry.timestamp);
    const dateStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
    const statusIcon = entry.success ? '✅' : '❌';
    const taskCount = entry.taskCount || 0;

    return `<div class="ai-history-item" data-idx="${idx}">
      <div class="ai-history-head">
        <span class="ai-history-status">${statusIcon}</span>
        <span class="ai-history-date">${dateStr}</span>
        <span class="ai-history-project">${esc(entry.projectName || '未命名项目')}</span>
        <span class="ai-history-tasks">${taskCount} 个任务</span>
      </div>
      <div class="ai-history-goal">${esc(entry.goal.slice(0, 60))}${entry.goal.length > 60 ? '...' : ''}</div>
      ${!entry.success && entry.error ? `<div class="ai-history-err">❌ ${esc(String(entry.error).slice(0, 80))}</div>` : ''}
      <div class="ai-history-meta">
        <span>⏱ ${entry.timeBudget || '未设置'}</span>
        <span>📅 ${entry.projectPeriod || '未设置'}</span>
        ${entry.timePreference ? `<span>🕐 ${entry.timePreference}</span>` : ''}
        ${entry.via === 'create' ? `<span>🌱 新建项目时分解</span>` : ''}
      </div>
      <div class="ai-history-actions">
        <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" data-view-history="${idx}">👁 查看</button>
        <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" data-reuse-history="${idx}">♻ 复用</button>
        <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" data-delete-history="${idx}">🗑 删除</button>
      </div>
    </div>`;
  }).join('');

  if (history.length > 5) {
    const more = document.createElement('button');
    more.type = 'button'; more.className = 'gf-btn gf-btn--sm gf-btn--ghost ai-history-more';
    more.textContent = _aiHistoryExpanded ? '▴ 收起' : `▾ 展开全部 ${history.length} 条`;
    more.onclick = () => { _aiHistoryExpanded = !_aiHistoryExpanded; renderAIHistory(); };
    historyBox.appendChild(more);
  }

  // 绑定事件
  historyBox.querySelectorAll('[data-view-history]').forEach(btn => {
    btn.onclick = () => viewHistoryDetail(parseInt(btn.dataset.viewHistory));
  });
  historyBox.querySelectorAll('[data-reuse-history]').forEach(btn => {
    btn.onclick = () => reuseHistoryEntry(parseInt(btn.dataset.reuseHistory));
  });
  historyBox.querySelectorAll('[data-delete-history]').forEach(btn => {
    btn.onclick = () => deleteHistoryEntry(parseInt(btn.dataset.deleteHistory));
  });
}

function viewHistoryDetail(idx) {
  const history = getAIHistory();
  const entry = history[idx];
  if (!entry) return;
  if (!document.getElementById('smartModal')) return;

  const date = new Date(entry.timestamp);
  const dateStr = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;

  const body = `
      <div class="guide-section">
        <h4>🎯 目标描述</h4>
        <div class="guide-target">${esc(entry.goal)}</div>
      </div>
      <div class="guide-section">
        <h4>📋 项目信息</h4>
        <div class="ai-history-detail-row">
          <span>项目名称</span>
          <b>${esc(entry.projectName || '未命名')}</b>
        </div>
        <div class="ai-history-detail-row">
          <span>项目周期</span>
          <b>${esc(entry.projectPeriod || '未设置')}</b>
        </div>
        <div class="ai-history-detail-row">
          <span>时间预算</span>
          <b>${esc(entry.timeBudget || '未设置')}</b>
        </div>
        ${entry.timePreference ? `<div class="ai-history-detail-row">
          <span>时间偏好</span>
          <b>${esc(entry.timePreference)}</b>
        </div>` : ''}
      </div>
      <div class="guide-section">
        <h4>🤖 AI 返回</h4>
        <div class="ai-history-detail-row">
          <span>状态</span>
          <b>${entry.success ? '✅ 成功' : '❌ 失败'}</b>
        </div>
        <div class="ai-history-detail-row">
          <span>任务数量</span>
          <b>${entry.taskCount || 0} 个</b>
        </div>
        ${entry.error ? `<div class="ai-history-detail-row error"><span>错误信息</span><b>${esc(entry.error)}</b></div>` : ''}
        ${entry.rawSnippet ? `<details class="ai-history-raw"><summary>🔍 AI 原始返回片段（诊断用）</summary><pre>${esc(entry.rawSnippet)}</pre></details>` : ''}
      </div>
      ${entry.tasks && entry.tasks.length ? `<div class="guide-section">
        <h4>📝 生成的任务</h4>
        <div class="ai-history-tasks-list">
          ${entry.tasks.map((t, i) => `<div class="ai-history-task-item">
            <span class="task-idx">${i + 1}.</span>
            <span class="task-text">${esc(t.text)}</span>
            <span class="task-meta">重要${t.im} · 紧急${t.ur} · ${t.estimate || '?'}分钟${t.date ? ' · ' + esc(t.date) : ''}${t.start ? ' ' + esc(t.start) : ''}${t.everyday ? ' · 每日' : ''}</span>
          </div>`).join('')}
        </div>
      </div>` : ''}`;
  const html = buildModalHtml({
    icon: '📜',
    title: 'AI 分解详情',
    sub: dateStr,
    closeId: 'historyDetailClose',
    bodyClass: 'guide-body',
    body,
    buttons: [{ id: 'historyDetailDone', label: '关闭', primary: true }],
  });
  const api = openModalMask('smartModal', html, { closeId: 'historyDetailClose' });
  if (!api) return;
  api.overlay.querySelector('#historyDetailDone').onclick = api.close;
}

function reuseHistoryEntry(idx) {
  const history = getAIHistory();
  const entry = history[idx];
  if (!entry) return;

  // v8.6：AI 视图的分解模块已移除——有输入框则填充（旧布局），没有则复制到剪贴板，新建项目时粘贴
  const input = document.getElementById('aiGoalInput');
  if (input) {
    input.value = entry.goal;
    input.focus();
    showToast('♻ 已复用历史记录的目标描述');
    return;
  }
  try { navigator.clipboard.writeText(entry.goal); } catch (e) { }
  showToast('♻ 目标描述已复制——「新建项目」时粘贴到目标描述即可再次分解');
}

function deleteHistoryEntry(idx) {
  const history = getAIHistory();
  const entry = history[idx];
  if (!entry) return;
  history.splice(idx, 1);
  saveAIHistory(history);
  renderAIHistory();
  showUndoToast('🗑 已删除历史记录', () => {
    const h = getAIHistory();
    h.splice(Math.min(idx, h.length), 0, entry);
    saveAIHistory(h);
    renderAIHistory();
  });
}

function initAIDecomposeHandlers() {
  const btnDecompose = document.getElementById('btnAIDecompose');
  const btnClear = document.getElementById('btnAIClear');
  const input = document.getElementById('aiGoalInput');
  const resultBox = document.getElementById('aiDecomposeResult');
  const keyInput = document.getElementById('aiApiKey');
  const baseInput = document.getElementById('aiApiBase');
  const modelInput = document.getElementById('aiApiModel');
  const btnToggleKey = document.getElementById('btnToggleKey');
  const skillInput = document.getElementById('aiSkillPrompt');
  const btnEditSkill = document.getElementById('btnEditSkill');
  const btnResetSkill = document.getElementById('btnResetSkill');

  // API Key 显示/隐藏
  if (btnToggleKey && keyInput) {
    btnToggleKey.onclick = () => {
      keyInput.type = keyInput.type === 'password' ? 'text' : 'password';
      btnToggleKey.textContent = keyInput.type === 'password' ? '👁' : '🙈';
    };
  }

  // API Key 自动保存
  if (keyInput) {
    keyInput.onchange = () => {
      const key = keyInput.value.trim();
      persistLLMConfig({ key });
      showToast(key ? '✅ API Key 已保存' : '🗑 API Key 已清除');
    };
  }
  if (baseInput) {
    baseInput.onchange = () => {
      const base = baseInput.value.trim();
      persistLLMConfig({ base });
      showToast(base ? '✅ API 地址已保存' : '🗑 已恢复默认 DeepSeek 地址');
    };
  }
  if (modelInput) {
    modelInput.onchange = () => {
      const model = modelInput.value.trim();
      persistLLMConfig({ model });
      if (!model) modelInput.value = getLLMModel();
      showToast(model ? '✅ 模型已保存' : '🗑 已恢复默认模型');
    };
  }

  // Skill Prompt 编辑
  if (btnEditSkill && skillInput) {
    btnEditSkill.onclick = () => {
      if (skillInput.readOnly) {
        skillInput.readOnly = false;
        skillInput.focus();
        btnEditSkill.textContent = '💾 保存';
        btnEditSkill.title = '保存修改';
      } else {
        const newSkill = skillInput.value.trim();
        if (newSkill) {
          try { localStorage.setItem('goalflow.aiSkill', newSkill); } catch (e) { }
          showToast('✅ Skill 已保存');
        }
        skillInput.readOnly = true;
        btnEditSkill.textContent = '✎ 编辑';
        btnEditSkill.title = '编辑 Skill';
      }
    };
  }

  // Skill Prompt 重置
  if (btnResetSkill && skillInput) {
    btnResetSkill.onclick = async () => {
      const ok = await confirmModal({
        icon: '↺', title: '恢复默认 Skill', okText: '恢复',
        text: '确定要恢复默认的 Skill Prompt 吗？',
      });
      if (!ok) return;
      skillInput.value = AI_DECOMPOSE_SYSTEM;
      try { localStorage.removeItem('goalflow.aiSkill'); } catch (e) { }
      showToast('↺ 已恢复默认 Skill');
    };
  }

  if (btnDecompose) {
    btnDecompose.onclick = async () => {
      // 点分解前兜底同步输入框当前值，防止刚填完未失焦/自动填充漏触发 onchange
      if (keyInput || baseInput || modelInput) {
        persistLLMConfig({
          key: keyInput ? keyInput.value.trim() : undefined,
          base: baseInput ? baseInput.value.trim() : undefined,
          model: modelInput ? modelInput.value.trim() : undefined,
        });
      }
      const goal = input.value.trim();
      if (!goal) { showToast('✏️ 请先输入目标描述'); input.focus(); return; }
      const c = capacitySettings();
      const wc = weekCap();
      const wf = workflowById(state.activeWorkflowId);
      const timePrefEl = document.getElementById('aiTimePreference');
      const timePref = timePrefEl ? timePrefEl.value : '';
      const timePrefMap = {
        morning: '上午（8:00-12:00）',
        afternoon: '下午（13:00-18:00）',
        evening: '晚上（19:00-22:00）',
        'weekday-only': '仅工作日',
        'weekend-only': '仅周末',
      };
      const timePrefText = timePref ? timePrefMap[timePref] || timePref : '不限（AI 自动安排）';
      let skill = AI_DECOMPOSE_SYSTEM;
      try { skill = localStorage.getItem('goalflow.aiSkill') || skill; } catch (e) { }
      await autoDecomposeGoal(goal, {
        name: wf ? wf.name : 'AI 分解目标',
        startDate: wf && wf.startDate,
        endDate: wf && wf.endDate,
      }, {
        via: 'ai-view',
        skill,
        timePrefText,
        timePreference: timePrefText,
        timeBudget: `工作日 ${c.workdayHours || 0}h/天 × 5 + 周末 ${c.weekendHours || 0}h/天 × 2 = 每周${fmtHours(wc)}小时`,
        resultBox,
      });
    };
  }

  if (btnClear) {
    btnClear.onclick = () => {
      input.value = '';
      resultBox.innerHTML = '<div class="hint">输入目标后点击"AI 分解目标"，系统会自动生成完整的任务树。</div>';
    };
  }
}

/* ============ 插入子任务 ============ */
function insertChildren(pid, texts, wfId = state.activeWorkflowId, micro = false) {
  const wf = workflowById(wfId);
  const parent = nodeInWorkflow(wfId, pid);
  if (!parent || wf.archived) { showToast('任务或所属项目已不可用'); return false; }
  const nodes = wf.nodes;
  const idx = nodes.indexOf(parent);
  let maxId = nodes.reduce((m, n) => Math.max(m, +(n.id || 'n0').slice(1) || 0), 0);
  const newNodes = texts.map(t => {
    const node = newNode({ id: 'n' + (++maxId), text: t, im: Math.min(5, parent.im), ur: Math.min(5, parent.ur), parentId: pid, scale: parent.scale, source: 'insert' });
    applySuggestions(node, t);
    node.scale = micro ? 'day' : parent.scale;
    if (micro) { node.ur = Math.max(node.ur, 4); if (!node.slot) node.slot = 'h1'; }
    return node;
  });
  nodes.splice(idx + 1, 0, ...newNodes);
  if (!save()) { nodes.splice(idx + 1, newNodes.length); return false; }
  recomputeSchedule(nodes);
  afterChange();
  if (wfId === state.activeWorkflowId) warnIfOverCapacity(`「${parent.text.slice(0, 18)}」新增的 ${newNodes.length} 个子任务`);
  return true;
}
function applyEnriched(id, text) {
  const n = byId(id); if (!n) return;
  n.text = text; applySuggestions(n, text); n.scale = inferScale(text, n.deadlineDate, n.daysLeft, n._children.length > 0);
  recomputeSchedule(state.nodes); save(); afterChange();
}

/* ============ SMART 对话弹窗 ============ */
function openSmart(id) {
  const n = byId(id); if (!n) return;
  const overlay = document.getElementById('smartModal');
  const ev = smartEval(n);
  const qs = smartQuestions(n);
  const answers = new Array(qs.length).fill('');
  let qIndex = 0;
  const conv = []; // {role:'ai'|'me', text, qIndex}
  conv.push({ role: 'ai', text: `我看了「${n.text}」，它目前还不够 SMART：<br>${ev.gaps.map(g => '· ' + g).join('<br>')}<br>我来帮你一项项补齐。`, qIndex: 0 });
  conv.push({ role: 'ai', text: qs[0], qIndex: 0 });

  function scoreDots(v) {
    const g = COLORS.gradSmartDot || [COLORS.goldSoft || 'var(--gold-soft)', COLORS.svgGlow || 'var(--accent)'];
    let s = ''; for (let i = 1; i <= 3; i++) s += `<i style="background:${i <= v ? `linear-gradient(135deg,${g[0]},${g[1]})` : svgDimDotInactive()}"></i>`; return s;
  }
  function render() {
    const mask = document.getElementById('smartModal');
    const ss = ['s', 'm', 'a', 'r', 't'].map((k, i) => {
      const keys = ['具体 S', '可衡量 M', '可达 A', '相关 R', '有期限 T']; const val = ev[['s', 'm', 'a', 'r', 't'][i]] || 1;
      return `<div class="ss"><div class="ss-k">${keys[i]}</div><div class="ss-dots">${scoreDots(val)}</div></div>`;
    }).join('');
    const chatHtml = conv.map(m => {
      if (m.role === 'ai') {
        const tag = (m.qIndex != null && m.text === qs[m.qIndex]) ? `<div class="qtag">助手提问 ${m.qIndex + 1}/${qs.length}</div>` : '';
        return `<div class="bub ai">${tag}${m.text}</div>`;
      }
      return `<div class="bub me">${esc(m.text)}</div>`;
    }).join('');
    const assembled = answers.filter(a => a.trim()).length ? buildAssembled(n, qs, answers) : '';
    const assembledHtml = assembled ? `<div class="assembled">📌 补充后的目标：<br>${esc(assembled)}</div>` : '';
    mask.innerHTML =`
      <div class="modal">
        <div class="modal-head">
          <div class="mh-ic">🤖</div>
          <div><div class="mh-tt">SMART 对话拆解</div><div class="mh-sub">${esc(n.text)}</div></div>
          <button type="button" class="mh-x" id="mClose" aria-label="关闭">×</button>
        </div>
        <div class="smartscores">${ss}</div>
        <div class="chat" id="chatBox">${chatHtml}</div>
        <div class="chat-input">
          <input id="chatIn" placeholder="回答助手的问题，或补充任何信息…" ${qIndex >= qs.length ? 'disabled' : ''}>
          <button class="${BTN.primarySm || 'gf-btn gf-btn--primary gf-btn--sm'}" id="chatSend" ${qIndex >= qs.length ? 'disabled' : ''}>${qIndex >= qs.length ? '已问完' : '回答'}</button>
        </div>
        <div class="modal-foot">
          <button class="${BTN.ghost || 'gf-btn gf-btn--ghost'}" id="mCancel">关闭</button>
          <button id="mDecomp">⚡ 一键拆成子任务</button>
          <button class="${BTN.ai || 'gf-btn gf-btn--ai'}" id="mAI">✨ AI 深度拆解${getLLMKey() ? '(已连密钥)' : '(需密钥)'}</button>
          <button class="${BTN.primary || 'gf-btn gf-btn--primary'}" id="mApply" ${assembled ? '' : 'disabled'}>采用补充并替换</button>
        </div>
        ${assembledHtml ? `<div style="padding:0 20px 14px">${assembledHtml}</div>` : ''}
      </div>`;
    document.getElementById('mClose').onclick = closeSmart;
    document.getElementById('mCancel').onclick = closeSmart;
    document.getElementById('mApply').onclick = () => { if (assembled) applyEnriched(id, assembled); closeSmart(); };
    document.getElementById('mDecomp').onclick = () => { const sugg = decomposeSuggestions(n); insertChildren(id, sugg); closeSmart(); };
    document.getElementById('mAI').onclick = () => aiSmartChatDecompose(id, n);
    const send = () => {
      const inp = document.getElementById('chatIn'); const v = inp.value.trim(); if (!v) return;
      if (qIndex < qs.length) answers[qIndex] = v;
      conv.push({ role: 'me', text: v });
      qIndex++;
      if (qIndex < qs.length) { conv.push({ role: 'ai', text: qs[qIndex], qIndex }); }
      else { conv.push({ role: 'ai', text: '信息已收集齐全 ✅ 下方「补充后的目标」是我帮你整合的版本，可以「采用并替换」，或「一键拆成子任务」付诸行动。' }); }
      render();
      const cb = document.getElementById('chatBox'); if (cb) cb.scrollTop = cb.scrollHeight;
    };
    document.getElementById('chatSend').onclick = send;
    document.getElementById('chatIn').addEventListener('keydown', e => { submitOnEnter(e, send); });
    const cb = document.getElementById('chatBox'); if (cb) cb.scrollTop = cb.scrollHeight;
  }
  render();
  overlay.classList.add('show');
}
function buildAssembled(n, qs, answers) {
  const parts = [n.text];
  answers.forEach((a, i) => { if (a.trim()) { const tag = qs[i].slice(0, 2); parts.push((i === 0 ? '指标:' : i === 1 ? '期限:' : i === 2 ? '步骤:' : '补充:') + a.trim()); } });
  return parts.join(' ｜ ');
}
function closeSmart() { document.getElementById('smartModal').classList.remove('show'); document.getElementById('smartModal').replaceChildren(); }
async function aiSmartChatDecompose(id, n) {
  const box = document.getElementById('chatBox'); if (!box) return;
  const typing = document.createElement('div'); typing.className = 'typing'; typing.textContent = 'AI 正在深度拆解…'; box.appendChild(typing); box.scrollTop = box.scrollHeight;
  const sys = '你是一个目标拆解助手。用户会给你一个目标。请把它拆解成 3 个具体、可衡量、有 owner 感的小步骤，每步一行，以「1. 」开头，不要解释。';
  const out = await callLLM(sys, '目标：' + n.text + (n.deadline ? ' 期限：' + n.deadline : ''));
  typing.remove();
  if (!out) { const t = document.createElement('div'); t.className = 'bub ai'; t.textContent = '未检测到 DeepSeek 密钥或调用失败，已自动改用内置规则引擎拆解。'; box.appendChild(t); box.scrollTop = box.scrollHeight; const sugg = decomposeSuggestions(n); insertChildren(id, sugg); return; }
  const lines = out.split(/\n+/).map(s => s.replace(/^\d+\.\s*/, '').trim()).filter(Boolean).slice(0, 3);
  const sugg = lines.length ? lines : decomposeSuggestions(n);
  const t = document.createElement('div'); t.className = 'bub ai'; t.textContent = '✨ AI 拆解建议（已插入为子任务）：\n' + sugg.join('；'); box.appendChild(t); box.scrollTop = box.scrollHeight;
  insertChildren(id, sugg);
  closeSmart();
}

/* ============ 持久化 ============ */
let _bakAt = 0;
let _lastMetaJson = null;
let _treeWriteKey = LS_WORKFLOWS, _metaWriteKey = LS_META;
let _preservedStorage = new WeakMap();
let _rawStoredRows = new WeakMap();
let _savedMetaData = {};
let _storageIssues = [];
let _protectedStorageKeys = new Set();
let _readStorageValues = new Map();
let _savedTreeRefs = null;
let _loadedTreeEnvelope = null;
const STORED_ROW = Symbol('原始异常记录');
const STORAGE_GLOBAL_CAP = new Set(['globalWorkdayHours', 'globalWeekendHours', 'globalWorkdayWins', 'globalWeekendWins', 'hoursPerDay', 'daysPerWeek', 'workdayHours', 'weekendHours']);
const storedObject = x => !!x && typeof x === 'object' && !Array.isArray(x) && !(x instanceof Date);
const storedSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const emptyStored = x => x == null || x === '';
const validStoredId = x => typeof x === 'string' && !!x.trim() && x.trim() === x && !/[|\x00-\x1f]/.test(x) && !(x in Object.prototype) && x !== 'prototype';
const validStoredTime = x => typeof x === 'string' && /^(?:[01]?\d|2[0-3]):[0-5]\d$/.test(x);
function validStoredDate(x) {
  if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
  const d = new Date(x + 'T00:00:00Z');
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === x;
}
function validStoredStamp(x) {
  if (x instanceof Date) return Number.isFinite(+x);
  if (typeof x === 'number') return Number.isFinite(+new Date(x));
  if (typeof x !== 'string' || !validStoredDate(x.slice(0, 10))) return false;
  if (x.length === 10) return true;
  return /^T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d)?$/.test(x.slice(10)) && Number.isFinite(+new Date(x));
}
function storageIssue(list, path, reason, owner, key, repair) {
  list.push({ path, reason, owner, key, repair,
    fingerprint: JSON.stringify([path, reason, owner && owner[key]]) });
}
function storageIssueText(issues) {
  return issues.slice(0, 3).map(i => i.path + '：' + i.reason).join('；') + (issues.length > 3 ? `（共 ${issues.length} 项）` : '');
}
function reportStoredIssues(source, issues) {
  if (!issues.length) return;
  _storageIssues.push(...issues.map(i => ({ source, path: i.path, reason: i.reason })));
  const message = '「' + source + '」发现存档异常：' + storageIssueText(issues) + '。原始异常记录未清理。';
  console.warn('[GoalFlow] ' + message);
  showToast(message, 8500);
}
function inspectStoredTree(data, mirror) {
  const issues = [];
  const issue = (...args) => storageIssue(issues, ...args);
  if (!storedObject(data) || !Array.isArray(data.workflows)) {
    issue('workflows', '应为项目数组');
    return issues;
  }
  if (!data.workflows.length) {
    if (data.activeWorkflowId !== null) issue('activeWorkflowId', '空项目列表必须明确指定 null');
    if ((mirror || Object.prototype.hasOwnProperty.call(data, 'nodes')) && (!Array.isArray(data.nodes) || data.nodes.length)) {
      issue('nodes', '空项目列表的节点镜像必须为空数组');
    }
    return issues;
  }
  const ids = new Set();
  const freshId = (rows, base) => {
    let id = base;
    while (rows.some(r => r && r.id === id)) id += '_';
    return id;
  };
  data.workflows.forEach((w, wi) => {
    const path = `workflows[${wi}]`;
    if (!storedObject(w)) {
      issue(path, '项目记录应为对象', data.workflows, wi, { id: freshId(data.workflows, 'stored_wf_' + wi), name: '旧档异常项目', nodes: [] });
      return;
    }
    if (!validStoredId(w.id) || ids.has(w.id)) {
      issue(path + '.id', ids.has(w.id) ? '重复项目 ID' : '无效项目 ID', w, 'id', freshId(data.workflows, 'stored_wf_' + wi));
    } else ids.add(w.id);
    for (const k of ['startDate', 'endDate']) if (!emptyStored(w[k]) && !validStoredDate(w[k])) issue(path + '.' + k, '无效日期', w, k, '');
    if (!emptyStored(w.archivedAt) && !validStoredStamp(w.archivedAt)) issue(path + '.archivedAt', '无效日期时间', w, 'archivedAt', null);
    if (!Array.isArray(w.nodes)) { issue(path + '.nodes', '节点应为数组', w, 'nodes', []); return; }
    const byId = new Map(), titles = new Map();
    w.nodes.forEach((n, ni) => {
      const np = `${path}.nodes[${ni}]`;
      if (!storedObject(n)) {
        issue(np, '节点记录应为对象', w.nodes, ni, { id: freshId(w.nodes, 'stored_node_' + ni), text: '旧档异常节点' });
        return;
      }
      titles.set(n, np);
      if (typeof n.text !== 'string') issue(np + '.text', '节点名称应为文本', n, 'text', '');
      if (!validStoredId(n.id) || byId.has(n.id)) {
        issue(np + '.id', byId.has(n.id) ? '重复节点 ID' : '无效节点 ID', n, 'id', freshId(w.nodes, 'stored_node_' + ni));
      } else byId.set(n.id, n);
      for (const k of ['timeDk', 'timeLockDk', 'lastRecDone', 'followUp', '_remindOff', 'deadlineAnchor']) {
        if (!emptyStored(n[k]) && !validStoredDate(n[k])) issue(np + '.' + k, '无效日期', n, k, '');
      }
      if (!emptyStored(n.time) && !validStoredTime(n.time)) issue(np + '.time', '无效时间', n, 'time', '');
      if (!emptyStored(n.planDate)) {
        const parts = typeof n.planDate === 'string' ? n.planDate.split('T') : [];
        if (!validStoredDate(parts[0]) || parts.length > 2 || (parts.length === 2 && !validStoredTime(parts[1]))) {
          issue(np + '.planDate', '无效排期日期或时间', n, 'planDate', '');
        }
      }
      for (const k of ['deadlineDate', 'doneAt', 'touchedAt', 'createdAt', 'remindAt', 'followUpAt', 'confAt']) {
        const stamp = k === 'deadlineDate' && storedObject(n[k]) ? n[k].date : n[k];
        if (!emptyStored(n[k]) && !validStoredStamp(stamp)) issue(np + '.' + k, '无效日期时间', n, k, null);
      }
    });
    const visited = new Set();
    titles.forEach((np, n) => {
      if (!emptyStored(n.parentId) && !byId.has(n.parentId)) {
        issue(np + '.parentId', '父节点不存在', n, 'parentId', null);
      }
      if (visited.has(n)) return;
      const chain = new Set();
      let cur = n;
      while (cur && !visited.has(cur) && !chain.has(cur)) {
        chain.add(cur);
        const next = byId.get(cur.parentId);
        if (chain.has(next)) { issue(titles.get(cur) + '.parentId', '父节点成环', cur, 'parentId', null); break; }
        cur = next;
      }
      chain.forEach(item => visited.add(item));
    });
    for (const k of ['topId', 'topPin']) {
      if (!emptyStored(w[k]) && !byId.has(w[k])) issue(path + '.' + k, '引用的节点不存在', w, k, null);
    }
  });
  if (!emptyStored(data.activeWorkflowId) && !ids.has(data.activeWorkflowId)) {
    issue('activeWorkflowId', '活动项目不存在', data, 'activeWorkflowId', null);
  } else if (mirror && emptyStored(data.activeWorkflowId)) {
    issue('activeWorkflowId', '完整备份缺少活动项目 ID');
  }
  if (mirror || Object.prototype.hasOwnProperty.call(data, 'nodes')) {
    const active = data.workflows.find(w => storedObject(w) && w.id === data.activeWorkflowId);
    const canonical = x => Array.isArray(x) ? x.map(n => storedObject(n) ? Object.fromEntries(Object.keys(n).sort().map(k => [k, n[k]])) : n) : x;
    if (!Array.isArray(data.nodes) || !active || !storedSame(canonical(data.nodes), canonical(active.nodes))) {
      issue('nodes', '活动项目的节点镜像与主树不一致');
    }
  }
  return issues;
}
function storedTreeRefs(workflows) {
  const wfIds = new Set(), nodes = new Set(), unqualified = new Set();
  (workflows || []).forEach(w => {
    wfIds.add(w.id);
    (w.nodes || []).forEach(n => { nodes.add(w.id + '|' + n.id); unqualified.add(n.id); });
  });
  return { wfIds, nodes, unqualified };
}
function inspectStoredMeta(m, refs, dk = dateKey()) {
  const issues = [];
  const issue = (...args) => storageIssue(issues, ...args);
  if (!storedObject(m)) { issue('meta', '应为对象'); return issues; }
  const dateMap = ['todayListPins', 'todaySkips', 'weekPlans', 'executionLog', 'scoreLog', 'dailyCompletions', 'energyLog', 'dayNotes', 'goodThings', 'morningPlans'];
  const objectMap = [...dateMap, 'habitStreaks', 'habitAnchorFired', 'alarmFired', 'planShare', 'capacity', 'prefs', 'ritual', 'profile', 'wfExpanded', 'eveningDispo'];
  for (const k of objectMap) {
    if (m[k] != null && !storedObject(m[k])) issue('meta.' + k, '应为对象', m, k, {});
    if (dateMap.includes(k) && storedObject(m[k])) {
      for (const d of Object.keys(m[k])) if (!validStoredDate(d)) issue('meta.' + k + '.' + d, '无效日期键', m[k], d);
    }
  }
  for (const k of ['inbox', 'pendingActions', 'weekReviews', 'monthReviews', 'quarterReviews']) {
    if (m[k] != null && !Array.isArray(m[k])) issue('meta.' + k, '应为数组', m, k, []);
  }
  const nodeRef = (p, r, owner, key, allowUnqualified) => {
    if (!storedObject(r) || !validStoredId(r.nodeId) ||
      !(r.wfId ? refs.nodes.has(r.wfId + '|' + r.nodeId) : allowUnqualified && refs.unqualified.has(r.nodeId))) {
      issue(p, '活动引用的项目或节点不存在', owner, key);
    }
  };
  if (!emptyStored(m.lastTodayDk) && !validStoredDate(m.lastTodayDk)) issue('meta.lastTodayDk', '无效日期', m, 'lastTodayDk', '');
  if (m.tomorrowMit != null) {
    if (!storedObject(m.tomorrowMit) || !validStoredDate(m.tomorrowMit.forDate)) issue('meta.tomorrowMit.forDate', '无效日期', m, 'tomorrowMit', null);
    else if (m.tomorrowMit.forDate >= dk) nodeRef('meta.tomorrowMit', m.tomorrowMit, m, 'tomorrowMit', false);
  }
  for (const k of ['todayListPins', 'todaySkips']) {
    const list = m[k]?.[dk];
    if (list != null && !Array.isArray(list)) issue(`meta.${k}.${dk}`, '应为数组', m[k], dk, []);
    if (Array.isArray(list)) list.forEach((value, i) => {
      if (!refs.nodes.has(value)) issue(`meta.${k}.${dk}[${String(value)}]`, '活动引用的节点不存在', list, i);
    });
  }
  const thisWeek = weekKey(new Date(dk + 'T12:00:00'));
  Object.entries(m.weekPlans || {}).forEach(([wk, plan]) => {
    if (wk < thisWeek || !validStoredDate(wk)) return;
    const rocks = plan?.rocks;
    if (rocks != null && !Array.isArray(rocks)) issue(`meta.weekPlans.${wk}.rocks`, '应为数组', plan, 'rocks', []);
    if (Array.isArray(rocks)) rocks.forEach((r, i) => nodeRef(`meta.weekPlans.${wk}.rocks[${r?.wfId || ''}|${r?.nodeId || ''}]`, r, rocks, i, true));
  });
  for (const [k, pred] of [['pendingActions', a => a?.status === 'pending'], ['inbox', a => a?.status === 'inbox' || a?.status === 'someday']]) {
    if (Array.isArray(m[k])) m[k].forEach((a, i) => {
      if (!storedObject(a)) { issue(`meta.${k}[${i}]`, '记录应为对象', m[k], i, { id: 'stored_' + i, status: 'invalid' }); return; }
      if (pred(a) && k === 'pendingActions' && a.sourceNodeId) {
        nodeRef(`meta.${k}[${a.id || i}].sourceNodeId`, { wfId: a.wfId, nodeId: a.sourceNodeId }, m[k], i, false);
      } else if (pred(a) && a.wfId && !refs.wfIds.has(a.wfId)) {
        issue(`meta.${k}[${a.id || i}].wfId`, '活动引用的项目不存在', a, 'wfId');
      }
      for (const key of ['remindAt', 'snoozeUntil', 'createdAt', 'deadlineDate', 'clarifiedAt']) {
        if (!emptyStored(a[key]) && !validStoredStamp(a[key])) issue(`meta.${k}[${a.id || i}].${key}`, '无效日期时间', a, key, null);
      }
      if (!emptyStored(a.planTime) && !validStoredTime(a.planTime)) issue(`meta.${k}[${a.id || i}].planTime`, '无效时间', a, 'planTime', '');
    });
  }
  for (const k of ['planShare', 'capacity', 'wfExpanded']) {
    if (!storedObject(m[k])) continue;
    for (const id of Object.keys(m[k])) {
      if ((k !== 'capacity' || !STORAGE_GLOBAL_CAP.has(id)) && !refs.wfIds.has(id)) {
        issue(`meta.${k}.${id}`, '活动引用的项目不存在', m[k], id);
      }
    }
  }
  const order = m.prefs?.todayWfOrder;
  if (Array.isArray(order)) order.forEach((id, i) => {
    if (!refs.wfIds.has(id)) issue(`meta.prefs.todayWfOrder[${id}]`, '活动引用的项目不存在', order, i);
  });
  for (const key of Object.keys(m.habitAnchorFired || {})) {
    if (key.startsWith(dk + '|') && !refs.nodes.has(key.slice(11))) issue(`meta.habitAnchorFired.${key}`, '活动引用的节点不存在', m.habitAnchorFired, key);
  }
  for (const k of ['morning', 'evening']) {
    if (!emptyStored(m.ritual?.[k]) && !validStoredTime(m.ritual[k])) issue(`meta.ritual.${k}`, '无效时间', m.ritual, k, '');
  }
  const windows = (rows, p) => {
    if (!Array.isArray(rows)) return;
    rows.forEach((row, i) => {
      if (row && !emptyStored(row.start) && !validStoredTime(row.start)) issue(`${p}[${i}].start`, '无效时间', row, 'start', '');
    });
  };
  if (storedObject(m.capacity)) {
    for (const k of ['globalWorkdayWins', 'globalWeekendWins']) windows(m.capacity[k], 'meta.capacity.' + k);
    for (const [id, cap] of Object.entries(m.capacity)) {
      if (STORAGE_GLOBAL_CAP.has(id) || !storedObject(cap)) continue;
      windows(cap.wins, `meta.capacity.${id}.wins`);
      for (const k of ['winStart', 'winEnd']) {
        if (!emptyStored(cap[k]) && !validStoredTime(cap[k]) && !(k === 'winEnd' && cap[k] === '24:00')) {
          issue(`meta.capacity.${id}.${k}`, '无效时间', cap, k, '');
        }
      }
    }
  }
  return issues;
}
/* 旧档投影只为运行时安全；序列化时把异常字段/记录叠回原位。 */
function projectStoredIssues(issues) {
  issues.forEach(({ owner, key, repair }) => {
    if (!owner || repair === undefined) return;
    if (Array.isArray(owner) && storedObject(repair)) {
      _preservedStorage.set(repair, new Map([[STORED_ROW, owner[key]]]));
      owner[key] = repair;
      return;
    }
    const fields = _preservedStorage.get(owner) || new Map();
    if (!fields.has(key)) fields.set(key, owner[key]);
    _preservedStorage.set(owner, fields);
    owner[key] = repair;
  });
}
function restoreStoredFields(source, output) {
  const fields = _preservedStorage.get(source);
  if (fields?.has(STORED_ROW)) return fields.get(STORED_ROW);
  if (fields) fields.forEach((value, key) => { output[key] = value; });
  return output;
}
function preserveStoredRow(source, output, keepNodes = false) {
  const saved = _rawStoredRows.get(source);
  if (!saved) return output;
  const row = { ...saved.raw };
  for (const [k, value] of Object.entries(output)) {
    if ((keepNodes && k === 'nodes') || !storedSame(value, saved.baseline[k])) row[k] = value;
  }
  return row;
}
function stringifyStoredMeta() {
  return JSON.stringify(state.meta || {}, (_, obj) => {
    if (!obj || !_preservedStorage.has(obj)) return obj;
    return restoreStoredFields(obj, Array.isArray(obj) ? obj.slice() : { ...obj });
  });
}
// 只暂存这次操作拥有的字段，保留未触及的对象、旧档异常记录和对象身份。
function captureFields(owner, keys) {
  const before = keys.map(key => [key, Object.prototype.hasOwnProperty.call(owner, key), owner[key]]);
  return () => before.forEach(([key, present, value]) => {
    if (present) owner[key] = value;
    else delete owner[key];
  });
}
function assertStorageCurrent() {
  for (const key of new Set([LS_WORKFLOWS, LS_META, _treeWriteKey, _metaWriteKey])) {
    if (_readStorageValues.has(key) && localStorage.getItem(key) !== _readStorageValues.get(key)) {
      throw Error('其他标签页已更改本机数据，本页未覆盖它。请刷新后重试。');
    }
  }
}
function storageWriteBatch(entries) {
  const written = [];
  try {
    for (const [key, value] of entries) {
      if (_protectedStorageKeys.has(key)) throw Error('不能覆盖异常存档：' + key);
      const previous = localStorage.getItem(key);
      if (value === previous) continue;
      if (value == null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
      written.push([key, previous]);
    }
  } catch (e) {
    written.reverse().forEach(([key, previous]) => {
      try { if (previous == null) localStorage.removeItem(key); else localStorage.setItem(key, previous); }
      catch (rollback) { console.error('[GoalFlow] 无法回退存储：' + key, rollback); }
    });
    throw e;
  }
  entries.forEach(([key, value]) => _readStorageValues.set(key, value));
}
function prepareSyncCommit(entries, pending = false) {
  const undo = captureFields(state.meta, ['sync']);
  try {
    if (pending) markCloudSyncPending();
    bumpSyncRevision();
    const sync = state.meta.sync;
    entries.push([GOALFLOW_DEVICE_ID_KEY, sync.deviceId]);
    return { sync, json: prepareStoredMeta() };
  } finally { undo(); }
}
function prepareSyncAckWrite(entries) {
  const sync = ensureSyncMeta();
  const json = prepareStoredMeta();
  if (sync.deviceId) entries.push([GOALFLOW_DEVICE_ID_KEY, sync.deviceId]);
  return { sync, json };
}
function exportSyncSnapshot() {
  const tree = workflowsPayload();
  const metaJson = prepareStoredMeta();
  return { tree, meta: JSON.parse(metaJson) };
}
/* meta 落盘走内容比对：节点改动带不动 meta 内容时不写磁盘（原来每次 save 都全文重写一遍） */
function saveMeta(extras = [], options = {}) {
  try {
    const json = prepareStoredMeta();
    const changed = json !== _lastMetaJson;
    if (!changed && !extras.length && !options.syncAck) return true;
    assertStorageCurrent();
    const entries = [];
    let commit = null;
    if (options.syncAck) commit = prepareSyncAckWrite(entries);
    else if (changed) commit = prepareSyncCommit(entries, cloudSyncEnabled());
    if (commit) entries.push([_metaWriteKey, commit.json]);
    storageWriteBatch(entries.concat(extras));
    if (commit) {
      state.meta.sync = commit.sync;
      _lastMetaJson = commit.json;
      _savedMetaData = JSON.parse(commit.json);
      fsWrite();
    }
    if (!options.syncAck && changed) {
      try { scheduleCloudPush(); } catch (syncErr) { console.warn('[GoalFlow] 后台同步调度失败', syncErr); }
    }
    return true;
  } catch (e) { storageSaveError(e); return false; }
}
function storageSaveError(e) {
  const message = '保存失败：' + (e?.message || String(e));
  console.warn('[GoalFlow] ' + message);
  if (typeof document !== 'undefined') {
    try { showToast('⚠️ ' + message, 6500); } catch (renderError) { console.warn('[GoalFlow] 无法显示保存提示', renderError); }
  }
}
function setStoredMeta(meta) {
  state.meta = meta;
  for (const k of ['weekReviews', 'monthReviews', 'quarterReviews']) if (!Array.isArray(meta[k])) meta[k] = [];
  for (const k of ['dailyCompletions', 'executionLog', 'habitStreaks', 'alarmFired', 'capacity']) if (!storedObject(meta[k])) meta[k] = {};
  if (meta.bannerDismissedWeek == null) meta.bannerDismissedWeek = '';
  ensureScoreMeta();
  ensureSyncMeta();
}
function loadMeta() {
  let meta = readStorageJson(LS_META, '本机记录', storedObject);
  if (_protectedStorageKeys.has(LS_META)) {
    const recovery = readRecoveryStorage(LS_META, '本机记录恢复区', storedObject);
    _metaWriteKey = recovery.key;
    meta = recovery.data;
  }
  meta = meta || {};
  _savedMetaData = JSON.parse(JSON.stringify(meta));
  const issues = inspectStoredMeta(meta, _savedTreeRefs);
  reportStoredIssues('本机记录', issues);
  projectStoredIssues(issues);
  setStoredMeta(meta);
  _lastMetaJson = stringifyStoredMeta();
}
function prepareStoredMeta() {
  const before = _savedTreeRefs && inspectStoredMeta(_savedMetaData, _savedTreeRefs);
  const allowed = new Set((before || []).map(i => i.fingerprint));
  const refs = storedTreeRefs(runtimeStorageTree().workflows);
  const json = stringifyStoredMeta();
  const issues = [...inspectStoredMeta(JSON.parse(json), refs), ...inspectStoredMeta(state.meta || {}, refs)]
    .filter(i => {
      if (allowed.has(i.fingerprint)) return false;
      allowed.add(i.fingerprint);
      return true;
    });
  if (issues.length) throw Error(storageIssueText(issues));
  return json;
}
function runtimeStorageTree() {
  return {
    activeWorkflowId: state.activeWorkflowId,
    workflows: (state.workflows || []).map(w => {
      const active = w.id === state.activeWorkflowId;
      const nodes = active ? state.nodes : w.nodes;
      const topId = active && (!state.topWfId || state.topWfId === w.id) ? state.topId : w.topId;
      // topId 是可跨项目的算法缓存；工作流上只落盘能在本树解析的缓存值。
      return { ...w, nodes, topId: Array.isArray(nodes) && nodes.some(n => n?.id === topId) ? topId : null,
        topPin: active ? state.topPin : w.topPin };
    }),
  };
}
function serializeStoredNodes(nodes) {
  const output = serializeNodes(nodes.map(n => typeof n.deadlineDate === 'number' || typeof n.deadlineDate === 'string'
    ? { ...n, deadlineDate: new Date(n.deadlineDate) } : n));
  nodes.forEach((n, i) => {
    for (const key of ['deadlineAnchor', 'source', 'dropped', '_manualIm', '_manualUr']) if (n[key] != null) output[i][key] = n[key];
    output[i] = restoreStoredFields(n, preserveStoredRow(n, output[i]));
  });
  return restoreStoredFields(nodes, output);
}
function serializeStoredWorkflow(w, source) {
  const output = {
    id: w.id, name: w.name || '项目', topId: w.topId || null, topPin: w.topPin || null,
    tags: w.tags || [], startDate: w.startDate || '', endDate: w.endDate || '', description: w.description || '',
    color: w.color || '', archived: !!w.archived, archivedAt: w.archivedAt ?? null,
    nodes: serializeStoredNodes(w.nodes),
  };
  return restoreStoredFields(source, preserveStoredRow(source, output, true));
}
function workflowsPayload() {
  const current = runtimeStorageTree();
  if (!current.workflows.length && state.nodes?.length) throw Error('请先创建项目，再保存目标树');
  const issues = inspectStoredTree(current);
  if (issues.length) throw Error(storageIssueText(issues));
  current.workflows = current.workflows.map((w, index) => serializeStoredWorkflow(w, state.workflows[index]));
  restoreStoredFields(state.workflows, current.workflows);
  if (_loadedTreeEnvelope) restoreStoredFields(_loadedTreeEnvelope, current);
  return current;
}
function save(options) {
  try {
    assertStorageCurrent();
    if (!Array.isArray(state.workflows)) throw Error('workflows：缺少项目列表');
    if (state.workflows.length && !state.activeWorkflowId) throw Error('activeWorkflowId：缺少活动项目 ID');
    const current = runtimeStorageTree();
    const payload = JSON.stringify(workflowsPayload());
    const now = Date.now();
    const refs = storedTreeRefs(current.workflows);
    const undoRefs = options?.replaceMeta ? () => {} : reconcileRefsAfterRestore(_savedTreeRefs, refs);
    let cloudDirty = false;
    try {
      const prevTree = _readStorageValues.get(_treeWriteKey);
      const treeChanged = payload !== prevTree;
      let meta = prepareStoredMeta();
      const metaChanged = meta !== _lastMetaJson;
      const entries = [[_treeWriteKey, payload]];
      if (!_protectedStorageKeys.has(LS_KEY)) entries.push([LS_KEY, JSON.stringify(serializeStoredNodes(state.nodes))]);
      cloudDirty = !options?.restore && cloudSyncEnabled() && (treeChanged || metaChanged || options?.replaceMeta);
      const commit = treeChanged || metaChanged || options?.replaceMeta ? prepareSyncCommit(entries, cloudDirty) : null;
      if (commit) {
        meta = commit.json;
        entries.push([_metaWriteKey, meta]);
      }
      const backup = _treeWriteKey === LS_WORKFLOWS && !_protectedStorageKeys.has(LS_WORKFLOWS_BAK) &&
        (options?.restore || now - _bakAt >= LS_BAK_INTERVAL);
      storageWriteBatch(entries);
      if (commit) state.meta.sync = commit.sync;
      if (backup) {
        try { storageWriteBatch([[LS_WORKFLOWS_BAK, payload]]); _bakAt = now; }
        catch (e) { console.warn('[GoalFlow] 主档已保存，镜像备份未更新', e); }
      }
      _lastMetaJson = meta;
      _savedMetaData = JSON.parse(meta);
      _savedTreeRefs = refs;
      const active = state.workflows.find(w => w.id === state.activeWorkflowId);
      const saved = current.workflows.find(w => w.id === state.activeWorkflowId);
      if (active && saved) Object.assign(active, { nodes: saved.nodes, topId: saved.topId, topPin: saved.topPin });
    } catch (e) { undoRefs(); throw e; }
    if (!options?.restore) pushSnapshot();
    fsWrite();
    if (!options?.restore && cloudDirty) {
      try { scheduleCloudPush(); } catch (syncErr) { console.warn('[GoalFlow] 后台同步调度失败', syncErr); }
    }
    return true;
  } catch (e) {
    storageSaveError(e);
    return false;
  }
}
function readStorageJson(key, label, check) {
  try {
    const raw = localStorage.getItem(key);
    _readStorageValues.set(key, raw);
    if (raw == null) return null;
    const value = JSON.parse(raw);
    if (!check(value)) throw Error('数据结构不符合存档格式');
    return value;
  } catch (e) {
    _protectedStorageKeys.add(key);
    reportStoredIssues(label, [{ path: key, reason: '无法读取 JSON / ' + e.message }]);
    return null;
  }
}
function readRecoveryStorage(base, label, check) {
  let key = base + '.recovery';
  for (let i = 0; i < 8; i++) {
    key = base + '.recovery' + (i ? '.' + i : '');
    const data = readStorageJson(key, label, check);
    if (!_protectedStorageKeys.has(key)) return { key, data };
  }
  return { key, data: null };
}
function parseWorkflowsJson(data) {
  data.workflows.forEach(w => {
    w.nodes.forEach(n => {
      if (typeof n.planDate === 'string') n.planDate = n.planDate.replace(/T(\d):/, 'T0$1:');
      if (typeof n.deadlineDate === 'number') n.deadlineDate = new Date(n.deadlineDate);
      else if (validStoredDate(n.deadlineDate)) n.deadlineDate = new Date(n.deadlineDate + 'T00:00:00');
      else if (storedObject(n.deadlineDate) && typeof n.deadlineDate.date === 'number') n.deadlineDate.date = new Date(n.deadlineDate.date);
      normalizeNode(n);
    });
    normalizeWorkflowMeta(w);
  });
  return data;
}
function applyWorkflowsData(res) {
  state.workflows = res.workflows;
  state.activeWorkflowId = res.activeWorkflowId || state.workflows[0]?.id || null;
  state.topWfId = null;
  applyActiveWorkflow();
}
function storageReport() {
  const keys = [...new Set([LS_WORKFLOWS, LS_WORKFLOWS_BAK, 'goalfocus.workflows.v1', LS_KEY, LS_KEY_LEGACY, LS_META, _treeWriteKey, _metaWriteKey])];
  const rows = keys.map(k => {
    let v = null; try { v = localStorage.getItem(k); } catch (e) { }
    return { key: k, exists: v != null, size: v ? v.length : 0 };
  });
  console.table(rows);
  if (_storageIssues.length) console.table(_storageIssues);
  rows.issues = _storageIssues.slice();
  return rows;
}
function load() {
  _storageIssues = [];
  _protectedStorageKeys = new Set();
  _readStorageValues = new Map();
  _preservedStorage = new WeakMap();
  _rawStoredRows = new WeakMap();
  _loadedTreeEnvelope = null;
  _treeWriteKey = LS_WORKFLOWS;
  _metaWriteKey = LS_META;
  const isTree = d => storedObject(d) && Array.isArray(d.workflows) &&
    (d.workflows.length > 0 || !inspectStoredTree(d).length);
  let data = readStorageJson(LS_WORKFLOWS, '主存储 v2', isTree);
  let label = '主存储 v2';
  const backup = readStorageJson(LS_WORKFLOWS_BAK, '镜像备份', isTree);
  if (backup && data) {
    const problems = inspectStoredTree(backup);
    reportStoredIssues('镜像备份', problems);
    if (problems.length) _protectedStorageKeys.add(LS_WORKFLOWS_BAK);
  }
  if (!data && _protectedStorageKeys.has(LS_WORKFLOWS)) {
    _treeWriteKey = _protectedStorageKeys.has(LS_WORKFLOWS_BAK) ? LS_WORKFLOWS + '.recovery' : LS_WORKFLOWS_BAK;
    if (_treeWriteKey !== LS_WORKFLOWS_BAK) {
      label = '目标恢复区';
      const recovery = readRecoveryStorage(LS_WORKFLOWS, label, isTree);
      _treeWriteKey = recovery.key;
      data = recovery.data;
    }
  }
  if (!data && backup) { data = backup; label = '镜像备份'; }
  if (!data) {
    label = '旧版 v1';
    data = readStorageJson('goalfocus.workflows.v1', label, isTree);
  }
  const flat = readStorageJson(LS_KEY, '当前流兼容镜像', Array.isArray);
  if (data && flat && label === '主存储 v2') {
    const active = data.workflows.find(w => storedObject(w) && w.id === data.activeWorkflowId);
    if (active && !storedSame(flat, active.nodes)) {
      _protectedStorageKeys.add(LS_KEY);
      reportStoredIssues('当前流兼容镜像', [{ path: LS_KEY, reason: '与活动项目的主树节点镜像不一致' }]);
    }
  }
  if (!data) {
    label = '旧版单树';
    const nodes = flat || readStorageJson(LS_KEY_LEGACY, label, Array.isArray);
    if (nodes?.length) {
      // 固定本次迁移的默认项目 ID，避免旧单树每次启动都换掉同一项目的引用。
      data = { activeWorkflowId: 'wf_legacy', workflows: [{ id: 'wf_legacy', name: '默认目标', nodes }] };
      if (inspectStoredTree(data).length) _protectedStorageKeys.add(LS_KEY);
    }
  }
  if (data) {
    const problems = inspectStoredTree(data);
    reportStoredIssues(label, problems);
    const marked = new Set(problems.map(i => i.owner));
    const raw = new Map();
    for (const w of data.workflows) {
      if (!storedObject(w)) continue;
      if (marked.has(w)) raw.set(w, JSON.parse(JSON.stringify(w)));
      for (const n of Array.isArray(w.nodes) ? w.nodes : []) {
        if (storedObject(n) && marked.has(n)) raw.set(n, JSON.parse(JSON.stringify(n)));
      }
    }
    projectStoredIssues(problems);
    if (Object.prototype.hasOwnProperty.call(data, 'nodes')) {
      if (problems.some(i => i.path === 'nodes')) {
        _preservedStorage.set(data, new Map([...(_preservedStorage.get(data) || []), ['nodes', data.nodes]]));
      }
    }
    _loadedTreeEnvelope = data;
    applyWorkflowsData(parseWorkflowsJson(data));
    for (const [record, rawRow] of raw) {
      const baseline = state.workflows.includes(record) ? serializeStoredWorkflow(record, record) : serializeStoredNodes([record])[0];
      _rawStoredRows.set(record, { raw: rawRow, baseline: JSON.parse(JSON.stringify(baseline)) });
    }
  } else ensureWorkflows();
  _savedTreeRefs = storedTreeRefs(state.workflows);
  loadMeta();
  try {
    const invalid = readSnapshotRecords().flatMap((record, i) => snapshotRecordValid(record) ? [] :
      [{ path: `快照[${i}]`, reason: '时间或目标树记录异常；恢复前会提供具体原因' }]);
    reportStoredIssues('目标树快照', invalid);
  } catch (e) { reportStoredIssues('目标树快照', [{ path: LS_SNAPSHOTS, reason: '无法读取 JSON / ' + e.message }]); }
  return !!data || _protectedStorageKeys.size > 0;
}

function weekKey(d) {
  d = d || new Date(TODAY);
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (t.getDay() + 6) % 7;
  t.setDate(t.getDate() - day);
  return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
}
function weekRange(d) {
  const parts = (weekKey(d) || '').split('-').map(Number);
  const start = new Date(parts[0], parts[1] - 1, parts[2]);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + 7);
  return { start, end, key: weekKey(d) };
}
function periodKey(cycle, d) {
  if (cycle === 'week') return weekKey(d);
  const t = d ? new Date(d) : today0();
  if (cycle === 'month') return t.getFullYear() + '-' + pad2(t.getMonth() + 1);
  const q = Math.floor(t.getMonth() / 3) + 1;
  return t.getFullYear() + '-Q' + q;
}
function periodRange(cycle) {
  if (cycle === 'week') { const r = weekRange(); return { ...r, cycle: 'week', label: '本周' }; }
  const t = today0();
  if (cycle === 'month') {
    const start = new Date(t.getFullYear(), t.getMonth(), 1);
    const end = new Date(t.getFullYear(), t.getMonth() + 1, 1);
    return { start, end, key: periodKey('month'), cycle: 'month', label: '本月' };
  }
  const q = Math.floor(t.getMonth() / 3);
  const start = new Date(t.getFullYear(), q * 3, 1);
  const end = new Date(t.getFullYear(), q * 3 + 3, 1);
  return { start, end, key: periodKey('quarter'), cycle: 'quarter', label: '本季' };
}
const REVIEW_STORE = { week: 'weekReviews', month: 'monthReviews', quarter: 'quarterReviews' };
/* 在已 computeTree 的节点集内判断 n 是否落在 top 子树（不读 state.nodes） */
function isUnderTopInTree(top, n) {
  if (!top || !n) return false;
  return (function walk(x) { if (x.id === n.id) return true; return (x._children || []).some(walk); })(top);
}
function computePeriodStats(cycle) {
  cycle = cycle || 'week';
  ensureWorkflows();
  flushActiveWorkflow();
  const { start, end, label } = periodRange(cycle);
  const t0 = start.getTime(), t1 = end.getTime();
  // v8.36: 跨全部未归档项目聚合——与周计划石头/执行日志同口径
  const leaves = [];
  const allNodes = [];
  const completed = [];
  const seen = new Set();
  const activeIds = new Set();
  const projectStats = new Map();
  const record = (dk, row) => {
    const key = JSON.stringify([dk, row.wfId, row.n.id]);
    if (seen.has(key)) return;
    seen.add(key);
    completed.push(row);
    projectStats.get(row.wfId).completed++;
  };
  let leafDone = 0, leafTotal = 0;
  activeWorkflows().forEach(wf => {
    activeIds.add(wf.id);
    const project = { wfId: wf.id, name: wf.name, completed: 0, pending: 0 };
    projectStats.set(wf.id, project);
    const nodes = wf.nodes || [];
    if (!nodes.length) return;
    computeTree(nodes);
    nodes.forEach(n => {
      const row = { n, wfId: wf.id, wfName: wf.name || '' };
      allNodes.push(row);
      if (!(n.parentId && n._children.length === 0)) return;
      ensureEstimate(n, true);
      leaves.push(n);
      if (!n.done) project.pending++;
      leafTotal++;
      if (n.done) leafDone++;
      if (!n.done || n.dropped) return;
      const at = +(n.doneAt || 0);
      if (at && at >= t0 && at < t1) record(dateKey(new Date(at)), row);
    });
  });
  // 循环任务和跨日复位的习惯不再有 doneAt；用当日快照补齐，不把旧记录算到另一个项目。
  const first = dateKey(start), until = dateKey(end);
  for (const [dk, day] of Object.entries(state.meta?.executionLog || {})) {
    if (dk < first || dk >= until || !Array.isArray(day?.entries)) continue;
    for (const e of day.entries) {
      if (!e?.wfId || !e.nodeId || !activeIds.has(e.wfId)) continue;
      record(dk, { wfId: e.wfId, n: { id: e.nodeId, text: e.text || '', im: e.im, ur: e.ur,
        estimateMinutes: e.est, actualMinutes: e.act } });
    }
  }
  const byCat = { now: 0, core: 0, distract: 0, noise: 0 };
  completed.forEach(({ n }) => { const k = category(n.im, n.ur).key; byCat[k] = (byCat[k] || 0) + 1; });
  const total = completed.length;
  const coreCount = byCat.core || 0;
  const fireCount = (byCat.now || 0) + (byCat.distract || 0);
  const cfTotal = coreCount + fireCount;
  const coreVsFire = {
    core: coreCount, fire: fireCount,
    corePct: cfTotal ? Math.round(coreCount / cfTotal * 100) : 0,
    firePct: cfTotal ? Math.round(fireCount / cfTotal * 100) : 0,
  };
  const corePct = total ? Math.round((byCat.core / total) * 100) : 0;
  const lp = { done: leafDone, total: leafTotal, pct: leafTotal ? Math.round(leafDone / leafTotal * 100) : 0 };
  const quickWins = leaves.filter(n => !n.done && isQuickWin(n)).length;
  // 金线：用全局 MIT（topWfId+topId），在所属项目树内判定
  const topId = state.topId;
  const topWfId = state.topWfId || state.activeWorkflowId;
  const topWf = topId ? workflowById(topWfId) : null;
  const topNodes = (topWf && !topWf.archived && topWf.nodes) || [];
  if (topNodes.length) computeTree(topNodes);
  const topNode = topId ? topNodes.find(x => x.id === topId) : null;
  const goldChain = topId ? ancestorChainIds(topNodes, topId) : new Set();
  const goldCompleted = completed.filter(row => row.wfId === topWfId && isUnderTopInTree(topNode, row.n)).map(row => row.n);
  const goldTouched = topNodes.filter(n => {
    const t = +(n.touchedAt || 0);
    if (!t || t < t0 || t >= t1) return false;
    return topNode && (goldChain.has(n.id) || isUnderTopInTree(topNode, n));
  });
  const goldMoved = !!(goldCompleted.length || goldTouched.length);
  const goldDetail = goldMoved
    ? `${label}金线有动静：完成 ${goldCompleted.length} 项` + (goldTouched.length ? ` · 触碰 ${goldTouched.length} 次` : '') +
    (goldCompleted.length ? '\n· ' + goldCompleted.map(n => n.text).join('\n· ') : '')
    : (topNode ? `金线「${topNode.text || '—'}」${label}尚无完成/触碰记录。` : '尚未选出金线任务。');
  const completedTexts = completed.map(({ n }) => n.text);
  const okrRows = allNodes.filter(({ n }) => (n.role === 'KR' || n.role === 'O' || n.targetNum) && n.parentId);
  const okrNodes = okrRows.map(row => row.n);
  let estSum = 0, actSum = 0;
  completed.forEach(({ n }) => { estSum += n.estimateMinutes || 0; actSum += n.actualMinutes || 0; });
  const progressed = okrRows.filter(({ n, wfId }) => {
    const t = +(n.touchedAt || 0);
    if (t && t >= t0 && t < t1) return true;
    return completed.some(c => c.wfId === wfId && isUnderTopInTree(n, c.n));
  });
  const stalled = okrRows.filter(row => !progressed.includes(row));
  return {
    cycle, total, byCat, corePct, coreVsFire, leafProg: lp, quickWins,
    pending: leaves.filter(n => !n.done).length, range: { start, end }, label,
    completedTexts, goldMoved, goldDetail, goldCompleted, goldTouched, estSum, actSum, okrNodes,
    progressed, stalled, crossWorkflow: true, projects: [...projectStats.values()],
  };
}
function computeWeekStats() { return computePeriodStats('week'); }
function autoWeekDraft(st, last) {
  const wins = last.wins || (st.completedTexts.length ? '· ' + st.completedTexts.join('\n· ') : '');
  const gold = last.gold || (st.goldDetail || '');
  const core = last.core || (st.coreVsFire && st.coreVsFire.core + st.coreVsFire.fire
    ? `计数：核心 ${st.coreVsFire.core} 项 / 救火 ${st.coreVsFire.fire} 项（核心占 ${st.coreVsFire.corePct}%）`
    : '');
  // v8.36: 执行草稿与统计同窗（日历周/月/季），不再用滚动近 7 天 momentum
  const audit = (st.range && st.range.start) ? timeAuditBetween(st.range.start, st.range.end) : timeAudit(7);
  const exec = last.exec || (
    `执行记录：${st.label || '本周期'}完成 ${st.total} 项叶子 · 预估 ${st.estSum || 0}′ / 实计 ${st.actSum || 0}′` +
    ((st.estSum || 0) ? ` · 估/实偏差 ${(st.actSum || 0) - (st.estSum || 0) >= 0 ? '+' : ''}${(st.actSum || 0) - (st.estSum || 0)}′` : '') +
    (audit.entries ? ` · 日志 ${audit.entries} 条` : '')
  );
  return { wins, gold, core, exec };
}
function weekStatsBarsHtml(st) {
  const total = st.total || 1;
  const bars = QUAD_ORDER.map(q => {
    const n = st.byCat[q] || 0;
    const pct = Math.round(n / total * 100);
    const col = QUAD[q].icon ? (CAT[q] ? CAT[q].color : (typeof svgNoise === 'function' ? svgNoise() : 'var(--muted)')) : 'var(--muted-2)';
    return `<div class="wr-bar-row"><span class="wr-lbl">${QUAD[q].label.split('·')[0].trim()}</span>
      <div class="wr-bar"><i style="width:${pct}%;background:${col}"></i></div><span class="wr-num">${n} · ${pct}%</span></div>`;
  }).join('');
  return bars;
}
function hasWeekReviewThisWeek() {
  const wk = weekKey();
  return (state.meta.weekReviews || []).some(r => r.week === wk);
}
function renderProgress() {
  const chip = document.getElementById('progressChip');
  if (chip) {
    if (isPeachTheme()) {
      chip.style.display = 'none';
      return;
    }
    const p = allWorkflowsLeafProgress();
    const show = !!p;
    chip.style.display = show ? 'inline-flex' : 'none';
    if (show) {
      const lbl = document.getElementById('progressLbl');
      const fill = document.getElementById('progressFill');
      if (lbl) lbl.textContent = `叶子 ${p.pct}%`;
      if (fill) fill.style.width = p.pct + '%';
    }
  }
}

/* v7.8: 移动端大标题（随内容滚动，滚出后顶栏里的迷你标题接上） */
const APP_TITLE = { today: '今日', plan: '规划', insights: '洞察', history: '历史', review: '周期回顾', ai: 'AI' };
/* 问候、晨计划标题和「保持」按钮共用时段。页面挂着过夜时由 refreshDaypartChrome 刷新。 */
function daypartCopy(hour) {
  const h = Number.isFinite(hour) ? hour : new Date().getHours();
  if (h < 11) return { hello: '早上好', ritualTitle: '早安 · 制订今日计划', keepLabel: '保持计划，开始一天' };
  if (h < 14) return { hello: '中午好', ritualTitle: '中午 · 确认今日计划', keepLabel: '保持计划，继续今天' };
  if (h < 18) return { hello: '下午好', ritualTitle: '下午好 · 确认今日计划', keepLabel: '保持计划，继续今天' };
  return { hello: '晚上好', ritualTitle: '晚上好 · 确认今日计划', keepLabel: '保持计划，按这个做' };
}
/* 已保存时刻、待确认的建议时刻、以及真的没有时刻，三句不能混用。 */
function proposedStartLabel(savedTime, proposedTo, fallback) {
  if (savedTime) return '🕐 ' + savedTime;
  if (proposedTo) return '尚未写入，确认后排到 ' + proposedTo;
  return fallback || '⚠ 未排开始';
}
let _daypartHello = '';
function todayGreetingText() {
  const hello = daypartCopy().hello;
  try { ensureScoreMeta(); } catch (e) { }
  const dn = String(((state.meta || {}).profile || {}).displayName || '').trim();
  return dn ? `${hello}，${dn}` : hello;
}
function refreshDaypartChrome() {
  const part = daypartCopy();
  if (part.hello === _daypartHello) return;
  const title = document.querySelector('#ritualModal.show .mh-tt');
  const keep = document.getElementById('rtOk');
  if (title) title.textContent = part.ritualTitle;
  if (keep) keep.textContent = part.keepLabel;
  renderAppTitle();
}
function renderAppTitle() {
  const h = document.getElementById('appTitleText');
  if (!h) return;
  const on = document.querySelector('.main-scroll .view.on');
  const name = (on && on.dataset.view) || 'today';
  const d = TODAY;
  const wd = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  const dateStr = `${d.getMonth() + 1}月${d.getDate()}日 周${wd}`;
  let sub = dateStr, mini = dateStr;
  let greet = '';
  if (name === 'today') {
    const { doneN, openN: pending } = todayProgressCounts();
    greet = todayGreetingText();
    sub = pending || doneN
      ? `${greet} · ${dateStr} · 待办 ${pending} · 已完成 ${doneN}`
      : `${greet} · ${dateStr} · 今天没有待办`;
    mini = pending || doneN
      ? `待办 ${pending} · 已完成 ${doneN}`
      : dateStr;
    const mbTitle = document.getElementById('abMini');
    if (mbTitle) mbTitle.textContent = greet;
    const crumb = document.getElementById('crumbSection');
    if (crumb) crumb.textContent = greet;
  } else if (name === 'plan') {
    const n = activeWorkflows().length;
    const p = allWorkflowsLeafProgress();
    sub = `${n} 个项目 · 叶子完成 ${p ? p.pct : 0}%`;
    mini = `${n} 个项目`;
  } else if (name === 'insights') {
    const p = allWorkflowsLeafProgress();
    mini = `${p ? p.total : 0} 个任务`;
    sub = `${mini} · 完成 ${p ? p.pct : 0}%`;
  } else if (name === 'history') {
    sub = mini = '晨晚记录 · 周期回顾';
  } else if (name === 'review') {
    sub = mini = '周 / 月 / 季 · 复盘与调整';
  } else {
    sub = '拆解目标 · SMART 体检 · 使用历史';
    mini = '拆解 · 体检 · 历史';
  }
  h.textContent = APP_TITLE[name] || '今日';
  _daypartHello = daypartCopy().hello;
  const el = document.getElementById('appTitleSub'); if (el) el.textContent = sub;
  if (name !== 'today') {
    const mb = document.getElementById('abMini');
    if (mb) mb.textContent = APP_TITLE[name] || '今日';
    const crumb = document.getElementById('crumbSection');
    if (crumb) crumb.textContent = APP_TITLE[name] || '今日行动';
  }
  const ms = document.getElementById('abMiniSub'); if (ms) ms.textContent = mini;
  // v8.62：peach 今日 → 顶栏槽紧凑条（时间/进度/心情/状态/表现），紧挨搜索
  const peachSlot = document.getElementById('peachTopbarSlot');
  if (peachSlot && isPeachTheme()) {
    peachSlot.querySelectorAll('.peach-greet,.peach-top-chips,.peach-top-today').forEach(n => n.remove());
    if (name === 'today') {
      try {
        const host = document.createElement('div');
        host.innerHTML = peachTopTodayStripHtml();
        const strip = host.firstElementChild;
        if (strip) {
          const actions = peachSlot.querySelector('.topbar-actions');
          if (actions) peachSlot.insertBefore(strip, actions);
          else peachSlot.insertBefore(strip, peachSlot.firstChild);
          bindPeachProgressMood(strip);
        }
      } catch (e) { }
    }
    try { mountPeachShellChrome(); } catch (e) { }
  }
  document.title = `${APP_TITLE[name] || '今日'} · 目标流 GoalFlow`;
}

/* v7.8: 移动端外壳交互 —— 左侧抽屉 + 顶栏折叠 */
function bindAppShell() {
  const topbar = document.getElementById('topbar');
  const drawer = document.getElementById('sideDrawer');
  const scrim = document.getElementById('drawerScrim');
  const btn = document.getElementById('btnDrawer');
  if (!topbar || !drawer) return;
  const open = () => {
    drawer.classList.add('open');
    if (scrim) scrim.classList.add('on');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('drawer-open');
  };
  const close = () => {
    drawer.classList.remove('open');
    if (scrim) scrim.classList.remove('on');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('drawer-open');
  };
  if (btn) btn.addEventListener('click', () => drawer.classList.contains('open') ? close() : open());
  const x = document.getElementById('btnDrawerClose');
  if (x) x.addEventListener('click', close);
  if (scrim) scrim.addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  // 仅布局跨档时更新两套模板，避免软键盘引起的高度变化重建正在编辑的行。
  const mobileLayout = window.matchMedia?.('(max-width: ' + GF_LAYOUT_BP.mobile + 'px)');
  mobileLayout?.addEventListener?.('change', () => {
    close();
    if (!layoutMode().peach || currentView() !== 'today') return;
    try {
      renderTodayPanel();
      renderAppTitle();
    } catch (error) {
      console.error('[today layout]', error);
      showToast('今日布局更新失败，请刷新页面');
    }
  });
  window.matchMedia?.('(max-width: ' + GF_LAYOUT_BP.narrowDesk + 'px')?.addEventListener?.('change', () => {
    if (!mobileLayout?.matches && currentView() === 'today') refreshTodayAsideTimeline();
  });
  // 抽屉里点导航 / 项目 / 设置 / 树 之后自动收起
  drawer.addEventListener('click', e => {
    if (!drawer.classList.contains('open')) return;
    // 汇总立即收起，退场期间由遮罩接住连击，避免再次切换或点到项目。
    if (e.target.closest('#sideTodayHub')) { close(); return; }
    if (e.target.closest('[data-nav], .si, .wf-item, .wf-add, .side-tree .trow, #sideSettings, [data-peach-wf]')) setTimeout(close, 60);
  });
  // 顶栏：大标题滚出后显示迷你标题
  const ms = document.querySelector('.main-scroll');
  if (ms) {
    let raf = 0;
    ms.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; topbar.classList.toggle('scrolled', ms.scrollTop > 36); });
    }, { passive: true });
  }
  // 左边缘右滑打开抽屉
  let sx = 0, sy = 0, tracking = false;
  document.addEventListener('touchstart', e => {
    if (drawer.classList.contains('open')) return;
    const t = e.touches[0];
    if (t && t.clientX < 26) { sx = t.clientX; sy = t.clientY; tracking = true; }
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!tracking) return;
    const t = e.touches[0]; if (!t) return;
    if (Math.abs(t.clientY - sy) > 48) { tracking = false; return; }
    if (t.clientX - sx > 56) { tracking = false; open(); }
  }, { passive: true });
  document.addEventListener('touchend', () => { tracking = false; }, { passive: true });
}
function renderReviewBanner() {
  const el = document.getElementById('reviewBanner'); if (!el) return;
  const wk = weekKey();
  const show = state.nodes.length > 0 && !hasWeekReviewThisWeek() && state.meta.bannerDismissedWeek !== wk;
  el.classList.toggle('show', show);
}
function addMicroAction(id, wfId = state.activeWorkflowId) {
  const parent = nodeInWorkflow(wfId, id);
  if (!parent) { showToast('任务或所属项目已不存在'); return; }
  const hint = parent.text.length > 24 ? parent.text.slice(0, 24) + '…' : parent.text;
  const action = prompt('接下来 5 分钟能做的最小动作？\n（越具体越好：打开什么、写多少字、打给谁）', `针对「${hint}」：先完成最小一步（约 5 分钟）`);
  if (action == null || !String(action).trim()) return;
  return insertChildren(id, [String(action).trim()], wfId, true);
}
function icsStamp(d) {
  const x = new Date(d);
  return x.getFullYear() + pad2(x.getMonth() + 1) + pad2(x.getDate()) + 'T' + pad2(x.getHours()) + pad2(x.getMinutes()) + pad2(x.getSeconds());
}
function icsEscape(s) { return (s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
const ICS_WD = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
function icsRRule(n) {
  const r = habitRecurrence(n);
  switch (r.type) {
    case 'daily': return 'FREQ=DAILY';
    case 'weekdays': return 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR';
    case 'weekends': return 'FREQ=WEEKLY;BYDAY=SA,SU';
    case 'weekly': return (r.days || []).length ? 'FREQ=WEEKLY;BYDAY=' + r.days.map(d => ICS_WD[d]).join(',') : '';
    case 'interval': return 'FREQ=DAILY;INTERVAL=' + (r.interval || 1);
    case 'monthly': return 'FREQ=MONTHLY;BYMONTHDAY=' + (r.dayOfMonth || 1);
    default: return '';
  }
}
function icsAlarm(trigger, desc) {
  return `BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${icsEscape(desc || '提醒')}\r\nTRIGGER:${trigger}\r\nEND:VALARM\r\n`;
}
function icsDateOnly(d) { const x = new Date(d); return x.getFullYear() + pad2(x.getMonth() + 1) + pad2(x.getDate()); }
function exportICS() {
  ensureWorkflows(); flushActiveWorkflow();
  const now = icsStamp(new Date());
  const today = today0();
  const events = [];
  const push = (uid, summary, desc, startLine, endLine, rrule, alarms) => {
    let e = `BEGIN:VEVENT\r\nUID:${uid}@goalflow.local\r\nDTSTAMP:${now}\r\n${startLine}\r\n`;
    if (endLine) e += endLine + '\r\n';
    if (rrule) e += 'RRULE:' + rrule + '\r\n';
    e += `SUMMARY:${icsEscape(summary)}\r\nDESCRIPTION:${icsEscape(desc)}\r\n`;
    (alarms || []).forEach(a => e += a);
    e += 'END:VEVENT\r\n';
    events.push(e);
  };
  state.workflows.forEach(wf => {
    const nodes = wf.nodes || [];
    if (!nodes.length) return;
    computeTree(nodes);
    const prefix = wf.name ? '[' + wf.name + '] ' : '';
    nodes.filter(n => n.parentId && n._children.length === 0 && !n.done).forEach(n => {
      const desc = `GoalFlow · 重要${n.im} 紧急${n.ur}` + (n.waitNote ? ' · ' + n.waitNote : '');
      const rec = isRecurringTask(n);
      const rrule = rec ? icsRRule(n) : '';
      if (n.time) {
        const base = n.deadlineDate ? new Date(n.deadlineDate) : new Date(today);
        const p = String(n.time).split(':');
        base.setHours(clamp(+p[0] || 0, 0, 23), clamp(+p[1] || 0, 0, 59), 0, 0);
        const mins = n.estimateMinutes || 30;
        const end = new Date(base.getTime() + mins * 60000);
        push(wf.id + '-' + n.id + '-t', prefix + n.text, desc,
          'DTSTART:' + icsStamp(base), 'DTEND:' + icsStamp(end), rrule,
          [icsAlarm('-PT15M', n.text), icsAlarm('-PT0S', n.text)]);
      } else if (rec && rrule) {
        const base = n.deadlineDate ? new Date(n.deadlineDate) : new Date(today);
        push(wf.id + '-' + n.id + '-r', prefix + n.text, desc,
          'DTSTART;VALUE=DATE:' + icsDateOnly(base), 'DTEND;VALUE=DATE:' + icsDateOnly(addDays(base, 1)), rrule,
          [icsAlarm('-PT0S', n.text)]);
      } else if (n.deadlineDate) {
        const dl = new Date(n.deadlineDate);
        push(wf.id + '-' + n.id + '-d', prefix + n.text, desc,
          'DTSTART;VALUE=DATE:' + icsDateOnly(dl), 'DTEND;VALUE=DATE:' + icsDateOnly(addDays(dl, 1)), '',
          [icsAlarm('-P1D', '明天到期：' + n.text)]);
      }
      if (n.status === 'waiting' && n.followUp) {
        const fu = new Date(n.followUp + 'T09:00:00');
        push(wf.id + '-' + n.id + '-f', '📣 催办：' + prefix + n.text, n.waitNote || '等待外部回复，该催办了',
          'DTSTART:' + icsStamp(fu), 'DTEND:' + icsStamp(new Date(fu.getTime() + 15 * 60000)), '',
          [icsAlarm('-PT0S', '催办：' + n.text)]);
      }
    });
  });
  if (!events.length) { showToast('没有可导出的提醒。请给任务设计划时间、期限或循环，或给等待任务设催办日期', 6500); return; }
  let body = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//GoalFlow//ZH\r\nCALSCALE:GREGORIAN\r\nMETHOD:PUBLISH\r\nX-WR-CALNAME:GoalFlow 提醒\r\n';
  body += events.join('');
  body += 'END:VCALENDAR\r\n';
  const blob = new Blob([body], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'goalflow-reminders-' + new Date().toISOString().slice(0, 10) + '.ics';
  a.click();
  showToast(`已导出 ${events.length} 条提醒（含闹钟）· 导入系统日历后，关掉页面也能准时提醒`);
}
function fullBackupPayload() {
  const tree = workflowsPayload();
  const payload = {
    app: 'goalflow', version: 10, exportedAt: new Date().toISOString(),
    viewMode: state.viewMode, ...tree,
    nodes: serializeStoredNodes(state.nodes), meta: JSON.parse(stringifyStoredMeta()),
  };
  const issues = inspectStoredTree(payload, true);
  if (!issues.length) issues.push(...inspectStoredMeta(payload.meta, storedTreeRefs(payload.workflows)));
  if (issues.length) throw Error(storageIssueText(issues));
  return payload;
}
function exportBackup() {
  try {
    const blob = new Blob([JSON.stringify(fullBackupPayload(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'goalflow-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    if (!state.meta) state.meta = {};
    state.meta.lastBackupAt = Date.now();
    saveMeta();
  } catch (e) { showToast('⚠️ 无法导出完整备份：' + e.message, 8500); }
}
function importBackup(file) {
  const reader = new FileReader();
  reader.onload = () => importBackupText(reader.result);
  reader.onerror = () => showToast('⚠️ 无法读取备份文件');
  reader.readAsText(file);
}
/* 只解除本次删树/换树新造成的活跃悬空；启动与完整备份导入不做修复。 */
function reconcileRefsAfterRestore(before, after) {
  if (!before || !state.meta) return () => {};
  const old = new Set(inspectStoredMeta(state.meta, before).map(i => i.fingerprint));
  const removed = inspectStoredMeta(state.meta, after).filter(i =>
    i.owner && i.reason.startsWith('活动引用') && !old.has(i.fingerprint));
  const undo = [];
  removed.reverse().forEach(({ owner, key }) => {
    const prev = owner[key];
    if (Array.isArray(owner)) {
      owner.splice(key, 1);
      undo.unshift(() => owner.splice(key, 0, prev));
    } else {
      if (key === 'tomorrowMit') owner[key] = null;
      else delete owner[key];
      undo.unshift(() => { owner[key] = prev; });
    }
  });
  return () => undo.forEach(fn => fn());
}
function parseBackupText(text, treeOnly = false) {
  let data;
  try { data = JSON.parse(text); } catch (e) { throw Error('JSON 无法解析：' + e.message); }
  const has = (obj, key) => storedObject(obj) && Object.prototype.hasOwnProperty.call(obj, key);
  const currentBackup = data?.app === 'goalflow' && data.version >= 9;
  const withMeta = !treeOnly && (has(data, 'meta') || currentBackup);
  if (treeOnly && (has(data, 'meta') || has(data, 'nodes') || has(data, 'version'))) throw Error('目标树快照不能包含完整备份字段');
  if (!treeOnly && !has(data, 'workflows') && !currentBackup) {
    const nodes = Array.isArray(data) ? data : data?.nodes;
    if (!Array.isArray(nodes) || !nodes.length) throw Error('nodes：未找到有效的单树节点数组');
    const id = newWorkflowId();
    data = { activeWorkflowId: id, workflows: [{ id, name: '导入的目标', nodes }], meta: data?.meta, viewMode: data?.viewMode };
  }
  const issues = inspectStoredTree(data, currentBackup || (withMeta && has(data, 'nodes')));
  if (withMeta && !issues.length) issues.push(...inspectStoredMeta(data.meta, storedTreeRefs(data.workflows)));
  if (issues.length) throw Error(storageIssueText(issues));
  return { tree: parseWorkflowsJson(data), meta: withMeta ? data.meta : null, viewMode: withMeta ? data.viewMode : null };
}
function applyStorageRestore(candidate) {
  const previous = { ...state };
  const envelope = _loadedTreeEnvelope;
  const replaceMeta = candidate.meta != null;
  try {
    _loadedTreeEnvelope = null;
    applyWorkflowsData(candidate.tree);
    if (replaceMeta) setStoredMeta(candidate.meta);
    if (candidate.viewMode) state.viewMode = candidate.viewMode;
    if (!save({ restore: true, replaceMeta })) {
      Object.assign(state, previous);
      _loadedTreeEnvelope = envelope;
      return false;
    }
  } catch (e) {
    Object.assign(state, previous);
    _loadedTreeEnvelope = envelope;
    storageSaveError(e);
    return false;
  }
  afterChange();
  return true;
}
async function importBackupText(text) {
  try {
    const candidate = parseBackupText(text);
    // v8.10: 原生 confirm 改页内确认弹窗（同 v8.8/v8.9——部分 WebView 静默吞 confirm，点了没反应）
    const okRestore = await confirmModal({
      icon: '📥', title: candidate.meta ? '恢复备份' : '恢复目标树', danger: true, okText: '恢复',
      text: '恢复将覆盖当前全部目标流，是否继续？',
      sub: candidate.meta ? '项目、今日计划与统计数据会被备份文件替换。' : '此文件只含目标树；保留当前历史，仅解除本次替换造成的活跃悬空引用。',
    });
    if (!okRestore || !applyStorageRestore(candidate)) return false;
    showToast('已恢复 ' + state.workflows.length + ' 个工作流 · 当前流 ' + state.nodes.length + ' 条节点');
    return true;
  } catch (e) { showToast('⚠️ 无法恢复备份：' + e.message, 8500); return false; }
}

/* ============ 自动备份：滚动快照（时间旅行）+ 文件落盘（local-first 同步使能） ============ */
const LS_SNAPSHOTS = 'goalfocus.snapshots.v1';
const SNAP_KEEP = 6;
const SNAP_INTERVAL = 60 * 60 * 1000;
let _lastSnapAt = 0;
function snapshotPayload() {
  const payload = workflowsPayload();
  const issues = inspectStoredTree(payload);
  if (issues.length) throw Error(storageIssueText(issues));
  if (Object.prototype.hasOwnProperty.call(payload, 'nodes')) throw Error('活动项目镜像异常');
  return JSON.stringify(payload);
}
function pushSnapshot(force) {
  const now = Date.now();
  if (!force && now - _lastSnapAt < SNAP_INTERVAL) return;
  try {
    const payload = snapshotPayload();
    const arr = readSnapshotRecords();
    if (arr[0]?.payload === payload) { _lastSnapAt = now; return true; }
    const times = new Set(arr.map(r => r?.at));
    let at = now;
    while (times.has(at)) at++;
    arr.unshift({ at, payload });
    let remaining = SNAP_KEEP;
    const keep = arr.filter(r => !snapshotRecordValid(r) || remaining-- > 0);
    localStorage.setItem(LS_SNAPSHOTS, JSON.stringify(keep));
    _lastSnapAt = now;
    return true;
  } catch (e) {
    if (force) showToast('⚠️ 无法创建快照：' + e.message, 8500);
    return false;
  }
}
function readSnapshotRecords() {
  const records = JSON.parse(localStorage.getItem(LS_SNAPSHOTS) ?? '[]');
  if (!Array.isArray(records)) throw Error('快照记录应为数组');
  return records;
}
function snapshotRecordValid(record) {
  if (!storedObject(record) || typeof record.at !== 'number' || !validStoredStamp(record.at) || typeof record.payload !== 'string') return false;
  try {
    const tree = JSON.parse(record.payload);
    return !('meta' in tree) && !('nodes' in tree) && !('version' in tree) && !inspectStoredTree(tree).length;
  } catch (e) { return false; }
}
function listSnapshots() {
  try { return readSnapshotRecords().filter(s => storedObject(s) && typeof s.at === 'number' && validStoredStamp(s.at)); }
  catch (e) { showToast('⚠️ 无法读取快照：' + e.message); return []; }
}
async function restoreSnapshot(at) {
  const snap = listSnapshots().find(s => s.at === at);
  if (!snap) { showToast('⚠️ 快照不存在'); return; }
  let candidate;
  try { candidate = parseBackupText(snap.payload, true); }
  catch (e) { showToast('⚠️ 无法恢复快照：' + e.message, 8500); return false; }
  // v8.10: 原生 confirm 改页内确认弹窗（WebView 会静默吞 confirm）
  const okSnap = await confirmModal({
    icon: '⏳', title: '恢复快照', danger: true, okText: '恢复',
    text: '恢复到该快照将覆盖当前全部目标流，是否继续？',
    sub: '快照只含目标树；保留当前历史，仅解除本次替换造成的活跃悬空引用。',
  });
  if (!okSnap || !applyStorageRestore(candidate)) return false;
  showToast('↩ 已恢复到快照');
  return true;
}
/* 文件落盘：File System Access API（Chrome/Edge 桌面）。handle 存 IndexedDB，save 时节流自动写。
   落盘文件可被 Syncthing / 网盘同步，实现 local-first 多设备同步（不绑云账号）。 */
const FS_DB = 'goalflow-fs', FS_STORE = 'handles', FS_KEY = 'backupFile';
const FS_WRITE_INTERVAL = 5 * 60 * 1000;
let _fsHandle = null, _fsLastWrite = 0;
let _fsWriteQueue = Promise.resolve(false);
function fsSupported() { return typeof window.showSaveFilePicker === 'function' && typeof indexedDB !== 'undefined'; }
function idbOpen() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(FS_DB, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(FS_STORE)) r.result.createObjectStore(FS_STORE); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idbGet(key) { const db = await idbOpen(); return new Promise((res, rej) => { const t = db.transaction(FS_STORE, 'readonly').objectStore(FS_STORE).get(key); t.onsuccess = () => res(t.result); t.onerror = () => rej(t.error); }); }
async function idbSet(key, val) { const db = await idbOpen(); return new Promise((res, rej) => { const t = db.transaction(FS_STORE, 'readwrite').objectStore(FS_STORE).put(val, key); t.onsuccess = () => res(); t.onerror = () => rej(t.error); }); }
async function idbDel(key) { const db = await idbOpen(); return new Promise((res, rej) => { const t = db.transaction(FS_STORE, 'readwrite').objectStore(FS_STORE).delete(key); t.onsuccess = () => res(); t.onerror = () => rej(t.error); }); }
async function fsInit() {
  if (!fsSupported()) return;
  try { _fsHandle = (await idbGet(FS_KEY)) || null; } catch (e) { _fsHandle = null; }
}
async function fsGranted(handle, request) {
  if (!handle) return false;
  const opts = { mode: 'readwrite' };
  try {
    if (await handle.queryPermission(opts) === 'granted') return true;
    if (request && await handle.requestPermission(opts) === 'granted') return true;
  } catch (e) { }
  return false;
}
async function fsWrite(force) {
  const handle = _fsHandle;
  if (!handle) return false;
  const pending = _fsWriteQueue.then(() => writeFullBackupFile(handle, force));
  _fsWriteQueue = pending.catch(() => false);
  return pending;
}
async function writeFullBackupFile(handle, force) {
  if (handle !== _fsHandle) return false;
  const now = Date.now();
  if (!force && now - _fsLastWrite < FS_WRITE_INTERVAL) return false;
  let writable;
  try {
    if (!await fsGranted(handle, force) || handle !== _fsHandle) return false;
    const payload = JSON.stringify(fullBackupPayload());
    writable = await handle.createWritable();
    await writable.write(payload);
    await writable.close();
    _fsLastWrite = now;
    return true;
  } catch (e) {
    if (writable) { try { await writable.abort(); } catch (_) { } }
    console.warn('[GoalFlow] 文件落盘失败', e);
    showToast('⚠️ 文件落盘失败：' + e.message, 8500);
    return false;
  }
}
async function chooseBackupFile() {
  if (!fsSupported()) { showToast('⚠️ 当前环境不支持文件落盘（需 Chrome/Edge 桌面版，且经 http(s) 打开）'); return; }
  const previous = _fsHandle;
  try {
    const handle = await window.showSaveFilePicker({ suggestedName: 'goalflow-data.json', types: [{ description: 'GoalFlow 数据', accept: { 'application/json': ['.json'] } }] });
    _fsHandle = handle;
    if (!await fsWrite(true)) { _fsHandle = previous; showToast('⚠️ 未绑定：未能写入完整备份'); return; }
    await idbSet(FS_KEY, handle);
    showToast('✅ 已绑定备份文件，之后自动落盘');
  } catch (e) { _fsHandle = previous; if (e && e.name !== 'AbortError') showToast('⚠️ 绑定失败'); }
}
async function fsLoadFromFile() {
  if (!fsSupported()) { showToast('⚠️ 当前环境不支持文件读取'); return; }
  try {
    const [handle] = await window.showOpenFilePicker({ types: [{ description: 'GoalFlow 数据', accept: { 'application/json': ['.json'] } }] });
    const file = await handle.getFile();
    await importBackupText(await file.text());
  } catch (e) { if (e && e.name !== 'AbortError') showToast('⚠️ 读取失败'); }
}
async function fsUnbind() {
  _fsHandle = null;
  try { await idbDel(FS_KEY); } catch (e) { }
  showToast('已解除文件绑定');
}
async function fsStatusText() {
  if (!fsSupported()) return '当前环境不支持文件落盘';
  if (!_fsHandle) return '未绑定文件';
  const ok = await fsGranted(_fsHandle, false);
  return `已绑定：${_fsHandle.name || 'goalflow-data.json'}${ok ? ' · 自动落盘开' : ' · 需重新授权'}`;
}
function ritualTemplate(cycle, draft, last) {
  if (cycle === 'month') return [
    { k: 'highlight', label: '① 本月高光时刻', hint: '自动汇集完成叶子，可删改。', type: 'area', def: last.highlight || draft.wins },
    { k: 'lesson', label: '② 本月最大教训', type: 'area' },
    { k: 'theme', label: '③ 下月一个主题词', type: 'area' },
    { k: 'next', label: '④ 下周期调整行动', hint: '每行一条——保存后进入晨计划待确认（PDCA 的 Act）', type: 'area', def: last.next || '' },
  ];
  if (cycle === 'quarter') return [
    { k: 'okr', label: '① OKR / KR 得分（0–10）', hint: '对照数据概览中的目标进度。', type: 'area' },
    { k: 'align', label: '② 与年度目标对齐了吗？', type: 'area' },
    { k: 'bet', label: '③ 下季一个战略赌注', type: 'area' },
    { k: 'next', label: '④ 下周期调整行动', hint: '每行一条——保存后进入晨计划待确认（PDCA 的 Act）', type: 'area', def: last.next || '' },
  ];
  return [
    { k: 'pause_done', label: '开场 · 暂停 10 秒', hint: '闭眼深呼吸。', type: 'check', checked: !!last.pause_done },
    { k: 'gold', label: '① 金线推进？', hint: '周回顾 · 三问', type: 'area', def: draft.gold },
    { k: 'core', label: '② 核心投入几成？', hint: '对照核心 vs 救火', type: 'area', def: draft.core },
    { k: 'block', label: '③ 下周深潜块？', hint: '何时 · 做什么 · 如何守住', type: 'area', def: last.block || '' },
    { k: 'exec', label: '④ 执行 / 偏差反馈', hint: '本周完成与估实差异，可改', type: 'area', def: draft.exec },
    { k: 'wins', label: '附加 · 本周小赢', type: 'area', def: draft.wins },
    { k: 'next', label: '⑤ 下周期调整行动', hint: '每行一条——保存后进入晨计划待确认（PDCA 的 Act）', type: 'area', def: last.next || '' },
    { k: 'commit', label: '收尾 · 一句承诺', type: 'area' },
  ];
}
function reviewCycleLabel(c) { return c === 'week' ? '周回顾' : c === 'month' ? '月回顾' : '季回顾'; }
function reviewChecklistHtml() {
  const someday = inboxItems().filter(i => i.status === 'someday');
  const parked = parkedEntries().filter(e => !workflowById(e.wfId)?.archived);
  const attention = attentionStaleOverdue();
  const overdue = attention.od.filter(e => !isNodeParked(e.node));
  const stale = attention.stale.filter(e => !isNodeParked(e.node));
  const attr = id => esc(id).replace(/"/g, '&quot;');
  const group = (label, entries, render) => entries.length ? `<details class="wr-fold" open>
    <summary>${label} · ${entries.length} 项</summary><ul class="rc-list">${entries.map(render).join('')}</ul></details>` : '';
  const row = (text, acts, due = false) => `<li class="rc-row${due ? ' rc-due' : ''}">
    <span class="rc-t">${esc(text)}</span>${acts ? `<span class="rc-acts">${acts}</span>` : ''}</li>`;
  const label = e => `${e.wfName || '未命名项目'} · ${e.node.text}`;
  const list = [
    group('逾期未完成', overdue, e => row(`${label(e)} · 已逾期 ${-e.node.daysLeft} 天`, '', true)),
    group('等待与阻塞', parked, e => {
      const n = e.node, due = followUpDue(n);
      const status = isNodeWaiting(n) ? (due ? '需催办' : '等待中') : '阻塞中';
      const follow = isNodeWaiting(n) ? `<button type="button" class="gf-btn gf-btn--sm" data-rc-fu="${attr(n.id)}" data-wf="${attr(e.wfId)}" title="顺延 3 天">已催办</button>` : '';
      return row(`${label(e)} · ${status}${n.waitNote ? ' · ' + n.waitNote : ''}${n.overdue ? ' · 已逾期' : ''}`,
        `${follow}<button type="button" class="gf-btn gf-btn--sm" data-rc-unpark="${attr(n.id)}" data-wf="${attr(e.wfId)}">解除</button>`, due);
    }),
    group('停滞预警', stale, e => row(`${label(e)} · ${e.days >= 999 ? '从未激活' : e.days + ' 天无动静'}`,
      `<button type="button" class="gf-btn gf-btn--sm" data-rc-stale="${attr(e.node.id)}" data-wf="${attr(e.wfId)}">激活</button>`)),
    group('以后再说', someday, it => row(it.text, `<button type="button" class="gf-btn gf-btn--sm" data-rc-task="${attr(it.id)}">转到今天</button>
      <button type="button" class="gf-btn gf-btn--sm" data-rc-trash="${attr(it.id)}">丢弃</button>`)),
  ].join('');
  return `<p class="hint">复盘清单显示当前状态，周、月、季共用。处理后立即生效。</p>
    <div class="rc-wrap">${list || '<p class="wr-empty">目前没有需要处理的事项。</p>'}</div>`;
}
function bindReviewChecklist(overlay, cycle) {
  const bind = (selector, update) => overlay.querySelectorAll(selector).forEach(b => {
    b.onclick = () => { if (update(b.dataset)) openReview(cycle); };
  });
  bind('[data-rc-task]', d => clarifyInbox(d.rcTask, 'task'));
  bind('[data-rc-trash]', d => clarifyInbox(d.rcTrash, 'trash'));
  bind('[data-rc-fu]', d => commitNodeFields(d.wf, d.rcFu, { followUpAt: Date.now(), followUp: dateKey(addDays(today0(), 3)) }));
  bind('[data-rc-unpark]', d => commitNodeFields(d.wf, d.rcUnpark, { status: '', waitNote: '', followUp: '' }));
  bind('[data-rc-stale]', d => activateStale(d.wf, d.rcStale));
}
function openReview(cycle) {
  cycle = cycle || 'week';
  const ws = document.getElementById('reviewWorkspace');
  if (!ws) return;
  _reviewCycle = cycle;
  const pr = periodRange(cycle);
  // 草稿仅属于当前回顾工作区；切周期、处理待办重绘时保留，离开页面即释放。
  if (!ws.reviewDrafts) ws.reviewDrafts = new Map();
  const fields = () => ws.querySelectorAll('[data-k]');
  if (ws.reviewKey) {
    ws.reviewDrafts.set(ws.reviewKey, {
      tab: ws.querySelector('.wr-tab.on')?.dataset?.tab,
      values: new Map([...fields()].map(el => [el.dataset.k, el.type === 'checkbox' ? el.checked : el.value])),
    });
  }
  ws.reviewKey = `${cycle}:${pr.key}`;
  const restored = ws.reviewDrafts.get(ws.reviewKey);
  const store = REVIEW_STORE[cycle];
  const last = (state.meta[store] || []).find(r => (r.period || r.week) === pr.key) || {};
  const st = computePeriodStats(cycle);
  const projects = activeWorkflows().filter(w => w.nodes?.some(n => !n.parentId));
  const actionLines = text => String(text || '').split(/\n+/).map(s => s.trim().replace(/^(?:[-·]|\d+[.、)])\s*/, '')).filter(Boolean);
  const samePeriod = a => a && a.fromCycle === cycle && a.period === pr.key && !a.sourceNodeId;
  const previousLines = actionLines(last.next);
  const previousOwners = new Set((state.meta.pendingActions || []).filter(a =>
    samePeriod(a) && a.source === 'review-next' && previousLines.includes(a.text) && a.wfId).map(a => a.wfId));
  const previousWf = last.nextWfId || (last.nextActionsTagged
    ? (previousOwners.size === 1 ? [...previousOwners][0] : '') : state.activeWorkflowId);
  const target = previousWf || (!previousOwners.size ? state.activeWorkflowId : '');
  const projectSelect = `<label class="wr-field"><span class="wr-fl">下一步行动所属项目</span>
    <select class="gf-input" id="wrNextWf" data-k="nextWfId">
      <option value="">请选择可用项目</option>
      ${projects.map(w => `<option value="${esc(w.id).replace(/"/g, '&quot;')}"${w.id === target ? ' selected' : ''}>${esc(w.name || '未命名项目')}</option>`).join('')}
    </select></label>`;
  const draft = autoWeekDraft(st, last);
  const ritual = ritualTemplate(cycle, draft, last);
  const lp = st.leafProg;
  const okrHtml = (st.okrNodes && st.okrNodes.length) ? `<details class="wr-fold"><summary>📈 OKR · 习惯进度</summary><ul class="wr-okr">${st.okrNodes.map(n => {
    const mp = metricProgress(n); if (!mp) return '';
    const pace = paceStatus(n);
    const conf = n.role === 'KR' && n.conf ? ` · 信心 ${n.conf}/5${n.confNote ? '（' + esc(n.confNote) + '）' : ''}` : '';
    return `<li>${esc(n.text)} · ${mp.done}/${mp.tgt}（${mp.pct}%）${pace ? ` · 节奏 Δ${pace.ahead >= 0 ? '+' : ''}${pace.ahead}` : ''}${conf}</li>`;
  }).join('')}</ul></details>` : '';
  // 月/季回顾：「目标前进了没有」——与叶子完成率分开看（含补行动操作，默认展开）
  const movedHtml = (cycle !== 'week' && st.okrNodes && st.okrNodes.length) ? `
    <details class="wr-fold" open><summary>🎯 目标前进了没有（${pr.label}）</summary>
    <div class="wr-moved">
      ${st.progressed.length ? `<div class="wr-moved-sec ok">✅ 有前进 ${st.progressed.length} 项<ul>${st.progressed.map(({ n, wfName }) => `<li>${wfName ? esc(wfName) + ' · ' : ''}${esc(n.text)}${n.role === 'KR' && n.conf ? ` · 信心${n.conf}/5` : ''}</li>`).join('')}</ul></div>` : ''}
      ${st.stalled.length ? `<div class="wr-moved-sec warn">⏸ 还在原地 ${st.stalled.length} 项<ul>${st.stalled.map(({ n, wfId, wfName }) => `<li>${wfName ? esc(wfName) + ' · ' : ''}${esc(n.text)} <button type="button" class="gf-btn gf-btn--sm" data-mvact="${esc(n.id).replace(/"/g, '&quot;')}" data-wf="${esc(wfId).replace(/"/g, '&quot;')}" title="给这个目标补一条下周期行动（进晨计划待确认）">→ 补行动</button></li>`).join('')}</ul></div>` : ''}
      ${!st.progressed.length && !st.stalled.length ? '<div class="wr-empty">该周期没有可判定的目标。</div>' : ''}
    </div></details>` : '';
  const wrBody = `<div class="review-nav-stack">
      <nav class="ins-subnav wr-cycle" role="tablist" aria-label="回顾周期">
      ${['week', 'month', 'quarter'].map(c => `<button type="button" class="ins-subnav-tab wr-ctab${cycle === c ? ' on' : ''}" role="tab" id="wrCycle-${c}" aria-selected="${cycle === c}" aria-pressed="${cycle === c}" data-cycle="${c}">${reviewCycleLabel(c)}</button>`).join('')}
    </nav>
    <nav class="ins-subnav wr-tabs" role="tablist" aria-label="回顾内容">
      <button type="button" class="ins-subnav-tab wr-tab on" role="tab" id="wrTab-stats" aria-selected="true" aria-pressed="true" data-tab="stats">数据概览</button>
      <button type="button" class="ins-subnav-tab wr-tab" role="tab" id="wrTab-pending" aria-selected="false" aria-pressed="false" data-tab="pending">待处理事项</button>
      <button type="button" class="ins-subnav-tab wr-tab" role="tab" id="wrTab-ritual" aria-selected="false" aria-pressed="false" data-tab="ritual">总结与下一步</button>
    </nav>
    </div>
    <p class="hint review-page-sub" id="reviewPageSub">${pr.label}${pr.start && pr.end && typeof dateKey === 'function' && typeof addDays === 'function' ? ` · ${dateKey(pr.start)} 至 ${dateKey(addDays(pr.end, -1))}` : ''} · 全部未归档项目 · 仅存本机</p>
    <div class="wr-pane on" data-pane="stats" role="tabpanel" aria-labelledby="wrTab-stats">
      <h2 class="review-pane-title">数据概览</h2>
      ${(() => {
      // v6.5 承诺卡对照：周回顾开篇先展示「你当时承诺了什么」
      if (cycle !== 'week') return '';
      const wk = weekKey();
      const plan = (state.meta.weekPlans || {})[wk];
      if (!plan || !(plan.rocks || []).length) return '';
      // 打开回顾时仍用 live；保存后历史读 rocksDoneSnapshot
      const rows = plan.rocks.map(r => {
        const stRock = rockDoneFromSnapOrLive(r, null);
        return `<li class="${stRock.done ? 'ok' : 'miss'}">${stRock.done ? '✅' : '○'} ${esc(workflowById(r.wfId)?.name || '原项目不可用')} · ${esc(stRock.text || r.text)}${!r.wfId ? '（旧记录未标项目）' : ''}</li>`;
      }).join('');
      const doneN = plan.rocks.filter(r => rockDoneFromSnapOrLive(r, null).done).length;
      return `<div class="wr-commit${doneN === plan.rocks.length ? ' all' : ''}">
          <div class="wr-commit-h">📜 本周承诺卡 · 履约 ${doneN}/${plan.rocks.length}${plan.committedAt ? ' · 承诺于 ' + new Date(plan.committedAt).toLocaleDateString() : ''}</div>
          ${plan.intent ? `<div class="wr-commit-intent">「${esc(plan.intent)}」</div>` : ''}
          <ul class="wr-commit-list">${rows}</ul>
        </div>`;
    })()}
      <div class="wr-stats-grid">
        <div class="wr-stat"><div class="wr-k">${pr.label}完成</div><div class="wr-v">${st.total}</div><div class="wr-h">含执行记录<br>同任务同日去重</div></div>
        <div class="wr-stat"><div class="wr-k">核心象限占比</div><div class="wr-v gold">${st.corePct}%</div><div class="wr-h">完成项里重要不紧急</div></div>
        <div class="wr-stat"><div class="wr-k">当前待办</div><div class="wr-v">${st.pending}</div><div class="wr-h">⚡快速赢 ${st.quickWins}</div></div>
        <div class="wr-stat"><div class="wr-k">当前全树完成率</div><div class="wr-v">${lp ? lp.pct : 0}%</div><div class="wr-h">${lp ? lp.done + '/' + lp.total : '—'}</div></div>
      </div>
      <div class="gf-review-projects">${st.projects.map(p => `<div class="gf-review-project"><b>${esc(p.name || '未命名项目')}</b>
        <span>${pr.label}完成 ${p.completed} · 当前待办 ${p.pending}</span></div>`).join('')}</div>
      <div class="wr-gold ${st.goldMoved ? 'ok' : 'warn'}">${st.goldMoved ? '★ 金线有推进' : '○ 金线待激活'} · ${esc((st.goldDetail || '').split('\n')[0])}</div>
      <div class="wr-bars-title">核心 vs 救火</div>
      <div class="wr-bar-row"><span class="wr-lbl">核心</span><div class="wr-bar"><i style="width:${st.coreVsFire.corePct}%;background:${PALETTE_UR[0]}"></i></div><span class="wr-num">${st.coreVsFire.core}</span></div>
      <div class="wr-bar-row"><span class="wr-lbl">救火</span><div class="wr-bar"><i style="width:${st.coreVsFire.firePct}%;background:${PALETTE_UR[4]}"></i></div><span class="wr-num">${st.coreVsFire.fire}</span></div>
      ${(() => {
      // v8.36: Q2 与回顾同窗（日历周/月/季），不再用滚动近 N 天
      const a = (st.range && st.range.start) ? timeAuditBetween(st.range.start, st.range.end) : timeAudit(7);
      const tgt = (state.meta && state.meta.q2Target) || 50;
      const p = a.catTotal ? Math.round((a.byCat.core || 0) / a.catTotal * 100) : 0;
      return a.catTotal ? `<div class="wr-bar-row" title="${esc(st.label || pr.label)}实际投入（执行记录）中 Q2 重要不紧急占比"><span class="wr-lbl">Q2 时间</span><div class="wr-bar"><i style="width:${p}%;background:${p >= tgt ? 'var(--ur3)' : 'var(--ur4)'}"></i></div><span class="wr-num">${p}% / 目标 ${tgt}%</span></div>` : '';
    })()}
      ${okrHtml}
      ${movedHtml}
      ${st.estSum ? `<div class="wr-h" style="margin:8px 0">预估 ${st.estSum} 分 · 实计 ${st.actSum} 分</div>` : ''}
      <details class="wr-fold"><summary>📊 完成明细 · 四象限（${st.total} 项）</summary>
      ${st.total ? weekStatsBarsHtml(st) : '<div class="wr-empty">该周期尚无完成记录。</div>'}
      ${st.completedTexts.length ? `<div class="wr-done-list"><ul>${st.completedTexts.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
      </details>
    </div>
    <div class="wr-pane" data-pane="pending" role="tabpanel" aria-labelledby="wrTab-pending"><h2 class="review-pane-title">待处理事项</h2>${reviewChecklistHtml()}</div>
    <div class="wr-pane" data-pane="ritual" role="tabpanel" aria-labelledby="wrTab-ritual">
      <h2 class="review-pane-title">总结与下一步</h2>
      <div class="wr-ritual">${ritual.map(q => {
      if (q.type === 'check') return `<label class="wr-check"><input type="checkbox" data-k="${q.k}" ${q.checked ? 'checked' : ''}><span><b>${q.label}</b><br><span class="wr-hint">${q.hint || ''}</span></span></label>`;
      return `${q.k === 'next' ? projectSelect : ''}<label class="wr-field"><span class="wr-fl">${q.label}</span>${q.hint ? `<span class="wr-hint">${q.k === 'next' ? '每行一条，最多 5 条。保存后在晨计划中确认。' : q.hint}</span>` : ''}
          <textarea data-k="${q.k}" rows="2">${esc(last[q.k] ?? q.def ?? '')}</textarea></label>`;
    }).join('')}</div>
    </div>`;
  ws.innerHTML = `${wrBody}<div class="modal-foot review-ws-foot">
      <button type="button" class="gf-btn gf-btn--ghost" id="wrCancel">取消</button>
      <button type="button" class="gf-btn gf-btn--primary" id="wrSave">保存${reviewCycleLabel(cycle)}</button>
    </div>`;
  if (typeof currentView === 'function' && currentView() !== 'review') {
    _reviewReturnView = currentView();
    switchView('review');
  }
  ws.querySelectorAll('.wr-ctab').forEach(b => b.onclick = () => openReview(b.dataset.cycle));
  ws.querySelectorAll('.wr-tab').forEach(btn => {
    btn.onclick = () => {
      ws.querySelectorAll('.wr-tab').forEach(b => {
        const on = b === btn;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-selected', String(on));
      });
      ws.querySelectorAll('.wr-pane').forEach(p => p.classList.toggle('on', p.dataset.pane === btn.dataset.tab));
    };
  });
  if (restored) {
    fields().forEach(el => {
      if (!restored.values.has(el.dataset.k)) return;
      el[el.type === 'checkbox' ? 'checked' : 'value'] = restored.values.get(el.dataset.k);
    });
    if (restored.tab) ws.querySelector(`.wr-tab[data-tab="${restored.tab}"]`)?.click();
  }
  const cancelBtn = ws.querySelector('#wrCancel');
  if (cancelBtn) cancelBtn.onclick = () => leaveReviewWorkspace({ focusOpener: true });
  bindReviewChecklist(ws, cycle);
  // 月/季回顾：给停滞目标补行动（进晨计划待确认，PDCA Act）——行内输入，替代原生 prompt
  ws.querySelectorAll('[data-mvact]').forEach(b => b.onclick = () => {
    const wfId = b.dataset.wf, sourceNodeId = b.dataset.mvact;
    const n = nodeInWorkflow(wfId, sourceNodeId);
    if (!n) { showToast('该目标已不可用，未加入晨计划。'); return; }
    const li = b.closest('li'); if (!li || li.querySelector('.wr-mv-input')) return;
    const box = document.createElement('span'); box.className = 'wr-mv-input';
    box.innerHTML = '<input class="gf-input"><button type="button" class="gf-btn gf-btn--sm gf-btn--primary">加入</button><button type="button" class="gf-btn gf-btn--sm gf-btn--ghost">×</button>';
    li.appendChild(box);
    const inp = box.querySelector('input');
    inp.value = '推进：' + n.text.slice(0, 20);
    const [okB, cancelB] = box.querySelectorAll('button');
    inp.focus(); inp.select();
    cancelB.onclick = () => box.remove();
    const commit = () => {
      const v = inp.value.trim();
      if (!v) { inp.focus(); return; }
      if (nodeInWorkflow(wfId, sourceNodeId) !== n) { showToast('该目标已不可用，未加入晨计划。'); return; }
      ensureScoreMeta();
      const previous = state.meta.pendingActions;
      state.meta.pendingActions = previous.concat({ id: 'pa' + Date.now() + Math.floor(Math.random() * 1000), text: v, fromCycle: cycle, period: pr.key, status: 'pending', createdAt: Date.now(), wfId, sourceNodeId });
      if (!saveMeta()) { state.meta.pendingActions = previous; return; }
      box.remove();
      b.textContent = '✓ 已加入晨计划'; b.disabled = true;
    };
    okB.onclick = commit;
    inp.onkeydown = e => { submitOnEnter(e, commit); if (e.key === 'Escape') box.remove(); };
  });
  const saveBtn = ws.querySelector('#wrSave');
  if (saveBtn) saveBtn.onclick = () => {
    if (periodRange(cycle).key !== pr.key) { showToast('周期已变化，请重新打开回顾'); return; }
    const wfId = ws.querySelector('#wrNextWf').value;
    const undoFields = [captureFields(state.meta, [store, 'pendingActions'])];
    const entry = {
      cycle, period: pr.key, week: cycle === 'week' ? pr.key : undefined, savedAt: new Date().toISOString(),
      nextActionsTagged: true, nextWfId: wfId,
      statsSnapshot: { total: st.total, corePct: st.corePct, byCat: st.byCat }
    };
    ws.querySelectorAll('textarea[data-k]').forEach(ta => { entry[ta.dataset.k] = ta.value.trim(); });
    ws.querySelectorAll('input[type=checkbox][data-k]').forEach(cb => { entry[cb.dataset.k] = cb.checked; });
    const lines = [...new Set(actionLines(entry.next))];
    if (lines.length > 5 || (lines.length && !activeWorkflows().some(w => w.id === wfId && w.nodes?.some(n => !n.parentId)))) {
      ws.querySelector('[data-tab="ritual"]').click();
      showToast(lines.length > 5 ? '下一步行动最多 5 条，请调整后再保存' : '请为行动选择有目标树的可用项目');
      return;
    }
    // v8.36: 周回顾落库时冻结大石头履约，避免历史页被后续勾选/复位改写
    if (cycle === 'week') {
      const plan = (state.meta.weekPlans || {})[pr.key];
      if (plan && (plan.rocks || []).length) {
        undoFields.push(captureFields(plan, ['rocksDoneSnapshot', 'reviewedAt']));
        entry.rocksDoneSnapshot = rocksDoneSnapshot(plan.rocks);
        plan.rocksDoneSnapshot = entry.rocksDoneSnapshot;
        plan.reviewedAt = Date.now();
      }
    }
    const arr = state.meta[store] || [];
    state.meta[store] = arr.filter(r => (r.period || r.week) !== pr.key);
    state.meta[store].push(entry);
    // PDCA · Act：把「下周期调整行动」落到晨计划待确认队列
    ensureScoreMeta();
    const previousSavedAt = Date.parse(last.savedAt);
    const legacyNext = last.nextActionsTagged ? [] : previousLines.slice(0, 5);
    const sameReview = a => previousWf && samePeriod(a) && a.wfId === previousWf;
    const legacyMatches = new Set();
    // 旧版在同一保存回调追加整批行动。文本、时刻和数量均能对上才归入该批次。
    for (const text of new Set(legacyNext)) {
      const candidates = state.meta.pendingActions.filter(a => sameReview(a) && !a.source && a.text === text
        && Number.isFinite(a.createdAt) && a.createdAt >= previousSavedAt && a.createdAt - previousSavedAt < 1000);
      if (candidates.length === legacyNext.filter(line => line === text).length) {
        candidates.forEach(a => legacyMatches.add(a));
      }
    }
    state.meta.pendingActions = state.meta.pendingActions.flatMap(a => {
      const legacy = legacyMatches.has(a);
      if (!sameReview(a) || a.status !== 'pending' || !previousLines.includes(a.text) || (a.source !== 'review-next' && !legacy)) return [a];
      return wfId === previousWf && lines.includes(a.text) ? [legacy ? { ...a, source: 'review-next' } : a] : [];
    });
    const added = lines.filter(text => !state.meta.pendingActions.some(a => samePeriod(a) && a.wfId === wfId
      && a.source === 'review-next' && a.text === text && (a.status === 'pending' || a.status === 'adopted')));
    added.forEach(text => {
      state.meta.pendingActions.push({ id: 'pa' + Date.now() + Math.floor(Math.random() * 1000), text, fromCycle: cycle, period: pr.key, status: 'pending', createdAt: Date.now(), wfId, source: 'review-next' });
    });
    if (!saveMeta()) { undoFields.forEach(undo => undo()); return; }
    _viewStale.history = true;
    leaveReviewWorkspace({ focusOpener: true });
    renderReviewBanner();
    showToast('💾 ' + reviewCycleLabel(cycle) + '已保存（本机）' + (added.length ? ` · ${added.length} 条调整行动已加入晨计划待确认` : ''));
  };
}
function openWeekReview() {
  _reviewOpenerEl = isMobileLayout() && document.activeElement?.closest?.('#sideDrawer')
    ? document.getElementById('btnDrawer') : document.activeElement;
  openReview('week');
}

/* ============ 早晚仪式闹钟（晨计划 / 晚总结） ============ */
function tickRitualAlarms() {
  ensureScoreMeta();
  const r = state.meta.ritual;
  if (!r || r.on === false) return;
  // 只在能展示时消费一个提醒；其余由下一次轮询/唤醒接续，不覆盖正在填写的内容。
  if ((_weekPlanOpen && _todaySubview !== 'hub') || currentView() === 'review' || document.querySelector('.modal-mask.show, #sideDrawer.open')) return;
  if (!state.meta.alarmFired) state.meta.alarmFired = {};
  const dk = dateKey();
  const now = new Date();
  const mark = key => {
    const undo = captureFields(state.meta.alarmFired, [key]);
    state.meta.alarmFired[key] = true;
    if (saveMeta()) return true;
    undo();
    return false;
  };
  const due = time => validStoredTime(time) && now.getHours() * 60 + now.getMinutes() >= hmToMin(time);
  // 晚间首次打开不再补弹已经过时的晨计划。
  if (due(r.evening)) {
    const key = 'ritual|' + dk + '|evening';
    if (!state.meta.alarmFired[key] && mark(key)) openRitualModal('evening');
    return;
  }
  // 周一晨间：未排本周重点只提醒，不展开占满首屏的周计划区
  const wk = weekKey();
  if (now.getDay() === 1 && !state.meta.weekPlans?.[wk] && !state.meta.alarmFired['weekplan|' + wk] && due(r.morning || '08:30')) {
    if (mark('weekplan|' + wk)) showToast('本周重点还没定，可在今日顶部选 1–5 件');
    return;
  }
  const key = 'ritual|' + dk + '|morning';
  if (due(r.morning) && !state.meta.alarmFired[key] && mark(key)) openRitualModal('morning');
}
function openRitualModal(kind) {
  if (!document.getElementById('ritualModal')) return;
  if (!ensureCurrentDay()) return;
  const dk = dateKey();
  const sameDay = () => dateKey(new Date()) === dk && dateKey() === dk;
  const checkMorning = () => {
    if (sameDay()) return true;
    showToast('日期已变化，请重新打开晨计划', 0);
    return false;
  };
  closeRitualModal();
  let overlay;
  let ritualFocus = '#rtAdjust';
  const mount = html => {
    _ritualApi = openModalMask('ritualModal', html, {
      closeId: 'rtClose', focusSelector: ritualFocus, onClose: () => { _ritualApi = null; },
    });
    return _ritualApi?.overlay;
  };
  ensureScoreMeta();
  const ts = todayScore();
  if (kind === 'morning') {
    const yd = new Date(); yd.setDate(yd.getDate() - 1);
    const yEntries = (state.meta.scoreLog[dateKey(yd)] || { entries: [] }).entries;
    const yTotal = yEntries.reduce((a, e) => a + (e.score || 0), 0);
    // 只向用户确认仍在今日候选池内的预选；不为预览改写池外任务。
    const pool = todaySchedulePoolAll();
    syncTop(pool);
    let mitEntry = resolveTodayStreamMit(pool).mitEntry;
    // v6.3 昨晚预选的 MIT 优先（Ivy Lee：晨间只需确认，不再决策）
    const tmPre = state.meta.tomorrowMit;
    let preMit = null;
    if (tmPre && tmPre.forDate === dk && tmPre.nodeId) {
      preMit = heroGlobalCandidates(pool).find(e => e.wfId === tmPre.wfId && e.node.id === tmPre.nodeId);
      if (preMit) mitEntry = preMit;
    }
    const d = dayPlanFeasibilityAll();
    const wk = weekKey();
    const hasPlan = !!(state.meta.weekPlans && state.meta.weekPlans[wk]);
    const pendings = (state.meta.pendingActions || []).filter(a => a.status === 'pending').slice(0, 3);
    const morningDraft = todayScheduleDraft({ pool, placeUnscheduled: true });
    const proposals = new Map(morningDraft.rows.map(r => [r.node, r]));
    const untimedN = morningDraft.rows.filter(r => !r.node._overflow && !r.to).length;
    const listHtml = pool.filter(ent => !ent.node._overflow).map(ent => {
      const n = ent.node;
      const row = proposals.get(n);
      const t = esc(proposedStartLabel(n.time, row?.to, row?.reason || '不指定时刻'));
      return `<div class="rt-row"><span class="rt-t">${ent.isWfTop ? '★ ' : ''}${esc(n.text)}</span><span class="rt-m">${t}${n.estimateMinutes ? ` · ${n.estimateMinutes}′` : ''}${ent.wfName ? ` · ${esc(ent.wfName)}` : ''}</span></div>`;
    }).join('');
    const pendingHtml = pendings.length ? `<div class="rt-pend"><div class="rt-pend-h">📋 回顾调整行动 · 待确认（PDCA → Act）</div>${pendings.map(pa =>
      `<div class="rt-row"><span class="rt-t">${esc(pa.text)}</span><span class="rt-m">${esc(workflowById(pa.wfId)?.name || '原项目不可用')} · ${reviewCycleLabel(pa.fromCycle)}</span>
        <button type="button" class="gf-btn gf-btn--sm gf-btn--primary" data-adopt="${pa.id}">采纳</button>
        <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" data-skip="${pa.id}">跳过</button></div>`).join('')}</div>` : '';
    const ifthenHtml = mitEntry ? (
      mitEntry.node.ifThen
        ? `<div class="rt-ifthen has">🛡 MIT 预案：${esc(mitEntry.node.ifThen)}</div>`
        : `<div class="rt-ifthen"><span>🛡 给 MIT 补一句障碍预案：</span><input id="rtIfThen" class="gf-input" placeholder="如果[障碍]，我就[应对]"><button type="button" class="gf-btn gf-btn--sm" id="rtIfThenSave">存</button></div>`
    ) : '';
    const staleAlerts = stagnationAlerts(STALE_DAYS).slice(0, 3);
    const staleHtml = staleAlerts.length ? `<div class="rt-stale"><div class="rt-stale-h">⚠️ 停滞预警 · ${STALE_DAYS} 天+ 无动静</div>${staleAlerts.map(a =>
      `<div class="rt-row"><span class="rt-t">${esc(a.node.text)}</span><span class="rt-m">${a.days >= 999 ? '从未激活' : a.days + ' 天'} · ${esc(a.wfName)}</span>
        <button type="button" class="gf-btn gf-btn--sm" data-stale-act="${a.node.id}" data-wf="${a.wfId}">⚡ 激活到今日</button></div>`).join('')}</div>` : '';
    // v6.4 提醒给没有触发线索的习惯补 ⚓（习惯叠加）
    const noAnchor = pool.filter(ent => (ent.node.recur || ent.node.role === 'habit') && !ent.node.done && !(ent.node.anchor || '').trim());
    const anchorHtml = noAnchor.length ? `<details class="rt-preview"><summary>⚓ ${noAnchor.length} 个习惯还没设触发线索</summary>
      <div class="hint">「在[既有行为]之后，我就[习惯]」——早餐后/通勤后这类线索，比裸时间承诺更可靠。回今日面板点习惯行尾的 ⚓ 补上。</div></details>` : '';
    // v8.12 仪式历史：打开即快照留痕（⏰ 到点弹出 / 手动打开都算做过晨计划），「📜 历史」页可查；
    // 同一天重复打开只刷新记录时间与 MIT 选择，语义=「今天最后一次看到的晨计划」
    const undoMorning = captureFields(state.meta.morningPlans, [dk]);
    const prior = state.meta.morningPlans[dk]?.mit;
    const keptPre = prior?.pre && prior.wfId === mitEntry?.wfId && prior.nodeId === mitEntry?.node.id;
    state.meta.morningPlans[dk] = {
      at: Date.now(),
      mit: mitEntry ? { wfId: mitEntry.wfId || '', nodeId: mitEntry.node.id, text: mitEntry.node.text, pre: !!preMit || !!keptPre } : null,
      poolN: pool.length, est: d.est, cap: d.cap, pendN: pendings.length
    };
    if (!saveMeta()) undoMorning();
    else {
      _viewStale.history = true;
      if (currentView() === 'history') renderViewGroup('history');
    }
    const part = daypartCopy();
    const mitWhen = mitEntry ? proposedStartLabel(mitEntry.node.time, proposals.get(mitEntry.node)?.to) : '';
    const mornHtml = buildModalHtml({
      wide: true,
      icon: '🌅',
      title: part.ritualTitle,
      sub: `昨日总评分 ${yTotal || '—'} · 今日已收敛 ${pool.length} 项 · 预估 ${d.est}′ / 每日可投入 ${d.cap}′${d.over ? `（超出 ${d.est - d.cap}′，建议删减或顺延）` : ''}${untimedN ? ` · ⚠ ${untimedN} 项窗口已满未排上` : ''}`,
      closeId: 'rtClose',
      bodyClass: 'rt-body',
      body: `${hasPlan ? '' : '<div class="rt-weekplan-tip">本周还没定重点 <button type="button" class="gf-btn gf-btn--sm" id="rtWeekPlan">🗓 先选本周重点</button></div>'}
        ${mitEntry ? `<div class="rt-mit${preMit ? ' pre' : ''}">${preMit ? '<span class="rt-pre-tag">🌙 昨晚预选</span>' : ''}今日 MIT：<b>${esc(mitEntry.node.text)}</b><span class="rt-m"> · ${esc(mitWhen)}</span>${mitEntry.wfName ? `<span class="rt-m"> · ${esc(mitEntry.wfName)}</span>` : ''}${preMit ? `<span class="rt-mit-acts"><button type="button" class="gf-btn gf-btn--sm gf-btn--primary" id="rtMitKeep">✓ 就是它</button><button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="rtMitSwap" title="拒绝昨晚选的明日 MIT，另选一件（不是今日「换一批」）">换预选</button></span>` : ''}</div>` : (pool.length ? `<div class="rt-mit">今日有 ${pool.length} 项，但没有可当全天 MIT 的任务。★ 是各流最重要；习惯和循环不计入 MIT。</div>` : '<div class="rt-mit">还没有 MIT——先解析目标或载入示例。</div>')}
        <div class="hint rt-keep-vs-adjust"><b>保持计划</b>：按预览补未排时刻并进清单。<b>去调整</b>：不强制重排，直接改时间与勾选。</div>
        <div class="hint">确认后只补未排时间，保留已有时刻。默认提前 5 分钟提醒。</div>
        ${ifthenHtml}
        ${staleHtml}
        ${anchorHtml}
        <details class="rt-preview" open><summary>👀 今日排期预览（${pool.length} 项）</summary><div class="rt-list">${listHtml || '<div class="hint">今日清单为空，可先给任务加「今天」或钉时段。</div>'}</div></details>
        ${pendingHtml}`,
      buttons: [
        { id: 'rtAdjust', label: '去调整今日行动', primary: true },
        { id: 'rtOk', label: part.keepLabel, ghost: true },
      ],
    });
    overlay = mount(mornHtml);
    if (!overlay) return;
    /* v8.59：「保持」=确认排程并收工；「调整」=不强制重排，进执行清单改时间/勾选 */
    const finishMorning = (mode) => {
      if (!checkMorning()) return;
      if (mode === 'keep') {
        let result = packTodayExecSchedule({ quiet: true, expected: morningDraft, placeUnscheduled: true });
        if (result.stale) result = packTodayExecSchedule({ quiet: true, placeUnscheduled: true });
        if (result.saveFailed) {
          showToast('⚠️ 保存失败，今日计划未确认，请重试');
          return;
        }
        if (result.stale) { openRitualModal('morning'); return; }
        try { ensureTodayMitHasStartTime({ persist: true }); } catch (eMit) { }
      }
      closeRitualModal();
      try { setTodaySubview('exec'); } catch (e) { }
      if (mode === 'keep') {
        try { afterChange(); } catch (e) { }
        try { showToast('✅ 保持今日计划，开始一天'); } catch (e) { }
        return;
      }
      try { switchView('today'); } catch (e) { }
      try { afterChange(); } catch (e) { }
      try {
        requestAnimationFrame(() => {
          const el = document.getElementById('todaySlots') || document.getElementById('todayPanel');
          if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      } catch (e) { }
      try { showToast('📝 去调整：可改开始时间、删减或换 MIT'); } catch (e) { }
    };
    overlay.querySelector('#rtOk').onclick = () => finishMorning('keep');
    overlay.querySelector('#rtAdjust').onclick = () => finishMorning('adjust');
    const wpBtn = overlay.querySelector('#rtWeekPlan');
    if (wpBtn) wpBtn.onclick = () => {
      closeRitualModal();
      openWeekPlan();
    };
    // v6.3 昨晚预选 MIT：采用 / 换一个
    const keepBtn = overlay.querySelector('#rtMitKeep');
    if (keepBtn && preMit) keepBtn.onclick = () => {
      if (!checkMorning()) return;
      const n = nodeInWorkflow(preMit.wfId, preMit.node.id);
      if (n !== preMit.node || !heroGlobalCandidates().some(e => e.wfId === preMit.wfId && e.node === n)) {
        showToast('预选任务已变化，请重新打开晨计划'); return;
      }
      const undoPin = setGlobalMitPin(preMit.wfId, n.id);
      const undoSkips = captureFields(state.meta.todaySkips, [dk]);
      state.meta.todaySkips[dk] = todaySkipsFor(dk).filter(key => key !== todaySkipKey(preMit.wfId, n.id));
      state.meta.tomorrowMit = null;
      if (!save()) { undoPin(); undoSkips(); state.meta.tomorrowMit = tmPre; return; }
      afterChange();
      openRitualModal('morning');
    };
    const swapBtn = overlay.querySelector('#rtMitSwap');
    if (swapBtn) swapBtn.onclick = () => {
      if (!checkMorning()) return;
      const snapshot = state.meta.morningPlans[dk]?.mit;
      const undoPre = snapshot && captureFields(snapshot, ['pre']);
      if (snapshot) snapshot.pre = false;
      state.meta.tomorrowMit = null;
      if (!saveMeta()) { undoPre?.(); state.meta.tomorrowMit = tmPre; return; }
      openRitualModal('morning');
    };
    const itSave = overlay.querySelector('#rtIfThenSave');
    if (itSave && mitEntry) itSave.onclick = () => {
      if (!checkMorning()) return;
      const inp = overlay.querySelector('#rtIfThen');
      const n = nodeInWorkflow(mitEntry.wfId, mitEntry.node.id);
      if (n && inp && inp.value.trim()) {
        if (!commitNodeFields(mitEntry.wfId, n.id, { ifThen: inp.value.trim() }, mitEntry.node)) return;
        const box = overlay.querySelector('.rt-ifthen');
        if (box) { box.classList.add('has'); box.innerHTML = `🛡 MIT 预案：${esc(n.ifThen)}`; }
      }
    };
    // 行内原地更新：采纳/跳过/激活只改这一行，不重建弹窗（保住滚动位置与输入焦点）
    overlay.querySelectorAll('[data-stale-act]').forEach(b => b.onclick = () => {
      if (!checkMorning()) return;
      if (!activateStale(b.dataset.wf, b.dataset.staleAct)) return;
      b.textContent = '✓ 已激活'; b.disabled = true;
    });
    overlay.querySelectorAll('[data-adopt]').forEach(b => b.onclick = () => {
      if (!checkMorning()) return;
      adoptPendingAction(b.dataset.adopt);
      const pa = (state.meta.pendingActions || []).find(a => a.id === b.dataset.adopt);
      if (!pa || pa.status !== 'adopted') return;
      const row = b.closest('.rt-row');
      const skip = row ? row.querySelector('[data-skip]') : null; if (skip) skip.remove();
      b.textContent = '✓ 已采纳'; b.disabled = true;
    });
    overlay.querySelectorAll('[data-skip]').forEach(b => b.onclick = () => {
      if (!checkMorning()) return;
      const pa = (state.meta.pendingActions || []).find(a => a.id === b.dataset.skip);
      if (!pa || pa.status !== 'pending') { showToast('该行动已变化'); return; }
      pa.status = 'skipped';
      if (!saveMeta()) { pa.status = 'pending'; return; }
      const row = b.closest('.rt-row');
      const adopt = row ? row.querySelector('[data-adopt]') : null; if (adopt) adopt.remove();
      b.textContent = '已跳过'; b.disabled = true;
    });
  } else {
    const undone = todayAggregatedPool({ respectFilter: false }).filter(ent => !ent.node.done);
    const note = (state.meta.dayNotes && state.meta.dayNotes[dk]) || '';
    // v6.3 三件好事（峰终定律：以积极收尾）
    const goods = (state.meta.goodThings && state.meta.goodThings[dk]) || ['', '', ''];
    const goodHtml = `<div class="rt-good-h">✨ 今天值得记住的 3 个时刻</div>
      <div class="rt-good-sub">以积极收尾——你记住的今天是什么样子，由最后这一刻决定</div>
      <div class="rt-good">
        <input class="gf-input rt-good-i" id="rtGood1" placeholder="1. 一件做成的小事 / 一个开心瞬间" value="${esc(goods[0] || '')}">
        <input class="gf-input rt-good-i" id="rtGood2" placeholder="2.（可选）" value="${esc(goods[1] || '')}">
        <input class="gf-input rt-good-i" id="rtGood3" placeholder="3.（可选）" value="${esc(goods[2] || '')}">
      </div>`;
    // v6.3 明日 MIT 预选（Ivy Lee：睡前定好，明早不纠结）
    const tmrDk = dateKey(addDays(today0(), 1));
    const tm0 = state.meta.tomorrowMit;
    const mitCands = heroGlobalCandidates(undone).slice(0, 4);
    let tmSel = (tm0 && tm0.forDate === tmrDk)
      ? undone.find(ent => ent.wfId === tm0.wfId && ent.node.id === tm0.nodeId) : null;
    if (!tmSel && tm0 && tm0.forDate === tmrDk && tm0.nodeId) {
      const n = nodeInWorkflow(tm0.wfId, tm0.nodeId);
      if (isSchedulableExecLeaf(n)) {
        const wf = state.workflows.find(w => w.id === tm0.wfId);
        tmSel = { wfId: tm0.wfId, wfName: (wf && wf.name) || '', node: n };
      }
    }
    const mitPickChecked = ent => tmSel && tmSel.wfId === ent.wfId && tmSel.node.id === ent.node.id;
    if (tmSel && isSchedulableExecLeaf(tmSel.node) && !mitCands.some(mitPickChecked)) mitCands.push(tmSel);
    const mitPickHtml = mitCands.length ? `<div class="rt-pend"><div class="rt-pend-h">🌙 明日 MIT 预选 <span style="font-weight:400;color:var(--muted-2)">（可选，明早确认）</span></div>${mitCands.map((ent, i) =>
      `<label class="rt-row" style="cursor:pointer"><input type="radio" name="rtMitPick" value="${esc(ent.node.id)}" data-wf="${esc(ent.wfId)}"${mitPickChecked(ent) ? ' checked' : ''} style="margin-right:6px;flex-shrink:0"><span class="rt-t">${i === 0 ? '🐸 ' : ''}${esc(ent.node.text)}</span><span class="rt-m">${esc(ent.wfName || '')}</span></label>`).join('')}
      <label class="rt-row"><input type="radio" name="rtMitPick" value="">暂不预选</label></div>` : '';
    const rows = ts.entries.map(e => `<div class="rt-row"><span class="rt-t">${e.kind === 'pomo' ? '🍅' : '✓'} ${esc(e.text)}</span><span class="rt-score">+${e.score}</span><span class="rt-m">${esc(e.reason || '')}</span></div>`).join('');
    // 未完成逐条处置：明天继续 / 改期 / 放弃（借鉴 super-productivity 日终处置）
    // 全量列出待处置项；已处置的收进折叠区，处置动作原地更新行、不重建弹窗（保住滚动位置）
    const dispoRow = ent => {
      const n = ent.node;
      const k = dk + '|' + ent.wfId + '|' + n.id;
      const cur = (state.meta.eveningDispo || {})[k] || '';
      const curLabel = cur === 'continue' ? '→ 明天继续' : cur === 'defer' ? `→ 改期${n.deadline ? '「' + esc(n.deadline) + '」' : ''}` : cur === 'drop' ? '已放弃' : '';
      return `<div class="rt-row dispo${cur ? ' disposed' : ''}" data-dk="${k}" data-wf="${ent.wfId}" data-node="${n.id}">
        <span class="rt-t">${esc(n.text)}</span>
        ${cur ? `<span class="rt-dispo-cur">${curLabel}</span>` : ''}
        <span class="rt-dispo"${cur ? ' style="display:none"' : ''}>
          <button type="button" class="gf-btn gf-btn--sm" data-dispo="continue" title="明天继续（排到明天）">继续</button>
          <button type="button" class="gf-btn gf-btn--sm" data-dispo="defer" title="改期（设个新期限）">改期</button>
          <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" data-dispo="drop" title="放弃（标记不再做，从树里勾掉）">放弃</button>
        </span>
      </div>`;
    };
    const dispoMap = state.meta.eveningDispo || {};
    const dispoPend = undone.filter(ent => !dispoMap[dk + '|' + ent.wfId + '|' + ent.node.id]);
    // 已处置项从落盘记录还原（继续/放弃后节点会离开今日池，不能只靠 undone 过滤）
    const dispoDone = Object.keys(dispoMap).filter(k => k.startsWith(dk + '|')).map(k => {
      const parts = k.split('|');
      const n = nodeInWorkflow(parts[1], parts[2]);
      return n ? { wfId: parts[1], node: n } : null;
    }).filter(Boolean);
    const dispoRows = dispoPend.map(dispoRow).join('');
    const dispoDoneHtml = dispoDone.length ? `<details class="rt-dispo-done"><summary>✓ 已处置 <b class="rt-dispo-done-n">${dispoDone.length}</b> 项</summary><div class="rt-dispo-done-list">${dispoDone.map(dispoRow).join('')}</div></details>` : '';
    const eveHtml = buildModalHtml({
      wide: true,
      icon: '🌙',
      title: '晚安 · 今日总结',
      sub: `完成 ${todayProgressCounts().doneN} 项 · 🍅 ${ts.pomos} 个 · 专注 ${ts.focusMin}′ · 待处置 ${dispoPend.length} 项`,
      closeId: 'rtClose',
      bodyClass: 'rt-body',
      body: `<div class="rt-total"><span title="已完成事项的加分累计（日目标 100 分，番茄另计）">今日表现分</span><b>${ts.total}</b><i class="ts-grade">${ts.grade}</i></div>
        <div class="rt-list">${rows || '<div class="hint">今天还没有评分记录——明天从 MIT 开始，完成叶子或番茄钟即可自动评分。</div>'}</div>
        ${dispoPend.length || dispoDone.length ? `<div class="rt-dispo-h" id="rtDispoH">🧹 待处置 ${dispoPend.length} 项（明天继续 / 改期 / 放弃）</div><div class="rt-list dispo-list" id="rtDispoList">${dispoRows || '<div class="hint">全部处置完毕 🎉</div>'}</div>${dispoDoneHtml}` : '<div class="hint">今日清单全部完成 🎉</div>'}
        ${goodHtml}
        ${mitPickHtml}
        <textarea class="rt-note" id="rtNote" placeholder="一句话总结今天（可选，仅存本机）">${esc(note)}</textarea>`,
      buttons: [
        { id: 'rtSave', label: '保存并休息', primary: true },
      ],
    });
    ritualFocus = '#rtNote';
    overlay = mount(eveHtml);
    if (!overlay) return;
    // 处置动作：原地更新行并移入「已处置」折叠区，不重建弹窗
    const dispoListOf = () => overlay.querySelector('#rtDispoList');
    const refreshDispoCounts = () => {
      const list = dispoListOf(); if (!list) return;
      const pendN = list.querySelectorAll('.rt-row.dispo:not(.disposed)').length;
      const sub = overlay.querySelector('.mh-sub');
      if (sub) sub.textContent = sub.textContent.replace(/待处置 \d+ 项/, `待处置 ${pendN} 项`);
      const h = overlay.querySelector('#rtDispoH');
      if (h) h.textContent = pendN ? `🧹 待处置 ${pendN} 项（明天继续 / 改期 / 放弃）` : '🧹 全部处置完毕 🎉';
      let done = overlay.querySelector('.rt-dispo-done');
      if (done) done.querySelector('.rt-dispo-done-n').textContent = done.querySelectorAll('.rt-row.dispo').length;
    };
    const markDisposed = (row, label) => {
      row.classList.add('disposed');
      const acts = row.querySelector('.rt-dispo'); if (acts) acts.style.display = 'none';
      let cur = row.querySelector('.rt-dispo-cur');
      if (!cur) { cur = document.createElement('span'); cur.className = 'rt-dispo-cur'; row.appendChild(cur); }
      cur.textContent = label;
      let done = overlay.querySelector('.rt-dispo-done');
      if (!done) {
        done = document.createElement('details'); done.className = 'rt-dispo-done'; done.open = true;
        done.innerHTML = '<summary>✓ 已处置 <b class="rt-dispo-done-n">0</b> 项</summary><div class="rt-dispo-done-list"></div>';
        dispoListOf().after(done);
      }
      done.querySelector('.rt-dispo-done-list').appendChild(row);
      refreshDispoCounts();
    };
    const unmarkDisposed = row => {
      row.classList.remove('disposed');
      const acts = row.querySelector('.rt-dispo'); if (acts) acts.style.display = '';
      const cur = row.querySelector('.rt-dispo-cur'); if (cur) cur.remove();
      const list = dispoListOf();
      const hint = list.querySelector('.hint'); if (hint) hint.remove();
      list.appendChild(row);
      const done = overlay.querySelector('.rt-dispo-done');
      if (done && !done.querySelectorAll('.rt-row.dispo').length) done.remove();
      refreshDispoCounts();
    };
    overlay.querySelectorAll('[data-dispo]').forEach(btn => btn.onclick = () => {
      const row = btn.closest('.rt-row.dispo'); if (!row) return;
      const wfId = row.dataset.wf, nodeId = row.dataset.node, act = btn.dataset.dispo;
      const n = nodeInWorkflow(wfId, nodeId);
      if (!n || n.done || !sameDay()) { showToast('任务或日期已变化，请重新打开晚总结'); return; }
      ensureScoreMeta();
      const k = row.dataset.dk;
      const commitDisposition = change => {
        if (nodeInWorkflow(wfId, nodeId) !== n || n.done || !sameDay() || state.meta.eveningDispo?.[k]) {
          showToast('任务或日期已变化，请重新打开晚总结'); return false;
        }
        const revert = captureFields(n, ['deadline', 'deadlineText', 'deadlineDate', 'deadlineAnchor', 'daysLeft',
          'overdue', 'scale', 'slot', 'time', 'timeDk', 'planDate', 'remindAt', 'estimateMinutes', 'actualMinutes',
          'done', 'doneAt', 'dropped']);
        const undoDispo = captureFields(state.meta, ['eveningDispo']);
        change();
        state.meta.eveningDispo = { ...state.meta.eveningDispo, [k]: act };
        if (!save()) { revert(); undoDispo(); return false; }
        afterChange();
        return true;
      };
      if (act === 'continue') {
        // v8.47：明天继续 → 清今日 time，按明日空闲窗口排 planDate（不重叠）
        let hm;
        if (!commitDisposition(() => {
          setNodeDeadline(n, tmrDk);
          n.scale = 'day'; if (!n.slot) n.slot = 'h1';
          n.time = ''; n.timeDk = '';
          if (n.remindAt && !n._remindManual) n.remindAt = null;
          ensureEstimate(n, true);
          hm = nextFreeTimeToday(wfId, n.estimateMinutes || 30, { dayDk: tmrDk, nowMin: 0 });
          n.planDate = hm ? tmrDk + 'T' + hm : tmrDk;
        })) return;
        markDisposed(row, hm ? `→ 明天 ${hm}` : '→ 明天继续（窗口已满）');
      } else if (act === 'defer') {
        // 改期：行内日期输入（支持自然语言），替代原生 prompt
        if (row.querySelector('.rt-defer')) return;
        const box = document.createElement('span'); box.className = 'rt-defer';
        box.innerHTML = `<input class="gf-input" placeholder="周五 / 3月15日 / 下周" value="${esc(n.deadline || '下周')}"><button type="button" class="gf-btn gf-btn--sm gf-btn--primary">定</button><button type="button" class="gf-btn gf-btn--sm gf-btn--ghost">×</button>`;
        row.appendChild(box);
        const inp = box.querySelector('input');
        const [okB, cancelB] = box.querySelectorAll('button');
        inp.focus(); inp.select();
        cancelB.onclick = () => box.remove();
        const commit = () => {
          const dl = parseDeadline(inp.value.trim());
          if (!dl.date) { showToast('🤔 没认出这个日期，试试「周五 / 3月15日 / 下周 / 月底」'); inp.focus(); return; }
          if (!commitDisposition(() => setNodeDeadline(n, dl.date))) return;
          box.remove();
          markDisposed(row, `→ 改期「${dl.label}」`);
        };
        okB.onclick = commit;
        inp.onkeydown = e => { submitOnEnter(e, commit); if (e.key === 'Escape') box.remove(); };
      } else if (act === 'drop') {
        const droppedAt = Date.now();
        if (!commitDisposition(() => { n.done = true; n.doneAt = droppedAt; n.dropped = true; })) return;
        markDisposed(row, '已放弃');
        showUndoToast(`🗑 已放弃「${n.text.slice(0, 18)}」`, () => {
          if (nodeInWorkflow(wfId, nodeId) !== n || !n.dropped || n.doneAt !== droppedAt || state.meta.eveningDispo?.[k] !== 'drop') {
            showToast('任务已变化，未撤销放弃'); return;
          }
          n.done = false; n.doneAt = null; n.dropped = false;
          delete state.meta.eveningDispo[k];
          if (!save()) {
            n.done = true; n.doneAt = droppedAt; n.dropped = true;
            state.meta.eveningDispo[k] = 'drop';
            return;
          }
          afterChange();
          if (row.isConnected) unmarkDisposed(row);
        });
      }
    });
    overlay.querySelector('#rtSave').onclick = () => {
      if (!sameDay()) { showToast('日期已变化，请保留草稿并重新打开晚总结', 0); return; }
      const pick = overlay.querySelector('input[name="rtMitPick"]:checked');
      const ent = pick?.value && mitCands.find(x => x.wfId === pick.dataset.wf && x.node.id === pick.value
        && isSchedulableExecLeaf(x.node) && nodeInWorkflow(x.wfId, x.node.id) === x.node
        && !workflowById(x.wfId).archived && (!x.node.planDate || x.node.planDate.slice(0, 10) <= tmrDk));
      if (pick?.value && !ent) {
        showToast('预选任务已变化，请重新选择或选「暂不预选」');
        return;
      }
      const undo = [captureFields(state.meta.dayNotes, [dk]), captureFields(state.meta.goodThings, [dk]),
        captureFields(state.meta, ['tomorrowMit'])];
      const ta = overlay.querySelector('#rtNote');
      state.meta.dayNotes[dk] = ta ? ta.value.trim() : '';
      // v6.3 三件好事
      state.meta.goodThings[dk] = ['rtGood1', 'rtGood2', 'rtGood3'].map(id => { const el = overlay.querySelector('#' + id); return el ? el.value.trim() : ''; });
      // v6.3 明日 MIT 预选
      state.meta.tomorrowMit = ent ? { forDate: tmrDk, wfId: ent.wfId, nodeId: ent.node.id, text: ent.node.text } : null;
      // 排期与总结同一次提交，任何一处拒写都保留当前表单供重试。
      let packR;
      try { packR = packTomorrowPlanDates({ dayDk: tmrDk, undo }); }
      catch (e) { undo.forEach(revert => revert()); storageSaveError(e); return; }
      if (!save()) { undo.forEach(revert => revert()); return; }
      closeRitualModal();
      try { switchView('today'); } catch (e) { }
      afterChange();
      const packTip = (packR.packed ? ` · 明日已排 ${packR.packed} 项空闲` : '') +
        (packR.failed ? ` · ${packR.failed} 项未排时，明日窗口不足` : '');
      try { showToast('🌙 今夜已总结' + packTip + ' · 今日完成仍可在时间流回顾'); } catch (e) { }
    };
  }
}
function closeRitualModal() {
  _ritualApi?.close();
}

/* ============ 回顾调整行动 → 采纳为今日任务 ============ */
/* 统一「插一条今日行动到根下」：adoptPendingAction / clarifyInbox / 月回顾补行动 共用 */
function appendActionLeaf(text, opts) {
  opts = opts || {};
  const nodes = opts.nodes || state.nodes;
  const root = nodes[0];
  if (!root) return null;
  const maxId = nodes.reduce((m, n) => Math.max(m, +(n.id || 'n0').slice(1) || 0), 0);
  const node = newNode({
    id: 'n' + (maxId + 1), text: text || '', im: opts.im || 4, ur: opts.ur || 3,
    parentId: root.id, scale: opts.scale || 'day', slot: opts.slot || '',
    estimateMinutes: opts.est || null, source: opts.source || '',
  });
  applySuggestions(node, text || '');
  if (opts.keepScale !== false) node.scale = opts.scale || 'day';
  // 期限唯一写入口：有显式 Date 用 dateKey，否则用文案（默认「今天」）
  if (opts.deadlineDate) {
    const dd = opts.deadlineDate instanceof Date ? opts.deadlineDate : new Date(opts.deadlineDate);
    setNodeDeadline(node, opts.deadline || dateKey(dd));
  } else {
    setNodeDeadline(node, opts.deadline || '今天');
  }
  nodes.push(node);
  return node;
}
function adoptPendingAction(paId) {
  ensureScoreMeta();
  const pa = (state.meta.pendingActions || []).find(a => a && a.id === paId);
  if (!pa || pa.status !== 'pending') return;
  // 回到原工作流（周回顾跨流，采纳不该全进当前流）
  const targetWf = pa.wfId;
  const workflow = targetWf && workflowById(targetWf);
  if (!workflow || workflow.archived) {
    showToast(targetWf ? '原项目已不可用，调整行动仍保留为待确认。' : '旧调整行动未标项目，未采纳；记录仍保留。');
    return;
  }
  if (pa.sourceNodeId && !nodeInWorkflow(targetWf, pa.sourceNodeId)) {
    showToast('原目标已不可用，调整行动仍保留为待确认。');
    return;
  }
  const active = targetWf === state.activeWorkflowId;
  const original = active ? state.nodes : workflow.nodes;
  if (!original?.[0]) { showToast('⚠️ 请先在目标工作流解析一个目标，再采纳调整行动'); return false; }
  const nodes = original.slice();
  if (!appendActionLeaf(pa.text, { deadline: '今天', deadlineDate: today0(), source: 'review', nodes })) return false;
  const rollbackTree = captureFields(workflow, ['nodes']);
  workflow.nodes = nodes;
  if (active) state.nodes = nodes;
  pa.status = 'adopted';
  if (!save()) {
    pa.status = 'pending';
    rollbackTree();
    if (active) state.nodes = original;
    return false;
  }
  afterChange();
  return true;
}

/* ============ 周计划仪式 · 本周重点（原大石头通俗化） ============ */
function weekPlanCandidates(options) {
  const includeContext = options?.includeContext;
  ensureWorkflows(); flushActiveWorkflow();
  const out = [];
  const range = weekRange();
  activeWorkflows().forEach(wf => {
    const nodes = wf.nodes || [];
    if (!nodes.length) return;
    const parents = new Set(nodes.map(n => n.parentId));
    nodes.forEach(n => {
      if (!n.parentId || parents.has(n.id) || n.dropped) return;
      if (n.done && !(+n.doneAt >= +range.start && +n.doneAt < +range.end)) return;
      const timing = weekTaskTiming(n, wf, range);
      // 习惯和循环任务会复位，只展示，不作为一次性承诺。
      const routine = n.recur || n.role === 'habit' || isRecurringTask(n);
      const eligible = !n.done && !routine && !timing.later && !timing.paused;
      if (!includeContext && !eligible) return;
      const group = n.done ? '本周已完成' : timing.paused ? '等待与阻塞' : routine ? '习惯与循环'
        : timing.overdue ? '逾期未完成' : timing.scheduled ? '本周已安排' : timing.due ? '本周到期'
          : timing.later ? '以后安排' : '待安排';
      out.push({ wfId: wf.id, wfName: wf.name || '', node: n, timing, group, eligible, _s: focusScore(n) });
    });
  });
  return out.sort((a, b) => b._s - a._s);
}
function weekPlanGroupsHtml(cands, saved, selected) {
  const key = (wfId, nodeId) => JSON.stringify([wfId, nodeId]);
  const savedIds = new Set(saved.map(r => key(r.wfId, r.nodeId)));
  const chosen = new Set(selected.map(r => key(r.wfId, r.nodeId)));
  const projects = activeWorkflows();
  const groups = new Map(projects.map(w => [w.id, new Map()]));
  const order = ['原有重点', '逾期未完成', '本周已安排', '本周到期', '待安排', '等待与阻塞', '本周已完成', '习惯与循环', '以后安排'];
  let scheduled = 0;
  cands.forEach((c, i) => {
    const n = c.node, t = c.timing;
    const id = key(c.wfId, n.id);
    const checked = chosen.has(id);
    const selectable = c.eligible || savedIds.has(id);
    if (t.scheduled && !n.done && !t.paused) scheduled++;
    const meta = [
      n.done ? '已完成' : t.paused ? (isNodeWaiting(n) ? '等待中' : '阻塞中') : '',
      t.day && `计划 ${t.day.slice(5)}`, t.deadline && `截止 ${t.deadline.slice(5)}`,
      t.later && '本周以后', n.estimateMinutes && `${n.estimateMinutes} 分钟`,
      c.eligible && n.im >= 4 && '推荐',
    ].filter(Boolean).join(' · ');
    const group = groups.get(c.wfId);
    if (!group.has(c.group)) group.set(c.group, []);
    const tag = selectable ? 'label' : 'div';
    group.get(c.group).push(`<${tag} class="wp-cand">
      ${selectable ? `<input type="checkbox" data-rock="${i}" ${checked ? 'checked' : ''}>` : ''}
      <span class="rt-t">${esc(n.text)}${meta ? `<small>${esc(meta)}</small>` : ''}</span></${tag}>`);
  });
  const budget = weekPlanFeasibility();
  const capacity = budget.global ? ` / 可用 ${fmtHours(budget.cap)}h` : ' · 未设置全局空闲';
  const end = dateKey(addDays(weekRange().start, 6));
  const done = saved.filter(r => rockDoneFromSnapOrLive(r, null).done).length;
  const summary = `<div class="gf-week-overview">
    <span>${projects.length} 个项目 · 已安排未完成 ${scheduled} 项</span>
    <span>周预算预估 ${fmtHours(budget.est)}h${capacity}</span>
    <span>重点完成 ${done}/${saved.length}</span></div>`;
  const list = projects.map(w => {
    const group = groups.get(w.id);
    const rows = order.filter(k => group.has(k)).map(k =>
      `<div class="gf-week-group"><h4>${k} · ${group.get(k).length}</h4>${group.get(k).join('')}</div>`).join('');
    return `<details class="gf-week-project" data-wf="${esc(w.id).replace(/"/g, '&quot;')}" open>
      <summary>${esc(w.name || '未命名项目')}</summary>
      ${rows || '<p class="hint">暂无待安排或本周完成的任务</p>'}</details>`;
  }).join('');
  return `<p class="hint">${_weekPlanKey} 至 ${end} · 可选 1–5 件，选择重点不会改动排期。</p>
    ${summary}${list || '<p class="hint">暂无项目，请先创建项目。</p>'}`;
}
function renderWeekPlanPanel(scroll = false) {
  const panel = document.getElementById('weekPlanPanel');
  if (!panel) return;
  if (!_weekPlanOpen) {
    panel.hidden = true;
    panel.setAttribute('aria-hidden', 'true');
    panel.replaceChildren();
    syncWeekPlanSideHighlight();
    return;
  }
  panel.hidden = false;
  panel.setAttribute('aria-hidden', 'false');
  ensureScoreMeta();
  const wk = _weekPlanKey;
  const plan = state.meta.weekPlans[wk];
  const saved = plan?.rocks || [];
  if (_weekPlanStep === 'commit' && _weekPlanPicks && _weekPlanPicks.length) {
    panel.innerHTML = `<div class="week-plan-panel__head">
      <div><b>📜 本周承诺卡</b><span class="hint"> · 周一 ${wk} 起 · 周回顾时先对照</span></div>
      <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="wpPanelClose">收起</button>
    </div>
    <div class="commit-card rt-body">
      <div class="commit-card-h">本周我将推进这 ${_weekPlanPicks.length} 件重点：</div>
      <ul class="commit-card-list">${_weekPlanPicks.map(p => `<li>★ ${esc(workflowById(p.wfId)?.name || '原项目')} · ${esc(p.text)}</li>`).join('')}</ul>
      <textarea class="gf-input commit-intent" id="ccIntent" rows="2" placeholder="一句话意图（可选）：如「这周守住核心，不被救火牵着走」">${esc(_weekPlanIntent)}</textarea>
    </div>
    <div class="modal-foot">
      <button type="button" class="gf-btn gf-btn--ghost" id="ccBack">返回改选</button>
      <button type="button" class="gf-btn gf-btn--primary" id="ccCommit">✍️ 我承诺</button>
    </div>`;
    panel.querySelector('#wpPanelClose').onclick = closeWeekPlanPanel;
    panel.querySelector('#ccIntent').oninput = e => { _weekPlanIntent = e.target.value; };
    panel.querySelector('#ccBack').onclick = () => { _weekPlanStep = 'pick'; renderWeekPlanPanel(true); };
    panel.querySelector('#ccCommit').onclick = () => {
      const intent = (panel.querySelector('#ccIntent').value || '').trim();
      if (wk !== weekKey() || state.meta.weekPlans[wk] !== plan) {
        showToast('周次或计划已变化，请重新打开周计划'); return;
      }
      const available = weekPlanCandidates();
      if (_weekPlanPicks.some(p => {
        const wf = workflowById(p.wfId);
        const node = nodeInWorkflow(p.wfId, p.nodeId);
        if (!wf || wf.archived || !node || node.dropped || node.text !== p.text) return true;
        return !saved.some(r => r.wfId === p.wfId && r.nodeId === p.nodeId) &&
          !available.some(c => c.wfId === p.wfId && c.node.id === p.nodeId);
      })) {
        showToast('有重点已失效，请返回调整'); return;
      }
      if (!state.meta.alarmFired) state.meta.alarmFired = {};
      const undoPlan = captureFields(state.meta.weekPlans, [wk]);
      const undoReminder = captureFields(state.meta.alarmFired, ['weekplan|' + wk]);
      state.meta.weekPlans[wk] = { ...plan, rocks: _weekPlanPicks, intent, committedAt: Date.now(), savedAt: Date.now() };
      state.meta.alarmFired['weekplan|' + wk] = true;
      if (!saveMeta()) { undoReminder(); undoPlan(); return; }
      closeWeekPlanPanel();
      afterChange();
      showToast('本周重点已承诺');
    };
    syncWeekPlanSideHighlight();
    if (scroll) panel.scrollIntoView({ block: 'start' });
    return;
  }
  const cands = weekPlanCandidates({ includeContext: true });
  const selected = _weekPlanPicks ?? saved;
  const unavailable = [];
  for (const r of saved) {
    if (cands.some(c => c.wfId === r.wfId && c.node.id === r.nodeId)) continue;
    const n = nodeInWorkflow(r.wfId, r.nodeId);
    const wf = workflowById(r.wfId);
    if (!wf || wf.archived || !n || n.dropped) { unavailable.push(r); continue; }
    cands.push({ wfId: wf.id, node: n, timing: weekTaskTiming(n, wf, weekRange()), group: '原有重点' });
  }
  const listHtml = weekPlanGroupsHtml(cands, saved, selected);
  panel.innerHTML = `<div class="week-plan-panel__head">
      <div><b>🗓 周计划 · 本周重点</b></div>
      <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="wpPanelClose">收起</button>
    </div>
    ${listHtml}
    ${unavailable.length ? `<label class="wp-cand"><input id="wpRemoveMissing" type="checkbox">确认从本周移除已归档或失效的重点：${esc(unavailable.map(r => r.text).join('、'))}</label>` : ''}
    <div class="modal-foot">
      <span id="wpCount" aria-live="polite"></span>
      <button type="button" class="gf-btn gf-btn--ghost" id="wpCancel">取消</button>
      <button type="button" class="gf-btn gf-btn--primary" id="wpSave">下一步：写承诺</button>
    </div>`;
  panel.querySelector('#wpPanelClose').onclick = closeWeekPlanPanel;
  panel.querySelector('#wpCancel').onclick = closeWeekPlanPanel;
  const readPicks = () => {
    const picks = [];
    panel.querySelectorAll('input[data-rock]:checked').forEach(cb => {
      const c = cands[+cb.dataset.rock];
      if (c) picks.push({ wfId: c.wfId, nodeId: c.node.id, text: c.node.text });
    });
    return picks;
  };
  const showCount = () => { panel.querySelector('#wpCount').textContent = `已选 ${readPicks().length}/5`; };
  showCount();
  panel.querySelectorAll('input[data-rock]').forEach(cb => cb.onchange = () => {
    const picks = readPicks();
    if (picks.length > 5 && cb.checked) { cb.checked = false; showToast('本周重点最多 5 件'); return; }
    _weekPlanPicks = picks;
    showCount();
  });
  panel.querySelector('#wpSave').onclick = () => {
    if (unavailable.length && !panel.querySelector('#wpRemoveMissing').checked) {
      showToast('请先确认移除失效重点，或恢复原项目'); return;
    }
    const picks = readPicks();
    if (picks.length > 5) { showToast('本周重点最多 5 件——少即是多'); return; }
    if (!picks.length) { showToast('至少选 1 件本周重点'); return; }
    _weekPlanPicks = picks;
    _weekPlanStep = 'commit';
    renderWeekPlanPanel(true);
  };
  syncWeekPlanSideHighlight();
  if (scroll) panel.scrollIntoView({ block: 'start' });
}
function openWeekPlan() {
  if (!document.getElementById('weekPlanPanel')) return;
  if (currentView() !== 'today' || _todaySubview === 'hub') switchView('today');
  if (!_weekPlanOpen || _weekPlanKey !== weekKey()) {
    _weekPlanKey = weekKey();
    _weekPlanIntent = state.meta.weekPlans?.[_weekPlanKey]?.intent || '';
    _weekPlanStep = 'pick';
    _weekPlanPicks = null;
  }
  _weekPlanOpen = true;
  renderWeekPlanPanel(true);
}
/* 承诺卡逻辑并入 #weekPlanPanel（同页第二步） */
function openCommitCard(wk, picks) {
  _weekPlanKey = wk;
  _weekPlanIntent = state.meta.weekPlans?.[wk]?.intent || '';
  _weekPlanOpen = true;
  _weekPlanStep = 'commit';
  _weekPlanPicks = picks;
  if (currentView() !== 'today' || _todaySubview === 'hub') switchView('today');
  renderWeekPlanPanel(true);
}
function renderTodayRocks() {
  const box = document.getElementById('todayRocks'); if (!box) return;
  ensureScoreMeta();
  const wk = weekKey();
  const plan = (state.meta.weekPlans || {})[wk];
  if (!plan || !(plan.rocks || []).length) {
    box.innerHTML = emptyStateHtml({
      icon: '★', title: '本周重点还没定', hint: '选 1–5 件最重要的事，周回顾时对照有没有推进',
      btnLabel: '🗓 选本周重点', btnId: 'btnWeekPlan2'
    });
    const b = box.querySelector('#btnWeekPlan2');
    if (b) b.onclick = () => openWeekPlan();
    renderWeekPlanPanel();
    return;
  }
  const chips = plan.rocks.map(r => {
    const wf = workflowById(r.wfId);
    const n = nodeInWorkflow(r.wfId, r.nodeId);
    const done = rockCompleted(n);
    const unavailable = !wf || wf.archived || !n || n.dropped;
    const txt = n?.text || r.text || '原任务不可用';
    const short = txt.length > 16 ? txt.slice(0, 16) + '…' : txt;
    const inner = rowChrome({
      checkHtml: `<span class="gf-row-check rock-ic" aria-hidden="true">${done ? '✓' : '○'}</span>`,
      title: `${unavailable ? '已失效' : wf.name || '未命名项目'} · ${short}`
    });
    const hint = unavailable ? '原任务不可用，请调整本周重点' : done ? '已完成 · 点击撤销' : '点击标记完成这件重点';
    return `<button type="button" class="rock-chip${done ? ' done' : ''}" ${unavailable ? 'disabled' : ''}
      data-rock-done="${esc(r.nodeId).replace(/"/g, '&quot;')}" data-wf="${esc(r.wfId).replace(/"/g, '&quot;')}" title="${hint}">${inner}</button>`;
  }).join('');
  const doneCount = plan.rocks.filter(r => rockDoneFromSnapOrLive(r, null).done).length;
  box.innerHTML = `<div class="today-rocks"><span class="rocks-lbl">本周重点 ${doneCount}/${plan.rocks.length}</span>${chips}
    <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="btnWeekPlanEdit">调整</button></div>`;
  box.querySelectorAll('[data-rock-done]').forEach(b => b.onclick = () => {
    const n = nodeInWorkflow(b.dataset.wf, b.dataset.rockDone);
    if (setNodeDoneInWorkflow(b.dataset.wf, b.dataset.rockDone, !rockCompleted(n))) afterChange();
  });
  const editBtn = box.querySelector('#btnWeekPlanEdit');
  if (editBtn) editBtn.onclick = () => openWeekPlan();
  renderWeekPlanPanel();
}

/* ============ v8.12 仪式历史（晨计划 / 晚回顾 / 周计划 / 周期回顾记录） ============ */
/* 聚合层是纯函数（meta 入参、不读 state），unit-history 直接 require 可测；
   openHistory 只做渲染 + 活状态标注（大石头履约实时查 nodeInWorkflow，节点被删标「已移除」）。 */
function dkWeekLabel(dk) {
  const p = String(dk || '').split('-').map(Number);
  if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return dk || '';
  const d = new Date(p[0], p[1] - 1, p[2]);
  return p[1] + '月' + p[2] + '日 周' + '日一二三四五六'[d.getDay()];
}
function historyMorningDays(meta) {
  const mp = (meta && meta.morningPlans) || {};
  return Object.keys(mp).sort().reverse().map(dk => Object.assign({ dk }, mp[dk]));
}
function historyEveningDays(meta, counts) {
  if (!meta) return [];
  counts = counts || loggedCompletionsByDay(meta);
  const keys = new Set(Object.keys(counts).filter(dk => counts[dk] > 0));
  [meta.scoreLog, meta.dayNotes, meta.goodThings].forEach(m => Object.keys(m || {}).forEach(k => keys.add(k)));
  Object.keys(meta.eveningDispo || {}).forEach(k => keys.add(String(k).split('|')[0]));
  return [...keys].filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().reverse().map(dk => {
    const sc = summarizeScoreEntries(((meta.scoreLog || {})[dk] || { entries: [] }).entries);
    const goods = ((meta.goodThings || {})[dk] || []).filter(Boolean);
    const note = (meta.dayNotes || {})[dk] || '';
    const dispo = { continue: 0, defer: 0, drop: 0 };
    Object.keys(meta.eveningDispo || {}).forEach(k => {
      if (String(k).split('|')[0] !== dk) return;
      const a = meta.eveningDispo[k];
      if (dispo[a] !== undefined) dispo[a]++;
    });
    return { dk, total: sc.total, grade: sc.grade, count: counts[dk] ?? sc.count, pomos: sc.pomos, focusMin: sc.focusMin, goods, note, dispo };
  });
}
function historyWeekPlans(meta) {
  const wp = (meta && meta.weekPlans) || {};
  const reviews = (meta && meta.weekReviews) || [];
  return Object.keys(wp).sort().reverse().map(wk => {
    const plan = wp[wk] || {};
    let snap = plan.rocksDoneSnapshot || null;
    if (!snap) {
      const rev = reviews.find(r => (r.period || r.week) === wk);
      if (rev && rev.rocksDoneSnapshot) snap = rev.rocksDoneSnapshot;
    }
    return {
      wk, rocks: plan.rocks || [], intent: plan.intent || '',
      committedAt: plan.committedAt || plan.savedAt || 0,
      rocksDoneSnapshot: snap || null
    };
  });
}
function historyReviews(meta) {
  if (!meta) return [];
  const out = [];
  Object.keys(REVIEW_STORE).forEach(cycle => {
    (meta[REVIEW_STORE[cycle]] || []).forEach(r => out.push(Object.assign({ cycle }, r)));
  });
  return out.sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
}
const HISTORY_TABS = [
  { k: 'morning', icon: '🌅', label: '晨计划', sub: '每天打开晨计划时自动留痕' },
  { k: 'evening', icon: '🌙', label: '晚回顾', sub: '评分 · 未完成处置 · 三件好事 · 一句话总结' },
  { k: 'week', icon: '🗓', label: '周计划', sub: '每周重点与承诺卡 · 履约对照' },
  { k: 'review', icon: '📋', label: '周期回顾', sub: '保存过的周 / 月 / 季回顾' },
];
const REVIEW_FIELD_LABELS = { highlight: '高光时刻', lesson: '最大教训', theme: '下月主题词', okr: 'OKR/KR 得分', align: '对齐年度目标', bet: '下季战略赌注', gold: '金线推进', core: '核心投入几成', block: '下周深潜块', exec: '执行/偏差反馈', wins: '本周小赢', next: '下周期调整行动', commit: '一句承诺' };
let _historyTab = 'morning';
/* v8.34：仪式历史整页渲染（不再走 #historyModal 弹窗） */
function historyTabBodyHtml(tab) {
  ensureScoreMeta();
  const meta = state.meta;
  const todayDk = dateKey();
  if (tab === 'morning') {
    const days = historyMorningDays(meta);
    return days.length ? days.map(r => {
      const at = r.at ? new Date(r.at) : null;
      return `<div class="his-day">
        <div class="his-date">${dkWeekLabel(r.dk)}${r.dk === todayDk ? '<span class="his-live">今天</span>' : ''}<span class="his-time">${at ? '记录于 ' + pad2(at.getHours()) + ':' + pad2(at.getMinutes()) : ''}</span></div>
        ${r.mit ? `<div class="his-mit">🐸 MIT：${esc(r.mit.text)}${r.mit.pre ? '<span class="his-pre">🌙昨晚预选</span>' : ''}</div>` : '<div class="his-mit dim">（未记录到 MIT）</div>'}
        <div class="his-meta">清单 ${r.poolN || 0} 项 · 预估 ${r.est || 0}′ / 容量 ${r.cap || 0}′${(r.est || 0) > (r.cap || 0) ? '（超负荷）' : ''}${r.pendN ? ` · 回顾行动待确认 ${r.pendN} 条` : ''}</div>
      </div>`;
    }).join('') : '<div class="hint">还没有晨计划记录——每天第一次打开晨计划（⏰ 到点自动弹，或侧栏 🌅 晨计划手动打开）会自动留痕。</div>';
  }
  if (tab === 'evening') {
    const days = historyEveningDays(meta, completionByDay());
    return days.length ? days.map(r => {
      const dN = r.dispo.continue + r.dispo.defer + r.dispo.drop;
      return `<div class="his-day">
        <div class="his-date">${dkWeekLabel(r.dk)}${r.dk === todayDk ? '<span class="his-live">今天 · 进行中</span>' : ''}</div>
        <div class="his-meta"><b class="his-score">${r.total}</b> 分 <i class="ts-grade">${r.grade}</i> · 完成 ${r.count} 项 · 🍅 ${r.pomos} 个 · 专注 ${r.focusMin}′</div>
        ${dN ? `<div class="his-meta">未完成处置 → 明天继续 ${r.dispo.continue} · 改期 ${r.dispo.defer} · 放弃 ${r.dispo.drop}</div>` : ''}
        ${r.goods.length ? `<div class="his-goods">${r.goods.map(g => `<div>✨ ${esc(g)}</div>`).join('')}</div>` : ''}
        ${r.note ? `<div class="his-quote">「${esc(r.note)}」</div>` : ''}
      </div>`;
    }).join('') : '<div class="hint">还没有晚回顾记录——完成叶子 / 番茄钟会自动评分，晚总结（🌙）保存三件好事与一句话总结后都会出现在这里。</div>';
  }
  if (tab === 'week') {
    const plans = historyWeekPlans(meta);
    const curWk = weekKey();
    return plans.length ? plans.map(p => {
      // v8.36: 有回顾快照则冻结履约；无快照（进行中周）仍 live
      const useSnap = !!(p.rocksDoneSnapshot && p.rocksDoneSnapshot.length);
      const rocks = (useSnap ? p.rocksDoneSnapshot : p.rocks).filter(Boolean);
      const statuses = rocks.map(r => rockDoneFromSnapOrLive(r, useSnap ? r : null));
      const doneN = statuses.filter(s => s.done).length;
      const full = rocks.length > 0 && doneN === rocks.length;
      return `<div class="his-day">
        <div class="his-date">${dkWeekLabel(p.wk)} 起${p.wk === curWk ? '<span class="his-live">本周 · 进行中</span>' : ''}<span class="his-time">${p.committedAt ? '承诺于 ' + new Date(p.committedAt).toLocaleDateString() : ''}${useSnap ? ' · 已冻结履约' : ''}</span></div>
        <div class="his-meta">★ 重点履约 <b>${doneN}/${rocks.length}</b>${full ? ' · 全部兑现 🎉' : ''}</div>
        ${p.intent ? `<div class="his-quote">「${esc(p.intent)}」</div>` : ''}
        <ul class="his-rocks">${rocks.map((r, i) => {
        const s = statuses[i];
        const mark = !r.wfId ? '⚠️' : (s.missing ? '🗑' : (s.done ? '✅' : '○'));
        const hint = !r.wfId ? '旧记录未标项目' : (s.missing ? '已从树移除' : '');
        return `<li>${mark} ${esc(s.text || r.text)}${hint ? `<span class="his-dim">（${hint}）</span>` : ''}</li>`;
      }).join('')}</ul>
      </div>`;
    }).join('') : '<div class="hint">还没有周计划记录——周一会提醒去今日顶部选本周重点，或侧栏「🗓 周计划」随时打开。</div>';
  }
  const rows = historyReviews(meta);
  return rows.length ? rows.map(r => {
    const snap = r.statsSnapshot || {};
    const answers = Object.keys(REVIEW_FIELD_LABELS)
      .filter(k => typeof r[k] === 'string' && r[k].trim())
      .map(k => `<div class="his-qa"><b>${REVIEW_FIELD_LABELS[k]}</b>：${esc(r[k]).replace(/\n/g, '<br>')}</div>`).join('');
    return `<div class="his-day">
      <div class="his-date">${reviewCycleLabel(r.cycle)} · ${esc(r.period || r.week || '')}<span class="his-time">${r.savedAt ? new Date(r.savedAt).toLocaleDateString() + ' 保存' : ''}</span></div>
      ${snap.total !== undefined ? `<div class="his-meta">完成 ${snap.total} 项 · 核心象限占比 ${snap.corePct}%</div>` : ''}
      ${answers ? `<details class="his-det"><summary>📝 复盘记录</summary>${answers}</details>` : ''}
    </div>`;
  }).join('') : '<div class="hint">还没有保存过周期回顾——侧栏「◔ 周期回顾」可切换周 / 月 / 季，保存后在这里留档。</div>';
}
function renderHistoryView() {
  const tabsEl = document.getElementById('historyPageTabs');
  const bodyEl = document.getElementById('historyPageBody');
  const subEl = document.getElementById('historyPageSub');
  if (!tabsEl || !bodyEl) return;
  const tab = HISTORY_TABS.some(t => t.k === _historyTab) ? _historyTab : 'morning';
  _historyTab = tab;
  const tabMeta = HISTORY_TABS.find(t => t.k === tab) || HISTORY_TABS[0];
  if (subEl) subEl.textContent = (tabMeta.sub || '') + ' · 仅存本机';
  tabsEl.innerHTML = HISTORY_TABS.map(t =>
    `<button type="button" class="wr-ctab${t.k === tab ? ' on' : ''}" data-htab="${t.k}" role="tab" aria-selected="${t.k === tab ? 'true' : 'false'}">${t.icon} ${t.label}</button>`
  ).join('');
  bodyEl.innerHTML = historyTabBodyHtml(tab);
  tabsEl.querySelectorAll('[data-htab]').forEach(b => {
    b.onclick = () => {
      _historyTab = b.dataset.htab;
      renderHistoryView();
    };
  });
}
/* 入口：侧栏 / 闹钟菜单 → 切到历史页（可指定 tab） */
function openHistory(tab) {
  if (HISTORY_TABS.some(t => t.k === tab)) _historyTab = tab;
  if (currentView() !== 'history') switchView('history');
  else renderHistoryView();
}
/* 兼容旧调用：离开历史页即可（无弹窗可关） */
function closeHistory() {
  if (currentView() === 'history') switchView('today');
}

/* ============ 今日总评分（自动评分汇总） ============ */
function renderTodayScore() {
  const box = document.getElementById('todayScore'); if (!box) return;
  const ts = todayScore();
  if (!ts.entries.length) {
    box.innerHTML = '<div class="today-score ts-empty"><span class="hint">完成叶子任务或结束一个番茄钟后，这里会自动累计「今日表现分」（日目标 100 分）。</span></div>';
    return;
  }
  const pct = clamp(Math.round(ts.total), 0, 100);
  const last = ts.entries[ts.entries.length - 1];
  box.innerHTML =`<div class="today-score">
    <div class="ts-main"><span class="ts-label" title="今日表现分：已完成事项的加分累计（日目标 100 分，番茄另计）——与清单里 MIT/② 的「优先级分」（决定先做谁）是两回事">今日表现分</span><b class="ts-num">${ts.total}</b><i class="ts-grade">${ts.grade}</i></div>
    <div class="ts-bar"><i style="width:${pct}%"></i></div>
    <div class="ts-pills">
      <span>完成 ${completionByDay()[dateKey()] || 0} 项</span><span>🍅 ${ts.pomos} 个 · 专注 ${ts.focusMin}′</span>
      <span class="ts-last" title="${esc(last.reason)}">最近：${esc(last.text.length > 14 ? last.text.slice(0, 14) + '…' : last.text)} <b>+${last.score}</b></span>
      <span class="ts-target">目标 100 分 · ${ts.total >= 100 ? '已达成 🎉' : '还差 ' + (100 - ts.total)}</span>
    </div>
  </div>`;
}

/* ============ 交互 ============ */
function renderSidebar() {
  const el = document.getElementById('sideTree');
  if (!el) return;
  const sp = document.getElementById('sideProg');
  const t = state.nodes && state.nodes[0];
  if (!t) {
    el.innerHTML = '<div class="si dim">解析后在此显示目标树</div>';
    if (sp) sp.textContent = '';
    return;
  }
  getCachedTree(state.nodes);
  const kids = t._children || [];
  const shown = kids.slice(0, 8);
  el.innerHTML = '<div class="si dim root">▾ ' + esc(t.text) + '</div>' +
    shown.map(c => '<div class="si dim child">· ' + esc(c.text) + '</div>').join('') +
    (kids.length > 8 ? `<div class="si dim child">… 其余 ${kids.length - 8} 支</div>` : '');
  const lp = leafProgress();
  if (sp) sp.textContent = lp ? lp.pct + '%' : '';
}
/* ============ 渲染调度 ============ */
/* 三视图共用一套 afterChange，但隐藏视图的重活（树编辑器 / 四象限 / 画布）占大头，
   所以按视图分组：只渲染当前可见组，其余标脏，switchView 切过去时补渲染。 */
// v8.8: 改为「函数数组 + 逐个 try」—— 原写法一个面板抛错会中断整组渲染
// （如删除/新建项目后某面板在空数据态抛错 → 四象限等后续面板全部不更新，表现为「没同步更新」）
const VIEW_GROUP = {
  today: () => [syncTop, renderFocus, renderMetricsStrip, renderPlanShareStrip, renderTodayPanel, renderReviewBanner, updateTodayZones],
  plan: () => [renderSmart, renderTreeEditor, renderPlanJourneyHint],
  insights: () => [renderRhythm, renderQuadrant, renderCanvas, renderCompletionHistory],
  history: () => [renderHistoryView],
  review: () => [renderReviewViewPlaceholder],
  ai: () => [renderAIView, renderSmart],
};
const _viewStale = { today: true, plan: true, insights: true, history: true, review: true, ai: true };
function renderReviewViewPlaceholder() {
  const ws = document.getElementById('reviewWorkspace');
  if (ws && !ws.querySelector('.wr-cycle')) openReview(_reviewCycle || 'week');
}
function leaveReviewWorkspace(opts) {
  opts = opts || {};
  const back = _reviewOpenerEl;
  const target = opts.toView || _reviewReturnView || 'today';
  if (currentView() === 'review') switchView(target);
  _reviewOpenerEl = null;
  if (opts.focusOpener && back && typeof back.focus === 'function') {
    try { back.focus(); } catch (e) { }
  }
}
function syncWeekPlanSideHighlight() {
  const sideWp = document.getElementById('sideWeekPlan');
  if (sideWp) sideWp.classList.toggle('on', currentView() === 'today' && _weekPlanOpen);
}
function closeWeekPlanPanel() {
  _weekPlanOpen = false;
  _weekPlanStep = 'pick';
  _weekPlanPicks = null;
  const panel = document.getElementById('weekPlanPanel');
  if (panel) { panel.hidden = true; panel.replaceChildren(); }
  syncWeekPlanSideHighlight();
  if (currentView() === 'today') try { renderTodayRocks(); } catch (e) { /* renderWeekPlanPanel 已收起 */ }
}
function renderViewGroup(name) {
  const get = VIEW_GROUP[name]; if (!get) return;
  _viewStale[name] = false;
  get().forEach(fn => { try { fn(); } catch (e) { console.error('[renderViewGroup]', name, fn && fn.name, e); } });
}
/* v8.67：今日池里最早「计划时间」的未完成项（移动时间流 MIT 与时刻对齐） */
function earliestTimedTodayCandidate(cands) {
  const timed = (cands || []).filter(c => c && c.node && !c.node.done && !c.node._overflow
    && /^(?:[01]?\d|2[0-3]):[0-5]\d$/.test(c.node.time)
    && (!c.node.timeDk || c.node.timeDk === dateKey()));
  if (!timed.length) return null;
  timed.sort((a, b) => hmToMin(a.node.time) - hmToMin(b.node.time)
    || String(a.wfId).localeCompare(String(b.wfId))
    || String(a.node.id).localeCompare(String(b.node.id)));
  return timed[0];
}
/* topId 必须在任何视图下都是最新的：英雄卡、桑基金线、侧栏 ★ 都读它 */
function syncTop(schedulePool) {
  const raw = heroGlobalCandidates(schedulePool);
  const unskipped = filterUnskippedCandidates(raw);
  const pool = unskipped.length ? unskipped : raw;
  const byKey = new Map(pool.map(c => [todayListPinKey(c.wfId, c.node.id), c]));
  const fixed = workflowsOrderedForToday().map(w => byKey.get(todayListPinKey(w.id, w.topPin))).find(Boolean);
  const pinned = todayListPinsFor().map(key => byKey.get(key)).find(Boolean);
  const topC = fixed || pinned || earliestTimedTodayCandidate(pool) || pool[0] || null;
  state.topId = topC ? topC.node.id : null;
  state.topWfId = topC ? topC.wfId : null;
}
/* v8.31: 换一批 —— 跳过当前 MIT，算法选下一条；可撤销 */
function skipTodayMit() {
  const wfId = state.topWfId || state.activeWorkflowId;
  const nodeId = state.topId;
  if (!wfId || !nodeId) { showToast('暂无 MIT 可换'); return; }
  const wf = workflowById(wfId);
  const hadPin = wf && wf.topPin === nodeId;
  const cands = heroGlobalCandidates();
  const dk = dateKey();
  const oldList = todaySkipsFor(dk).slice();
  const captureSkipChange = () => {
    const savedSkips = { ...state.meta.todaySkips, [dk]: todaySkipsFor(dk).slice() };
    const pins = state.workflows.map(w => captureFields(w, ['topPin']));
    const undoTopPin = captureFields(state, ['topPin']);
    return () => { state.meta.todaySkips = savedSkips; pins.forEach(undo => undo()); undoTopPin(); };
  };
  const rollback = captureSkipChange();
  const r = skipTodayCandidate(wfId, nodeId, cands);
  const undoPin = hadPin ? setGlobalMitPin(null, null) : null;
  if (!save()) { rollback(); return false; }
  afterChange();
  const next = state.topId ? nodeInWorkflow(state.topWfId, state.topId) : null;
  const tip = r.cleared
    ? '已轮过一圈，重新开始'
    : (next ? `已换一批 → ${String(next.text || '').slice(0, 16)}` : '已跳过当前 MIT');
  showUndoToast(tip, () => {
    if (dateKey() !== dk) { showToast('已切换日期，未撤销昨天的 MIT 操作。'); return; }
    const undoRollback = captureSkipChange();
    const list = todaySkipsFor(dk);
    if (r.cleared && list.length === 1 && list[0] === r.key) list.splice(0, list.length, ...oldList);
    else if (!oldList.includes(r.key)) {
      const i = list.indexOf(r.key);
      if (i >= 0) list.splice(i, 1);
    }
    if (undoPin) undoPin();
    if (!save()) { undoRollback(); return; }
    afterChange();
  });
  return true;
}
function currentChainFocus() {
  if (state.chainFocus && state.chainFocus.nodeId) return state.chainFocus;
  if (state.topId) return { wfId: state.topWfId || state.activeWorkflowId, nodeId: state.topId };
  return null;
}
function chainFocusIdSet() {
  const focus = currentChainFocus();
  if (!focus) return null;
  const wf = workflowById(focus.wfId);
  const nodes = (wf && wf.nodes) || [];
  const ids = ancestorChainIds(nodes, focus.nodeId);
  if (!ids.size) return null;
  // 含焦点子树：点面包屑上的 KR/分支时，今日清单里其下叶子一并点亮
  const byParent = {};
  nodes.forEach(n => {
    if (!n || !n.parentId) return;
    (byParent[n.parentId] = byParent[n.parentId] || []).push(n);
  });
  const stack = [focus.nodeId];
  let guard = 0;
  while (stack.length && guard++ < 500) {
    const id = stack.pop();
    ids.add(id);
    (byParent[id] || []).forEach(c => stack.push(c.id));
  }
  return ids;
}
function chainBreadcrumbHtml(wfId, nodeId) {
  const wf = workflowById(wfId);
  if (!wf || !nodeId) return '';
  const by = {};
  (wf.nodes || []).forEach(n => { by[n.id] = n; });
  const chain = [];
  let c = by[nodeId];
  let guard = 0;
  while (c && guard++ < 64) { chain.unshift(c); c = c.parentId ? by[c.parentId] : null; }
  if (chain.length < 2) return '';
  return `<div class="chain-crumb" title="目标链：从根到当前，解释「为什么做这件事」">${chain.map((n, i) =>
    `<button type="button" class="chain-crumb-n" data-chain-focus="${n.id}" data-wf="${wfId}" title="高亮以此为锚的祖先链">${esc((n.text || '').slice(0, 18))}</button>${i < chain.length - 1 ? '<span class="chain-crumb-sep">›</span>' : ''}`
  ).join('')}</div>`;
}
function toggleChainHighlightPref() {
  ensureScoreMeta();
  state.meta.prefs.chainHighlight = !prefsChainHighlight();
  saveMeta(); afterChange();
}
function setChainFocus(wfId, nodeId) {
  state.chainFocus = (wfId && nodeId) ? { wfId, nodeId } : null;
  afterChange();
}
function offerPomoRest(pomoMin) {
  if (!prefsRestRemind()) return;
  const rest = restMinutesForPomo(pomoMin);
  const msg = `专注结束 · 建议休息 ${rest} 分钟（离开屏幕走动一下）`;
  showToast(msg, 7000);
  try { if (typeof sysNotify === 'function') sysNotify('专注结束', `建议休息 ${rest} 分钟`); } catch (e) { }
}
/* 轻量日时间轴 HTML + 点击排时 */
function isPeachTheme() {
  try { return document.documentElement.dataset.theme === 'peach'; } catch (e) { return false; }
}
function isPeachMobile() {
  try {
    return isPeachTheme() && typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(max-width: 900px)').matches;
  } catch (e) { return false; }
}
function scrollToTodayRow(wfId, nodeId) {
  const slots = document.getElementById('todaySlots');
  if (!slots) return;
  if (!nodeInWorkflow(wfId, nodeId)) { showToast('任务或所属项目已不存在'); return; }
  _rowExpanded.add(wfId + '|' + nodeId);
  if (todayWfFilterBlocks(wfId)) toggleTodayWfFilter(wfId);
  else {
    if (_todaySubview === 'hub') setTodaySubview('exec');
    renderTodayPanel();
  }
  const row = Array.from(slots.querySelectorAll('.today-row')).find(el => el.dataset.wf === wfId && el.dataset.id === nodeId);
  if (!row) { showToast('任务不在当前执行清单中'); return; }
  const fold = row.closest('details');
  if (fold) fold.open = true;
  try { row.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { row.scrollIntoView(); }
}
function openTodayTaskTimeEditor(wfId, nodeId) {
  const n = nodeInWorkflow(wfId, nodeId);
  if (!n) { showToast('任务或所属项目已不存在'); return; }
  const dk = dateKey(), original = n.time, originalLock = n.timeLockDk;
  const html = buildModalHtml({
    icon: '🕐', title: '改计划时间', sub: n.text, closeId: 'sttClose',
    body: `<label for="sttTime">计划开始时间</label> <input type="time" class="gf-input" id="sttTime" value="${esc(n.time || '')}">
      <label class="gf-time-lock"><input type="checkbox" id="sttLock"${originalLock === dk ? ' checked' : ''}>锁定今天的开始时间，自动排程不移动</label>`,
    buttons: [{ id: 'sttCancel', label: '取消', ghost: true }, { id: 'sttSave', label: '保存时间', primary: true }],
  });
  const api = openModalMask('smartModal', html, { closeId: 'sttClose', cancelId: 'sttCancel' });
  if (!api) return;
  const input = document.getElementById('sttTime');
  const lock = document.getElementById('sttLock');
  input.oninput = () => { lock.disabled = !input.value; if (!input.value) lock.checked = false; };
  input.oninput();
  document.getElementById('sttCancel').onclick = api.close;
  document.getElementById('sttSave').onclick = () => {
    if (nodeInWorkflow(wfId, nodeId) !== n || n.time !== original || n.timeLockDk !== originalLock || dk !== dateKey()) {
      showToast('任务或日期已变化，请重新打开时间编辑'); return;
    }
    if (setTodayTaskTime(wfId, nodeId, input.value, true, lock.checked)) api.close();
  };
}
/* v8.38：时间流节点 → 操作层（非一点就完成） */
function openPeachStreamSheet(wfId, nodeId) {
  const n = nodeInWorkflow(wfId, nodeId);
  if (!n) { showToast('任务或所属项目已不存在'); return; }
  const body = `<p class="hint" style="margin:0">${esc(n.text || '')}</p>
    <div class="peach-sheet-acts" style="display:flex;flex-direction:column;gap:8px;margin-top:14px">
     <button type="button" class="gf-btn gf-btn--primary" id="psPomo">🍅 开始专注</button>
     <button type="button" class="gf-btn gf-btn--ghost" id="psTime">🕐 改计划时间</button>
     <button type="button" class="gf-btn gf-btn--ghost" id="psMore">⋯ 更多（提醒/时长/等待…）</button>
     <button type="button" class="gf-btn gf-btn--ghost" id="psDone">${n.done ? '撤销完成' : '✅ 标记完成'}</button>
    </div>`;
  const html = buildModalHtml({
    icon: '🍑',
    title: '任务操作',
    sub: wfId ? (workflowById(wfId) || {}).name || '' : '',
    closeId: 'psClose',
    body,
    bodyClass: 'modal-body',
    buttons: [{ id: 'psCancel', label: '关闭', ghost: true }]
  });
  const api = openModalMask('smartModal', html, { closeId: 'psClose' });
  if (!api) return;
  const close = api.close;
  const psCancel = document.getElementById('psCancel');
  if (psCancel) psCancel.onclick = close;
  const pomo = document.getElementById('psPomo');
  if (pomo) pomo.onclick = () => {
    close();
    startTaskFocus(wfId, nodeId);
  };
  const pt = document.getElementById('psTime');
  if (pt) pt.onclick = () => {
    close();
    openTodayTaskTimeEditor(wfId, nodeId);
  };
  const pm = document.getElementById('psMore');
  if (pm) pm.onclick = () => {
    close();
    switchView('today');
    scrollToTodayRow(wfId, nodeId);
  };
  const pd = document.getElementById('psDone');
  if (pd) pd.onclick = async () => {
    const willDone = !n.done;
    const snapTime = n.time, snapEst = n.estimateMinutes;
    close();
    if (!setNodeDoneInWorkflow(wfId, nodeId, willDone)) return;
    if (willDone && snapTime) {
      try { await offerPullForwardAfterEarlyFinish(wfId, nodeId, snapTime, snapEst); } catch (e) { }
    }
    afterChange();
  };
}
/* v8.63：今日过滤视图下的焦点项目（顶栏不用；中部项目条用 activeWorkflowId） */
function peachProjectFocusWfId() {
  const fid = typeof todayWfFilterId === 'function' ? todayWfFilterId() : '';
  if (fid) return fid;
  return state.activeWorkflowId;
}
function allWorkflowsLeafProgress() {
  let done = 0, total = 0;
  // 节点 ID 只在所属项目内唯一；逐项目计叶，再用合计数算百分比。
  for (const w of activeWorkflows()) {
    const k = wfLeafCountsAll(w.nodes);
    done += k.d;
    total += k.t;
  }
  if (!total) return null;
  return { done, total, pct: Math.round(done / total * 100) };
}
function workflowLeafProgress(wfId) {
  const w = workflowById(wfId);
  if (!w) return null;
  const k = wfLeafCountsAll(w.nodes);
  return k.t ? { done: k.d, total: k.t, pct: Math.round(k.d / k.t * 100) } : null;
}
/* v8.65：顶栏——完整日期 + 全项目汇总（今日/叶/容量/心情），不随项目切换变化 */
function peachTopTodayStripHtml() {
  const mobile = isPeachMobile();
  const d0 = today0();
  const wd = ['日', '一', '二', '三', '四', '五', '六'][d0.getDay()];
  const timeLbl = `${d0.getFullYear()}年${d0.getMonth() + 1}月${d0.getDate()}日 · 星期${wd}`;
  const pc = todayProgressCounts();
  const doneN = pc.doneN, totalN = pc.totalN;
  const todayPct = totalN ? Math.min(100, Math.round(doneN / totalN * 100)) : 0;
  const alp = allWorkflowsLeafProgress();
  const leafPct = alp ? alp.pct : 0;
  const leafFrac = alp ? `${alp.done}/${alp.total}` : '—';
  let capTxt = '—', capOver = false;
  try {
    const d = dayPlanFeasibilityAll();
    capOver = !!d.over;
    capTxt = d.over ? `偏紧 +${d.est - d.cap}′` : `余 ${Math.max(0, d.cap - d.est)}′`;
  } catch (e) { }
  let grade = '—', scoreN = '';
  try {
    const g = todayScore() || {};
    grade = g.grade || '—';
    if (g.total != null) scoreN = String(g.total);
  } catch (e) { }
  let streak = 0;
  try { streak = (completionStreaks() || {}).cur || 0; } catch (e) { }
  ensureScoreMeta();
  const bucket = typeof energyBucketNow === 'function' ? energyBucketNow() : 'eve';
  const curE = ((state.meta.energyLog || {})[dateKey()] || {})[bucket] || 0;
  const faces = ['😫', '🥱', '😐', '🙂', '🔥'];
  const eb = (typeof ENERGY_BUCKETS !== 'undefined' ? ENERGY_BUCKETS : []).find(b => b[0] === bucket);
  const bucketLbl = eb ? eb[1] : '此刻';
  const moodBtns = faces.map((f, i) => {
    const name = `${bucketLbl} ${i + 1} 分`;
    return `<button type="button" class="peach-top-mood${curE === i + 1 ? ' on' : ''}" data-energy="${i + 1}" aria-label="${esc(name)}" title="${esc(name)}">${f}</button>`;
  }).join('');
  const hubOn = _todaySubview === 'hub';
  const hubBackBtn = hubOn
    ? '<button type="button" class="gf-btn gf-btn--sm peach-top-back" id="pthBackExec" title="回到今日执行清单">↩ 返回执行</button>'
    : '';
  if (mobile) {
    return `<div class="peach-top-today peach-top-today--m2" aria-label="今日概况（全项目汇总）">
      <div class="peach-top-row peach-top-row--a">
        <details class="peach-top-details">
          <summary><span class="peach-top-today-n">全项目 · 今日 <b>${doneN}/${totalN || '—'}</b> · ${todayPct}%</span>
            <span class="peach-top-cap${capOver ? ' warn' : ''}">${esc(capTxt)}</span></summary>
          <span class="peach-top-meta">
            <span class="peach-top-leaf">全叶 <b>${leafPct}%</b> · ${leafFrac}</span>
            <span class="peach-top-grade">表现 ${esc(grade)}${scoreN ? ` ${scoreN}` : ''}</span>
          </span>
        </details>
        ${hubBackBtn}
      </div>
      <div class="peach-top-row peach-top-row--b">
        <span class="peach-top-moods" title="心情打卡">${moodBtns}</span>
      </div>
    </div>`;
  }
  return `<div class="peach-top-today" aria-label="今日概况（全项目汇总）">
    <span class="peach-top-time" title="今天">${esc(timeLbl)}</span>
    <span class="peach-top-today-n" title="今日清单进度（全项目）">全项目 · 今日 <b>${doneN}/${totalN || '—'}</b><small>${todayPct}%</small></span>
    <span class="peach-top-leaf" title="全部项目树叶完成度">全叶 <b>${leafPct}%</b><small>${leafFrac}</small>
      <span class="peach-top-bar" aria-hidden="true"><i style="width:${leafPct}%"></i></span>
    </span>
    <span class="peach-top-moods" title="心情打卡">${moodBtns}</span>
    <span class="peach-top-cap${capOver ? ' warn' : ''}" title="今日可做完性">状态 ${esc(capTxt)}</span>
    <span class="peach-top-grade" title="今日表现分">表现 ${esc(grade)}${scoreN ? ` ${scoreN}` : ''}</span>
    ${streak ? `<span class="peach-top-streak" title="连续打卡">连续 ${streak}天</span>` : ''}
    ${hubBackBtn}
  </div>`;
}
/* v8.71：中部进度跟随「只看」过滤，否则当前编辑项目 */
function peachProjectProgressHtml() {
  const wfId = peachProjectFocusWfId();
  const w = workflowById(wfId);
  const name = (w && w.name) ? w.name : '当前项目';
  const lp = workflowLeafProgress(wfId);
  const pct = lp ? lp.pct : 0;
  const frac = lp ? `${lp.done}/${lp.total}` : '—';
  const col = w ? workflowColor(w) : 'var(--accent)';
  return `<div class="pth-card pth-card--project" aria-label="当前项目进度">
    <div class="pth-line pth-line--main">
      <span class="pth-k pth-k--wf" title="${esc(name)}">当前项目 · ${esc(name.length > 18 ? name.slice(0, 18) + '…' : name)}</span>
      <span class="pth-k">叶 <b>${pct}%</b><small>${frac}</small></span>
      <span class="pth-bar" style="--pth-accent:${esc(col)}" aria-hidden="true"><i style="width:${pct}%"></i></span>
    </div>
  </div>`;
}
/* v8.55：进度/心情块 HTML（汇总 hub 等仍可用全量块） */
function peachProgressBlockHtml(opts) {
  opts = opts || {};
  const pc = todayProgressCounts();
  const doneN = pc.doneN, totalN = pc.totalN;
  const todayPct = totalN ? Math.min(100, Math.round(doneN / totalN * 100)) : 0;
  let leafPct = 0, leafFrac = '—';
  try {
    const lp = allWorkflowsLeafProgress();
    if (lp && lp.total) { leafPct = lp.pct; leafFrac = `${lp.done}/${lp.total}`; }
  } catch (e) { }
  let capTxt = '—', capOver = false;
  try {
    const d = dayPlanFeasibilityAll();
    capOver = !!d.over;
    capTxt = d.over ? `偏紧 +${d.est - d.cap}′` : `余 ${Math.max(0, d.cap - d.est)}′`;
  } catch (e) { }
  let grade = '—', scoreN = '';
  try {
    const g = todayScore() || {};
    grade = g.grade || '—';
    if (g.total != null) scoreN = String(g.total);
  } catch (e) { }
  let streak = 0;
  try { streak = (completionStreaks() || {}).cur || 0; } catch (e) { }
  ensureScoreMeta();
  const bucket = typeof energyBucketNow === 'function' ? energyBucketNow() : 'eve';
  const todayEn = (state.meta.energyLog || {})[dateKey()] || {};
  const curE = todayEn[bucket] || 0;
  const faces = ['😫', '🥱', '😐', '🙂', '🔥'];
  const eb = (typeof ENERGY_BUCKETS !== 'undefined' ? ENERGY_BUCKETS : []).find(b => b[0] === bucket);
  const bucketLbl = eb ? eb[1] : '此刻';
  const moodBtns = faces.map((f, i) =>
    `<button type="button" class="pth-mood-btn${curE === i + 1 ? ' on' : ''}" data-energy="${i + 1}" title="${bucketLbl} · ${i + 1} 分">${f}</button>`).join('');
  const hubOn = _todaySubview === 'hub';
  const remainBit = opts.remainHtml || '';
  return `<div class="pth-card${opts.embedded ? ' pth-card--embed' : ''}" aria-label="今日总览">
    <div class="pth-line pth-line--main" title="当前项目树叶完成度 + 今日清单进度">
      <span class="pth-k">叶 <b>${leafPct}%</b><small>${leafFrac}</small></span>
      <span class="pth-sep">·</span>
      <span class="pth-k">今日 <b>${doneN}/${totalN || '—'}</b><small>${todayPct}%</small></span>
      <span class="pth-bar" aria-hidden="true"><i style="width:${todayPct}%"></i></span>
    </div>
    ${remainBit}
    <div class="pth-line pth-line--meta">
      <span class="pth-lbl">心情</span><span class="pth-moods">${moodBtns}</span>
      <span class="pth-chip${capOver ? ' warn' : ''}" title="今日可做完性">状态 ${esc(capTxt)}</span>
      <span class="pth-chip" title="今日表现分">表现 ${esc(grade)}${scoreN ? ` ${scoreN}` : ''}</span>
      ${streak ? `<span class="pth-chip">连续 ${streak} 天</span>` : ''}
      ${hubOn && !opts.embedded ? '<button type="button" class="gf-btn gf-btn--sm" id="pthBackExec">↩ 返回执行</button>' : ''}
    </div>
  </div>`;
}
function bindPeachProgressMood(root) {
  if (!root) return;
  root.querySelectorAll('[data-energy]').forEach(b => {
    b.onclick = () => {
      logEnergy(+b.dataset.energy);
      afterChange();
    };
  });
  const back = root.querySelector('#pthBackExec');
  if (back) back.onclick = () => setTodaySubview('exec');
}
function renderPeachTodayHead() {
  const box = document.getElementById('peachTodayHead');
  const pulseLegacy = document.getElementById('peachTodayPulse');
  if (pulseLegacy) { pulseLegacy.hidden = true; pulseLegacy.replaceChildren(); }
  if (!box) return;
  if (!isPeachTheme()) { box.hidden = true; box.replaceChildren(); return; }
  // v8.64：移动时间流已承载进度；中部项目条与顶栏重复
  if (isPeachMobile()) { box.hidden = true; box.replaceChildren(); return; }
  if (document.body.classList.contains('today-sub-hub')) { box.hidden = true; box.replaceChildren(); return; }
  box.hidden = false;
  box.innerHTML = peachProjectProgressHtml();
}
function renderPeachTodayPulse() {
  renderPeachTodayHead();
}
function renderPeachTodaySub() {
  const el = document.getElementById('peachTodaySub');
  if (el) { el.hidden = true; el.textContent = ''; }
}
function renderPeachMitHeroHtml(mitEntry) {
  if (!mitEntry || !mitEntry.node) return '';
  const mitN = mitEntry.node;
  const fs = focusScoreParts(mitN);
  const est = mitN.estimateMinutes != null ? `估 ${mitN.estimateMinutes}′` : '';
  const dl = mitN.daysLeft != null ? (mitN.overdue ? `逾期 ${-mitN.daysLeft} 天` : `剩 ${mitN.daysLeft} 天`) : '';
  const meta = [mitEntry.wfName, dl, '优先 ' + fs.total, est].filter(Boolean).join(' · ');
  const pomoDef = +((state.meta && state.meta.prefs && state.meta.prefs.pomoMinutes) || 25);
  return `<div class="peach-hero">
    <div class="ph-lbl">当下最重要 · MIT</div>
    <div class="ph-title">${esc(mitN.text || '')}</div>
    <div class="ph-meta">${esc(meta)}</div>
    <div class="peach-hero-chips">
      <select class="gf-input gf-select mit-pomo-len" id="pomoLen" title="专注时长" style="max-width:120px;font-size:12px">
        <option value="25"${pomoDef === 25 ? ' selected' : ''}>25′</option>
        <option value="50"${pomoDef === 50 ? ' selected' : ''}>50′</option>
        <option value="90"${pomoDef === 90 ? ' selected' : ''}>90′</option>
      </select>
      <button type="button" class="peach-chip primary" data-peach-pomo="${mitN.id}" data-wf="${mitEntry.wfId}">专注</button>
      <button type="button" class="peach-chip" id="peachMitSkip" title="${esc(MIT_SKIP_BTN_TITLE)}">换一批</button>
      <button type="button" class="peach-chip" data-peach-done="${mitN.id}" data-wf="${mitEntry.wfId}">${mitN.done ? '撤销' : '勾完'}</button>
    </div>
  </div>`;
}
function startTaskFocus(wfId, nodeId, root) {
  const pl = root?.querySelector('#pomoLen') || (root && document.getElementById('pomoLen'));
  const prefs = state.meta && state.meta.prefs;
  startPomo((pl && +pl.value) || (prefs && +prefs.pomoMinutes) || 25, { nodeId, wfId });
}
function bindPeachMitHero(root) {
  if (!root) return;
  root.querySelectorAll('[data-peach-pomo]').forEach(b => {
    const run = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      startTaskFocus(b.dataset.wf, b.dataset.peachPomo, root);
    };
    b.onclick = run;
  });
  const skip = root.querySelector('#peachMitSkip');
  if (skip) skip.onclick = () => skipTodayMit();
  root.querySelectorAll('[data-peach-done]').forEach(b => {
    const run = async (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      const wfId = b.dataset.wf;
      const nodeId = b.dataset.peachDone;
      const n = nodeInWorkflow(wfId, nodeId);
      if (!n) { showToast('任务已不存在，请刷新今日清单'); return; }
      const willDone = !n.done;
      const snapTime = n.time;
      const snapEst = n.estimateMinutes;
      if (!setNodeDoneInWorkflow(wfId, nodeId, willDone)) return;
      afterChange();
      if (willDone && snapTime) {
        try { await offerPullForwardAfterEarlyFinish(wfId, nodeId, snapTime, snapEst); } catch (err) { }
      }
    };
    b.onclick = run;
  });
}
function peachMitInlineHtml(mitEntry) {
  if (!mitEntry || !mitEntry.node) return '';
  const mitN = mitEntry.node;
  const timeLbl = mitN.time ? String(mitN.time).slice(0, 5) : (mitN._overflow ? '溢出' : '未排时');
  const estLbl = mitN.estimateMinutes != null ? `${mitN.estimateMinutes}′` : '';
  const metaBits = [mitEntry.wfName, estLbl].filter(Boolean);
  const doneCls = mitN.done ? ' done' : '';
  return `<div class="peach-mit-inline peach-mit-inline--compact" role="group" aria-label="MIT">
    <div class="peach-mit-hd">
      <span class="peach-mit-lbl">当下最重要</span>
      <span class="peach-mit-time-hm">${esc(timeLbl)}</span>
    </div>
    <div class="peach-t-item peach-t-item--mit-row mit${doneCls}">
      <button type="button" class="peach-t-check" data-peach-done="${mitN.id}" data-wf="${mitEntry.wfId}" aria-label="${mitN.done ? '撤销完成' : '标记完成'}" aria-pressed="${mitN.done ? 'true' : 'false'}"></button>
      <div class="peach-t-body">
        <div class="peach-t-title"><span class="peach-t-mit-tag">MIT</span>${esc(mitN.text || '')}</div>
        ${metaBits.length ? `<div class="peach-t-meta">${esc(metaBits.join(' · '))}</div>` : ''}
      </div>
      <div class="peach-t-actions">
        <button type="button" class="peach-chip" data-peach-stream-open="${mitN.id}" data-wf="${mitEntry.wfId}">操作</button>
        <button type="button" class="peach-chip primary" data-peach-pomo="${mitN.id}" data-wf="${mitEntry.wfId}">专注</button>
      </div>
    </div>
  </div>`;
}
function bindPeachMobileChrome(root) {
  if (!root) return;
  bindPeachMitHero(root);
  bindPeachProgressMood(root);
  const hubBtn = root.querySelector('#peachOpenHub');
  if (hubBtn) hubBtn.onclick = (e) => { e.stopPropagation(); openTodayScheduleHub(); };
  const skipBtn = root.querySelector('#btnSkipMit');
  if (skipBtn) skipBtn.onclick = (e) => { e.stopPropagation(); skipTodayMit(); };
  root.querySelectorAll('[data-peach-stream-open]').forEach(b => b.onclick = () => openPeachStreamSheet(b.dataset.wf, b.dataset.peachStreamOpen));
}
/* v8.72：与「今日汇总 · 今日排期」同序同滤（全项目、有开始时间、未完成） */
function todayMergedScheduleEntries(pool) {
  return (pool || [])
    .filter(e => e && e.node && e.node.time && !e.node.done)
    .sort((a, b) => compareHm(a.node.time, b.node.time)
      || String(a.wfName || '').localeCompare(String(b.wfName || ''))
      || String(a.node.id).localeCompare(String(b.node.id)));
}
/* v8.75：全项目时间流 MIT —— 仅 #1 顺位项目 + 全局 top 同源；id 跨项目可重复故必须 wfId 配对 */
function primaryTodayWorkflowId() {
  const wfs = typeof workflowsOrderedForToday === 'function' ? workflowsOrderedForToday() : [];
  const w = (wfs || []).find(x => x && !x.archived && wfStarted(x));
  return w ? w.id : (state.activeWorkflowId || '');
}
function resolveTodayStreamMit(pool) {
  const poolArr = pool || [];
  const topWfId = state.topWfId || state.activeWorkflowId;
  const topId = state.topId;
  const pkg = (mitId, mitWfId, mitEntry) => ({ mitId, mitWfId, mitEntry });
  if (!topId) return pkg(null, null, null);
  const ent = poolArr.find(e => e && e.node && e.node.id === topId && e.wfId === topWfId && !e.node.done);
  if (ent) return pkg(topId, topWfId, ent);
  const topNode = nodeInWorkflow(topWfId, topId);
  if (topNode && !topNode.done) {
    return pkg(topId, topWfId, {
      node: topNode, wfId: topWfId, wfName: (workflowById(topWfId) || {}).name || '',
    });
  }
  return pkg(null, null, null);
}
/* v8.81：时间流纯按开始时间；MIT 仅在渲染层加标签，不改序、不 prepend 无时刻项 */
function todayTimelineStreamEntries(pool, mitId, mitWfId) {
  return todayMergedScheduleEntries(pool);
}
function renderTodayTimelineStreamHtml(pool, mitId, opts) {
  opts = opts || {};
  let mitWfId = opts.mitWfId || null;
  if (!mitId || !mitWfId) {
    const r = resolveTodayStreamMit(pool);
    mitId = r.mitId;
    mitWfId = r.mitWfId;
  }
  const entries = todayTimelineStreamEntries(pool, mitId, mitWfId);
  if (!entries.length) return '';
  return entries.map(ent => {
    const n = ent.node;
    const isMit = !!(mitId && mitWfId && n.id === mitId && ent.wfId === mitWfId);
    const est = n.estimateMinutes != null ? `${n.estimateMinutes}′` : '';
    const meta = [ent.wfName, est, n._overflow ? '溢出' : ''].filter(Boolean).join(' · ');
    return `<button type="button" class="peach-t-item${isMit ? ' mit' : ''}"
    data-stream-id="${esc(n.id)}" data-stream-wf="${esc(ent.wfId)}">
    <div class="peach-t-time">${n.time ? esc(String(n.time).slice(0, 5)) : '未排'}</div>
    <div class="peach-t-title">${isMit ? '<span class="peach-t-mit-tag">MIT</span> ' : ''}${esc(n.text || '')}</div>
    ${meta ? `<div class="peach-t-meta">${esc(meta)}</div>` : ''}
  </button>`;
  }).join('');
}
/* v8.44：今夜已总结？用于收工态（避免晚总结后今日流空白） */
function eveningWrappedToday() {
  try {
    ensureScoreMeta();
    const dk = dateKey();
    if (state.meta.dayNotes && String(state.meta.dayNotes[dk] || '').trim()) return true;
    const goods = (state.meta.goodThings && state.meta.goodThings[dk]) || [];
    if (goods.some(g => String(g || '').trim())) return true;
    return Object.keys(state.meta.eveningDispo || {}).some(k => String(k).startsWith(dk + '|'));
  } catch (e) { return false; }
}
function todayDoneStreamHtml() {
  try {
    const log = ((state.meta && state.meta.executionLog) || {})[dateKey()] || null;
    const entries = log && Array.isArray(log.entries) ? log.entries : [];
    if (!entries.length) return '';
    return entries.map(en => {
      const hm = en.t ? (() => { const dt = new Date(en.t); return pad2(dt.getHours()) + ':' + pad2(dt.getMinutes()); })() : '✓';
      return `<div class="peach-t-item done" aria-disabled="true">
        <div class="peach-t-time">${esc(hm)}</div>
        <div class="peach-t-title">${esc(en.text || '')}</div>
        ${en.wfName ? `<div class="peach-t-meta">${esc(en.wfName)}</div>` : ''}
      </div>`;
    }).join('');
  } catch (e) { return ''; }
}
function bindTodayTimelineStream(root) {
  if (!root) return;
  root.querySelectorAll('[data-stream-id]').forEach(btn => {
    btn.onclick = (e) => {
      e.preventDefault();
      openPeachStreamSheet(btn.dataset.streamWf, btn.dataset.streamId);
    };
  });
}
/* v8.72：汇总/自动排程后侧栏时间流与「今日排期」同源（hub 子视图不跑 renderTodayPanel 时也要刷新） */
function refreshTodayAsideTimeline(pool) {
  if (!isPeachTheme()) return;
  try {
    renderTodayAside(pool || todaySchedulePoolAll({ quiet: true }));
  } catch (e) { console.error('[refreshTodayAsideTimeline]', e); }
}
/* v8.78：右栏/移动「需要关注」常驻（空态也显示）；预览含逾期+停滞+暂停+收件箱 */
function buildPeachAttentionAsideHtml(opts) {
  opts = opts || {};
  const lim = { od: 2, stale: 2, parked: 2, inbox: 3, ...opts.limits };
  const cards = [];
  let totalN = 0;
  try {
    const _so = attentionStaleOverdue();
    const od = _so.od || [];
    const stale = _so.stale || [];
    const parked = parkedEntries();
    const inbox = inboxPending();
    totalN = od.length + stale.length + parked.length + inbox.length;
    od.slice(0, lim.od).forEach(a => {
      const meta = a.node && a.node.overdue ? '已逾期' : '临近到期';
      cards.push(`<div class="peach-attn-card peach-attn-card--od"><b>🚨 ${esc((a.node && a.node.text) || '逾期项')}</b>${esc(meta)} · ${esc(a.wfName || '')}</div>`);
    });
    stale.slice(0, lim.stale).forEach(a => {
      const meta = a.days >= 999 ? '从未激活' : `${a.days} 天无动静`;
      cards.push(`<div class="peach-attn-card"><b>${esc((a.node && a.node.text) || '停滞项')}</b>${esc(meta)} · ${esc(a.wfName || '')}</div>`);
    });
    parked.slice(0, lim.parked).forEach(p => {
      cards.push(`<div class="peach-attn-card"><b>${esc((p.node && p.node.text) || '暂停中')}</b>${esc(p.node && p.node.waitNote ? p.node.waitNote : '等待 / 阻塞')}</div>`);
    });
    inbox.slice(0, lim.inbox).forEach(it => {
      cards.push(`<button type="button" class="peach-attn-card peach-attn-card--inbox" data-peach-inbox="1"><b>📥 ${esc((it.text || '').slice(0, 28) || '待澄清')}</b>点此去收件箱澄清</button>`);
    });
  } catch (e) { }
  const body = cards.length
    ? cards.join('') + (totalN > cards.length
      ? `<p class="hint peach-attn-more-n">另有 ${totalN - cards.length} 项</p>`
      : '')
    : '<p class="hint peach-attn-empty">✨ 暂无逾期、停滞、暂停或待澄清</p>';
  return `${body}
    <button type="button" class="peach-attn-more">查看全部关注区</button>`;
}
function bindPeachAttention(root, active = true) {
  root.querySelectorAll('[data-peach-inbox]').forEach(el => { el.onclick = () => revealInboxClarify(); });
  const expand = root.querySelector('.peach-attn-more');
  if (!expand) return;
  if (active) expand.id = 'peachExpandAttn';
  expand.onclick = (e) => { e.stopPropagation(); openFullAttentionPanel(); };
}
/** 算一次余力/时间流/关注/下一项提示，桌面 aside 与手机 stream 共用 */
function buildPeachAsideModel(pool) {
  const d = dayPlanFeasibilityAll();
  const remain = Math.max(0, (d.cap || 0) - (d.est || 0));
  const usedPct = d.cap ? Math.min(100, Math.round((d.est / d.cap) * 100)) : 0;
  const segsN = 8;
  const segsOn = Math.round((usedPct / 100) * segsN);
  const segs = Array.from({ length: segsN }, (_, i) => `<i${i < segsOn ? ' class="on"' : ''}></i>`).join('');
  const remainH = fmtHours(remain);
  const energyCardInner = `
    <div class="peach-energy-card">
      <div class="peach-energy-hd"><span>今日余力</span><span class="peach-energy-tag">${d.over ? '偏紧' : '余量充足'}</span></div>
      <div class="peach-big">${remainH}h</div>
      <div class="peach-segs" aria-hidden="true">${segs}</div>
      <div class="peach-energy-meta"><span>已排 ${d.est}′</span><span>日容量 ${fmtHours(d.cap)}h</span></div>
    </div>`;
  const energySlimHtml = `<div class="peach-energy-slim" title="今日可投入余量（容量−已排），不是精力流向图">
      <span class="peach-energy-slim-k">余力</span>
      <b class="peach-energy-slim-v">${remainH}h</b>
      <span class="peach-energy-slim-meta">已排 ${d.est}′ · 容量 ${fmtHours(d.cap)}h · ${d.over ? '偏紧' : '够用'}</span>
      <span class="peach-segs peach-segs--slim" aria-hidden="true">${segs}</span>
    </div>`;
  const energyHtml = `<p class="peach-aside-lbl">今日余力</p>${energyCardInner}`;
  const streamMit = resolveTodayStreamMit(pool);
  const streamInner = renderTodayTimelineStreamHtml(pool, streamMit.mitId, { mitWfId: streamMit.mitWfId });
  const mitEnt = streamMit.mitEntry;
  const untimedMit = mitEnt && !mitEnt.node.time ? peachMitInlineHtml(mitEnt) : '';
  const streamHtml = `<p class="peach-aside-lbl">时间流 · 全项目</p>${untimedMit}` + (streamInner
    ? `<div class="peach-timeline">${streamInner}</div>`
    : '<p class="hint">给任务设「计划时间」后会出现在这里（汇总全部项目）</p>');
  let attnHtml = '';
  try { attnHtml = buildPeachAttentionAsideHtml(); } catch (e) { attnHtml = ''; }
  let tipTxt = '';
  try {
    const left = (pool || []).filter(e => e && e.node && !e.node.done && !e.node._overflow);
    const ordered = sortTodayExecEntries(left, { pins: todayListPinsFor() });
    const next = ordered[0];
    if (next && next.node) {
      const hm = next.node.time ? String(next.node.time).slice(0, 5) + ' · ' : '';
      tipTxt = `下一项 ${hm}${(next.node.text || '').slice(0, 20)}`;
    }
  } catch (e) { }
  let streak = 0;
  try { streak = (completionStreaks() || {}).cur || 0; } catch (e) { }
  let grade = '—';
  try { grade = (todayScore() || {}).grade || '—'; } catch (e) { }
  if (!tipTxt) tipTxt = streak ? `连续 ${streak} 天 · 表现 ${grade}` : '';
  return { energyHtml, energySlimHtml, streamHtml, streamInner, untimedMit, attnHtml, tipTxt, mitEnt };
}
function fillTodayMobileStream(mobile, pool, model, mode) {
  if (!mobile) return;
  const { energySlimHtml, streamHtml, streamInner, untimedMit, attnHtml, tipTxt, mitEnt } = model;
  if (mode.peachMobile) {
    const scopeLbl = '全项目（与今日汇总）';
    const timedN = todayMergedScheduleEntries(pool).length;
    const streamCount = (pool || []).filter(e => e?.node && !e.node.done).length;
    const idle = !streamCount && !mitEnt;
    const doneHtml = idle ? todayDoneStreamHtml() : '';
    const doneN = completionByDay()[dateKey()] || 0;
    const wrapped = idle && eveningWrappedToday();
    let statusHtml = '';
    if (wrapped) {
      statusHtml = `<div class="peach-mit-inline peach-mit-wrap">
          <div class="ph-lbl">今夜已收工</div>
          <div class="ph-title">今日完成 ${doneN} 项</div>
          <div class="ph-meta peach-mit-time">未完成已顺延或放下 · 明天见</div>
        </div>`;
    } else if (idle && doneN) {
      statusHtml = `<div class="peach-mit-inline peach-mit-wrap">
          <div class="ph-lbl">今日清单已清空</div>
          <div class="ph-title">完成 ${doneN} 项 · 干得漂亮</div>
        </div>`;
    }
    const timeline = streamInner || doneHtml;
    const tlSec = timeline ? `<div class="peach-timeline">${timeline}</div>` : '';
    const streamTitle = statusHtml ? '今日完成' : '时间流';
    const streamSub = [
      scopeLbl,
      streamCount ? `已排 ${timedN} · 池内 ${streamCount} 项` : '',
      tipTxt,
    ].filter(Boolean).join(' · ');
    const journeyStrips = buildTodayJourneyStripsHtml({ peachMobile: true });
    const journeySec = journeyStrips
      ? `<div class="peach-m-journey" id="peachMobileJourney">${journeyStrips}</div>` : '';
    mobile.innerHTML =
      journeySec +
      `<div class="peach-m-card peach-m-card--day peach-m-card--stream">` +
      `<div class="peach-m-card-h"><div class="peach-m-card-h--row"><h2>${streamTitle}</h2>` +
      `<div class="peach-m-card-h-acts">${mitEnt ? `<button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="btnSkipMit" title="${esc(MIT_SKIP_BTN_TITLE)}">换一批</button>` : ''}` +
      `<button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" id="peachOpenHub" title="全项目排期与今日池">📊 汇总</button></div></div><p>${esc(streamSub)}</p></div>` +
      (untimedMit || statusHtml || (!timeline ? `<p class="hint">${idle ? '今天暂无安排，可从规划生成任务' : '尚未安排时间，可在执行清单中调整'}</p>` : '')) +
      tlSec +
      `</div>` +
      `<div class="peach-m-card peach-m-card--attn"><details class="peach-m-fold" open><summary>需要关注</summary>${attnHtml}</details></div>`;
    mobile.hidden = false;
    bindTodayTimelineStream(mobile);
    bindPeachMobileChrome(mobile);
    bindPeachAttention(mobile);
    bindTodayJourneyStrips(mobile);
    return;
  }
  if (mode.narrowDesk) {
    mobile.innerHTML = energySlimHtml +
      `<div class="peach-m-card peach-m-card--stream">${streamHtml}</div>` +
      `<div class="peach-m-card peach-m-card--attn"><p class="peach-aside-lbl">需要关注</p>${attnHtml}</div>`;
    mobile.hidden = false;
    bindTodayTimelineStream(mobile);
    bindPeachMobileChrome(mobile);
    bindPeachAttention(mobile);
    return;
  }
  mobile.replaceChildren();
  mobile.hidden = true;
}
function renderTodayAside(pool) {
  const asideE = document.getElementById('todayAsideEnergy');
  const asideT = document.getElementById('todayAsideTimeline');
  const asideA = document.getElementById('todayAsideAttn');
  const mobile = document.getElementById('todayMobileStream');
  const mode = layoutMode();
  if (!mode.peach) {
    if (asideE) asideE.replaceChildren();
    if (asideT) asideT.replaceChildren();
    if (asideA) asideA.replaceChildren();
    if (mobile) { mobile.replaceChildren(); mobile.hidden = true; }
    return;
  }
  const model = buildPeachAsideModel(pool);
  if (asideE) asideE.innerHTML = model.energyHtml;
  if (asideT) {
    asideT.innerHTML = model.streamHtml;
    bindTodayTimelineStream(asideT);
    bindPeachMobileChrome(asideT);
  }
  if (asideA) {
    asideA.innerHTML = `<p class="peach-aside-lbl">需要关注</p>${model.attnHtml}`;
    bindPeachAttention(asideA, !mode.narrowDesk);
  }
  fillTodayMobileStream(mobile, pool, model, mode);
}
function mountPeachShellChrome() {
  const slot = document.getElementById('peachTopbarSlot');
  const topbar = document.getElementById('topbar');
  const actions = topbar && topbar.querySelector('.topbar-actions');
  const menu = document.getElementById('btnDrawer');
  if (!isPeachTheme()) {
    if (topbar && actions && slot && slot.contains(actions)) {
      const chip = topbar.querySelector('.today-chip');
      if (chip) topbar.insertBefore(actions, chip);
      else topbar.appendChild(actions);
    }
    if (topbar && menu && slot && slot.contains(menu)) topbar.insertBefore(menu, topbar.firstChild);
    return;
  }
  if (slot && actions && !slot.contains(actions)) slot.appendChild(actions);
  if (menu && slot && !slot.contains(menu)) slot.insertBefore(menu, slot.firstChild);
}
function renderTodayTimelineHtml(pool, mitId, mitWfId) {
  const timed = (pool || []).filter(ent => ent && ent.node && ent.node.time && !ent.node.done);
  if (!timed.length) return '';
  let startMin = 8 * 60, endMin = 22 * 60;
  try {
    const dow = today0().getDay();
    const kind = (dow === 0 || dow === 6) ? 'weekend' : 'workday';
    const wins = typeof globalTimeWindows === 'function' ? globalTimeWindows(kind) : [];
    if (wins && wins.length) {
      startMin = Math.min(...wins.map(w => hmToMin(w.start)));
      endMin = Math.max(...wins.map(w => hmToMin(w.end)));
    }
  } catch (e) { }
  const entries = timed.map(ent => ({
    ...ent,
    isMit: !!(mitId && ent.node.id === mitId && ent.wfId === mitWfId),
  }));
  const tl = buildDayTimelineBlocks(entries, { startMin, endMin });
  if (!tl.blocks.length) return '';
  const hours = [];
  for (let m = Math.floor(tl.startMin / 60) * 60; m <= tl.endMin; m += 60) {
    hours.push(`<span class="tl-h" style="top:${((m - tl.startMin) / Math.max(1, tl.endMin - tl.startMin)) * 100}%">${pad2(Math.floor(m / 60))}:00</span>`);
  }
  const blocks = tl.blocks.map(b =>
    `<button type="button" class="tl-block${b.mit ? ' mit' : ''}${b.overflow ? ' ovf' : ''}" data-tl-id="${b.id}" data-tl-wf="${b.wfId}" style="top:${b.topPct}%;height:${b.heightPct}%" title="${esc(b.time)} · ${esc(b.text)} · 点击微调开始时间">${esc((b.text || '').slice(0, 14))}<i>${esc(b.time)}</i></button>`
  ).join('');
  return `<details class="today-timeline fold" id="todayTimeline"><summary title="今日已排时间的任务竖轴预览（不接外部日历）">日时间轴 · ${tl.blocks.length} 块</summary>
    <div class="tl-rail"><div class="tl-hours">${hours.join('')}</div><div class="tl-lane">${blocks}</div></div>
    <div class="hint tl-hint">点击色块可改开始时间，不影响其他已排任务。不接 Google/Outlook 同步。</div>
  </details>`;
}
function bindTodayTimeline(root) {
  if (!root) return;
  root.querySelectorAll('[data-tl-id]').forEach(btn => {
    btn.onclick = () => openTodayTaskTimeEditor(btn.dataset.tlWf, btn.dataset.tlId);
  });
}
function afterChange() {
  // v8.8: 全链容错 —— 任一环节抛错不中断后续（否则删除/新建项目后 UI 停在旧状态，表现为「没反应/没同步」）
  const safe = (label, fn) => { try { fn(); } catch (e) { console.error('[afterChange]', label, e); } };
  // v8.31: 收件箱保鲜（超 N 天 → someday）；脏了才 saveMeta，避免无意义写盘
  safe('expireStaleInbox', () => {
    ensureScoreMeta();
    const inbox = state.meta.inbox || [];
    const undos = inbox.map(it => it && captureFields(it, ['status', 'expiredAt'])).filter(Boolean);
    const n = expireStaleInbox();
    if (n > 0) {
      if (!saveMeta()) {
        undos.forEach(undo => undo());
        return;
      }
      showToast(`☁ ${n} 条收件箱已超过保鲜期，移入「以后再说」`);
    }
  });
  safe('invalidateTreeCache', invalidateTreeCache);
  safe('ensureWorkflows', ensureWorkflows);
  safe('ensureAllEstimates', ensureAllEstimates);
  safe('syncTop', syncTop);
  safe('renderWorkflowBar', renderWorkflowBar);
  safe('renderProgress', renderProgress);
  safe('renderSidebar', renderSidebar);
  safe('renderPomoBar', renderPomoBar);
  safe('renderAppTitle', renderAppTitle);
  safe('syncSimpleModeClass', syncSimpleModeClass);
  _viewStale.today = _viewStale.plan = _viewStale.insights = _viewStale.history = _viewStale.ai = true;
  safe('renderViewGroup', () => renderViewGroup(currentView()));
  safe('tickReminders', tickReminders);
}
function doParse(options) {
  const raw = document.getElementById('input').value.trim();
  if (!raw) { showToast('请先输入目标文本'); return false; }
  ensureWorkflows();
  const parsed = parseText(raw);
  if (!state.workflows.length) {
    if (!createWorkflow({ name: parsed[0].text }, null, parsed)) return false;
  } else {
    const rollback = stageActiveTreeReplacement(parsed);
    if (!save()) { rollback(); return false; }
    afterChange();
  }
  warnIfOverCapacity('新解析的目标流');
  // v7.0: 解析后直接跳转到目标规划页面
  if (!options?.keepView) switchView('plan');
}

/* ============ v6.9 目标补充向导 ============ */
function initDemoSelect() {
  const sel = document.getElementById('demoSelect');
  const lib = typeof GoalFlowDemos !== 'undefined' ? GoalFlowDemos.list : null;
  if (!sel || !lib || !lib.length) return;
  sel.innerHTML = lib.map(d => `<option value="${d.id}">${d.title}</option>`).join('');
}
function loadDemo(options) {
  const sel = document.getElementById('demoSelect');
  const id = sel && sel.value ? sel.value : 'sales';
  const pack = typeof GoalFlowDemos !== 'undefined' ? GoalFlowDemos.get(id) : null;
  const demo = pack ? pack.text : '';
  if (!demo) { showToast('示例库未加载'); return; }
  document.getElementById('input').value = demo;
  doParse(options);
}
async function clearAll() {
  // v8.9：原生 confirm 改页内确认弹窗（同 v8.8 deleteWorkflow——部分 WebView 静默吞 confirm，点了没反应）
  const okClear = await confirmModal({
    icon: '🗑', title: '清空全部', danger: true, okText: '清空',
    text: '确定清空全部目标流与本地保存？',
    sub: '所有项目、今日计划、本周重点与习惯打卡记录都会清除。',
  });
  if (!okClear) return;
  // v6.3 撤销：清空前快照工作流；v8.9: meta 一并快照（引用类数据随清空删除，undo 需一并还原）
  const snapshot = () => ({ workflows: state.workflows, activeWorkflowId: state.activeWorkflowId,
    nodes: state.nodes, topId: state.topId, topWfId: state.topWfId, topPin: state.topPin, meta: state.meta, pomo: state.pomo });
  const snap = snapshot();
  const copy = obj => {
    const result = { ...obj };
    const preserved = _preservedStorage.get(obj);
    if (preserved) _preservedStorage.set(result, preserved);
    return result;
  };
  state.meta = copy(snap.meta);
  for (const key of ['planShare', 'capacity', 'habitStreaks', 'weekPlans']) {
    if (state.meta[key]) state.meta[key] = copy(state.meta[key]);
  }
  for (const [key, plan] of Object.entries(state.meta.weekPlans || {})) {
    if (Array.isArray(plan?.rocks)) state.meta.weekPlans[key] = copy(plan);
  }
  if (state.pomo) state.pomo = { ...state.pomo };
  // v8.9：清掉指向旧工作流的散落引用（此前只删流本体，大石头/打卡/预选全成孤儿）
  (state.workflows || []).forEach(w => purgeWorkflowRefs(w.id));
  state.nodes = [];
  state.topId = null;
  state.topWfId = null;
  state.topPin = null;
  state.workflows = [];
  state.activeWorkflowId = null;
  if (save() === false) { Object.assign(state, snap); return; }
  // 撤销不回放整份旧 meta（尤其是提交版本和随后编辑的备注）。同一引用组有新写入时拒绝覆盖。
  const changedRefs = ['weekPlans', 'pendingActions', 'tomorrowMit', 'planShare', 'capacity', 'habitStreaks']
    .filter(key => JSON.stringify(snap.meta[key]) !== JSON.stringify(state.meta[key]))
    .map(key => [key, JSON.stringify(state.meta[key])]);
  const unboundPomo = state.pomo;
  const ta = document.getElementById('input'); if (ta) ta.value = '';
  afterChange();
  showUndoToast('已清空全部目标流', () => {
    if (state.workflows.length || state.nodes.length) {
      showToast('已有新的项目或任务，未覆盖当前数据');
      return;
    }
    const cleared = snapshot();
    if (changedRefs.some(([key, baseline]) => JSON.stringify(state.meta[key]) !== baseline)) {
      showToast('关联记录已变化，未覆盖当前数据');
      return;
    }
    const meta = copy(state.meta);
    changedRefs.forEach(([key]) => { meta[key] = snap.meta[key]; });
    const pomo = state.pomo === unboundPomo && snap.pomo?.wfId && !state.pomo?.wfId
      ? { ...state.pomo, wfId: snap.pomo.wfId, nodeId: snap.pomo.nodeId } : state.pomo;
    Object.assign(state, snap, { meta, pomo });
    if (save() === false) { Object.assign(state, cleared); return; }
    syncTreeToInput();
    afterChange();
  });
}
function wfExpanded(id) {
  if (!state.meta) return false;
  if (!state.meta.wfExpanded) state.meta.wfExpanded = {};
  return !!state.meta.wfExpanded[id];
}
function toggleWfExpanded(id) {
  if (!state.meta) state.meta = {};
  if (!state.meta.wfExpanded) state.meta.wfExpanded = {};
  state.meta.wfExpanded[id] = !state.meta.wfExpanded[id];
  saveMeta();
  renderWorkflowBar();
}
function wfLeafCounts(nodes, node) {
  let t = 0, d = 0;
  (function wk(x) {
    if (x.parentId && (!x._children || !x._children.length)) { t++; if (x.done) d++; }
    (x._children || []).forEach(wk);
  })(node);
  return { t, d };
}
function wfTreePreviewHtml(w) {
  const nodes = w.nodes || [];
  if (!nodes.length) return '<div class="wf-empty">空项目 · 去「输入目标」解析</div>';
  computeTree(nodes);
  const root = nodes.find(n => !n.parentId) || nodes[0];
  const kids = (root._children || []);
  const shown = kids.slice(0, 5);
  let h = `<div class="wf-root" title="${esc(root.text)}">▾ ${esc(root.text.length > 18 ? root.text.slice(0, 18) + '…' : root.text)}</div>`;
  shown.forEach(c => {
    const k = wfLeafCounts(nodes, c);
    h += `<div class="wf-kid">· ${esc(c.text.length > 15 ? c.text.slice(0, 15) + '…' : c.text)}${k.t ? `<span class="wf-kprog">${k.d}/${k.t}</span>` : ''}</div>`;
  });
  if (kids.length > 5) h += `<div class="wf-kid dim">… 其余 ${kids.length - 5} 支</div>`;
  return h;
}
function projectRelations() {
  const byTag = {};
  state.workflows.forEach(w => {
    (w.tags || []).forEach(t => { (byTag[t] = byTag[t] || []).push(w.name || '未命名'); });
  });
  const rels = Object.keys(byTag).filter(t => byTag[t].length > 1).map(t => ({ tag: t, names: byTag[t] }));
  // 时间段重叠也算一种关系
  const ranges = state.workflows.filter(w => w.startDate && w.endDate);
  const overlaps = [];
  for (let i = 0; i < ranges.length; i++) for (let j = i + 1; j < ranges.length; j++) {
    const a = ranges[i], b = ranges[j];
    if (a.startDate <= b.endDate && b.startDate <= a.endDate) overlaps.push([a.name, b.name]);
  }
  return { rels, overlaps };
}
function setTodaySubview(mode) {
  const next = mode === 'hub' ? 'hub' : 'exec';
  if (next === _todaySubview && next === 'hub') return;
  _todaySubview = next;
  document.body.classList.toggle('today-sub-hub', _todaySubview === 'hub');
  const hub = document.getElementById('todayHubPanel');
  const sideBtn = document.getElementById('sideTodayHub');
  if (hub) {
    if (_todaySubview === 'hub') {
      hub.removeAttribute('hidden');
      renderTodayHubPanel();
    } else hub.setAttribute('hidden', '');
  }
  if (sideBtn) sideBtn.classList.toggle('on', _todaySubview === 'hub');
  try { renderPeachTodayHead(); } catch (e) { }
  try { renderAppTitle(); } catch (e) { }
  try { renderTodayJourneyBar(); } catch (e) { }
}
function resolveTodayMitEntry(pool) {
  return resolveTodayStreamMit(pool).mitEntry;
}
function schedulePreviewLines(draft) {
  const changes = draft.rows.filter(r => r.from !== r.to).length;
  const missing = draft.rows.filter(r => !r.to).length;
  const lines = [draft.retained ? '无法容纳全部原有任务，本次不改动任何排期。'
    : `调整 ${changes} 项 · 未排时 ${missing} 项 · 任务间隔 10 分钟`];
  for (const r of draft.rows) {
    const name = workflowById(r.wfId)?.name || '项目';
    const change = r.from === r.to ? (r.from || '未排时') : `${r.from || '未排时'} → ${r.to}`;
    lines.push(`${name} · ${r.node.text}\n${change} · ${r.reason || (r.from === r.to ? '保持' : r.duration + ' 分钟')}`);
  }
  return lines;
}
function bindTodayHubPanel(root) {
  if (!root) return;
  try { bindPeachMitHero(root); } catch (e) { }
  root.querySelectorAll('[data-peach-stream-open]').forEach(b => {
    b.onclick = () => openPeachStreamSheet(b.dataset.wf, b.dataset.peachStreamOpen);
  });
  root.querySelectorAll('[data-thub-filter]').forEach(b => {
    b.onclick = (e) => {
      e.preventDefault();
      setTodayWfFilter(b.dataset.thubFilter);
      setTodaySubview('exec');
      switchView('today');
      afterChange();
    };
  });
  const pack = root.querySelector('#thubPack');
  root.querySelectorAll('[data-hub-time]').forEach(b => {
    b.onclick = () => openTodayTaskTimeEditor(b.dataset.wf, b.dataset.hubTime);
  });
  if (pack) pack.onclick = async () => {
    try {
      const expected = todayScheduleDraft({ repack: true });
      if (!expected.rows.length) { showToast('今日暂无可排程的任务'); return; }
      const changes = expected.rows.some(r => r.from !== r.to);
      const ok = await confirmModal({
        icon: '🗓', title: '今日排期预览',
        text: '按项目顺位和空闲时段重新排程。锁定时间及手动提醒不变。',
        details: schedulePreviewLines(expected),
        okText: changes ? '确认调整' : '知道了',
      });
      if (!ok || !changes) return;
      const result = packTodayExecSchedule({ repack: true, expected });
      if (result.packed) afterChange();
    } catch (e) { showToast('自动排程失败：' + e.message); }
  };
  const back = root.querySelector('#thubBackExec');
  if (back) back.onclick = () => setTodaySubview('exec');
}
function renderTodayHubPanel() {
  const root = document.getElementById('todayHubPanel');
  if (!root) return;
  ensureWorkflows();
  flushActiveWorkflow();
  let pool = [];
  try { pool = todaySchedulePoolAll(); } catch (e) { pool = []; }
  syncTop(pool);
  const d = dayPlanFeasibilityAll(pool);
  const wfs = (typeof workflowsOrderedForToday === 'function' ? workflowsOrderedForToday() : state.workflows.filter(w => !w.archived))
    .filter(w => w && !w.archived && wfStarted(w));
  const merged = todayHubMergedScheduleHtml(pool);
  const mitEntry = resolveTodayMitEntry(pool);
  const mitBlk = mitEntry ? peachMitInlineHtml(mitEntry) : '<p class="hint thub-mit-empty">暂无 MIT——算法会在今日池里自动钉选当下最重要</p>';
  const blocks = wfs.length
    ? wfs.map(w => todayHubWfBlockHtml(w, pool)).join('')
    : '<p class="hint">暂无进行中的项目——在左侧新建或检查项目开始日期</p>';
  const filt = todayWfFilterId();
  const filtWf = filt ? workflowById(filt) : null;
  const scopeNote = `执行区只看「${esc((filtWf && filtWf.name) || '当前项目')}」· 本页汇总全项目`;
  root.innerHTML = `<div class="thub-page">
    <div class="thub-page-hd">
      <h2>📊 今日汇总</h2>
      <p class="hint thub-scope-mnemonic" title="多项目口径">${scopeNote} · 点项目块「只看」可收窄执行清单 · 预估 ${d.est}′ / 日容量 ${fmtHours(d.cap)}h · ${d.count} 叶${d.over ? ` · 超出 ${d.est - d.cap}′` : ''}</p>
      <div class="thub-page-tools">
        <button type="button" class="gf-btn gf-btn--sm gf-btn--primary" id="thubBackExec">↩ 返回执行清单</button>
        <button type="button" class="gf-btn gf-btn--sm" id="thubPack">⏩ 自动排程</button>
      </div>
    </div>
    <div class="thub-cap${d.over ? ' over' : ''}"><span>今日可做完性</span><b>${d.over ? '偏紧' : '可承载'}</b><span class="thub-cap-n">${d.est}′ / ${fmtHours(d.cap)}h</span></div>
    <section class="thub-mit">${mitBlk}</section>
    <section class="thub-merged"><div class="thub-sub">今日排期（按时间 · 全项目）</div><div class="thub-sched thub-sched--merged">${merged}</div></section>
  ${blocks}
  </div>`;
  bindTodayHubPanel(root);
  try { refreshTodayAsideTimeline(pool); } catch (e) { }
}
function todayHubMergedScheduleHtml(pool) {
  const rows = todayMergedScheduleEntries(pool);
  const { mitId, mitWfId } = resolveTodayStreamMit(pool);
  if (!rows.length) return '<p class="hint">暂无开始时间——点「自动排程」或在执行清单里设开始时间</p>';
  return rows.map(e => {
    const n = e.node;
    const tag = e.wfName ? `<span class="thub-wf-tag">${esc((e.wfName || '').slice(0, 8))}</span>` : '';
    const mit = n.id === mitId && e.wfId === mitWfId ? '<span class="peach-t-mit-tag">MIT</span> ' : '';
    return `<div class="thub-row thub-row--merged">${tag}<span class="thub-time">${esc((n.time || '').slice(0, 5))}</span><span class="thub-t">${mit}${esc((n.text || '').slice(0, 40))}</span><span class="thub-est">${n.estimateMinutes ? n.estimateMinutes + '′' : '—'}</span></div>`;
  }).join('');
}
function todayHubWfBlockHtml(wf, pool) {
  const rank = (typeof workflowTodayRank === 'function' ? workflowTodayRank(wf.id) : 0) + 1;
  const ents = (pool || []).filter(e => e && e.wfId === wf.id);
  const load = workflowDayLoad(wf.id, ents, state.meta.executionLog?.[dateKey()]?.entries, scheduleSpans(wf.id));
  const balance = load.balance < 0 ? `超出 ${-load.balance}′` : `剩余 ${load.balance}′`;
  const actual = load.missing ? `${load.actual}′（${load.missing} 项未填实耗）` : `${load.actual}′`;
  const leaves = ents.filter(e => e.node && !e.node.done);
  const leafHtml = leaves.length
    ? leaves.map(e => {
      const n = e.node;
      const st = n.time ? esc(String(n.time).slice(0, 5)) : (n._overflow ? '溢出' : '未排时');
      const edit = `<button type="button" class="gf-btn gf-btn--sm gf-btn--ghost" data-wf="${esc(wf.id)}" data-hub-time="${esc(n.id)}" aria-label="调整时间与锁定：${esc(n.text || '')}">${n.timeLockDk === dateKey() && n.time ? '已锁定' : '改时间'}</button>`;
      return `<div class="thub-leaf${n._overflow ? ' ovf' : ''}${n.overdue ? ' od' : ''}"><span class="thub-leaf-st">${st}</span><span class="thub-leaf-t">${esc((n.text || '').slice(0, 52))}</span>${n.estimateMinutes ? `<span class="thub-leaf-est">${n.estimateMinutes}′</span>` : ''}${edit}</div>`;
    }).join('')
    : '<p class="hint">今日池暂无叶子（可能未开始或已全部完成）</p>';
  const jump = `<button type="button" class="gf-btn gf-btn--sm gf-btn--ghost thub-jump" data-thub-filter="${wf.id}" title="在「今日行动」里只看本项目">🎯 今日只看</button>`;
  return `<section class="thub-wf" style="--wf-color:${workflowColor(wf)}">
    <div class="thub-wf-hd"><div><b>#${rank} ${esc(wf.name || '未命名')}</b><span class="thub-wf-sub">${ents.length} 项在池 · 待做 ${load.outstanding}′</span></div>${jump}</div>
    <div class="gf-project-load">今日计划 ${load.planned}′ · 实耗 ${actual} · 逾期 ${load.overdue} 项<br>
      共享窗口 ${load.capacity}′ · 扣除已记实耗和待做后${balance}</div>
    <div class="thub-sub">今日叶子</div>
    <div class="thub-leaves">${leafHtml}</div>
  </section>`;
}
function openTodayScheduleHub() {
  if (currentView() !== 'today') switchView('today', { silent: true });
  // v9.01：与侧栏/底栏「今日」一致——已在汇总页再点入口 → 退回执行清单（勿重复 render 叠层误触项目）
  if (_todaySubview === 'hub') {
    setTodaySubview('exec');
    return;
  }
  setTodaySubview('hub');
}
/* 顺位本身已提交；只有用户认可预览，才提交新的开始时间。 */
async function applyWorkflowTodayOrderMove(wfId, delta, opts) {
  opts = opts || {};
  if (!moveWorkflowTodayOrder(wfId, delta)) return { moved: false, repacked: false };
  let repack = false;
  let expected;
  if (opts.repack === true) repack = true;
  else if (opts.repack === false) repack = false;
  else if (typeof opts.confirmRepack === 'function') repack = !!(await opts.confirmRepack());
  else {
    expected = todayScheduleDraft({ repack: true, nowMin: opts.nowMin });
    repack = await confirmModal({
      icon: '↕️',
      title: '调整今日排期顺序',
      text: '项目顺位已更新。是否按新顺序重新排程今日执行清单（开始时间与提醒）？',
      sub: '选「仅改顺序」只影响预算与逾期名额，不改动已排时间。',
      details: schedulePreviewLines(expected),
      okText: '重新排程',
      cancelText: '仅改顺序',
    });
  }
  if (repack) {
    const pool = todayAggregatedPool({ respectFilter: false });
    const result = packTodayExecSchedule({ pool, quiet: opts.repack === true, nowMin: opts.nowMin, repack: true, expected });
    if (result?.saveFailed || result?.retained || result?.stale) return { moved: true, repacked: false };
  }
  return { moved: true, repacked: !!repack };
}
// 抽屉与切换器共用只读入口，避免进入带规划、项目设置和 KR 打卡的项目总览。
function archivedWorkflowsHtml() {
  const archived = state.workflows.filter(w => w.archived);
  if (!archived.length) return '';
  return `<section class="wf-rel wf-archived">
    <div class="wf-rel-h">已归档 · ${archived.length} 个项目 · 展开只读查看</div>
    ${archived.map(w => {
      const name = esc(w.name || '未命名');
      return `<div class="gf-archive-row">
        <details><summary>${name}</summary><div class="gf-archive-list"></div></details>
        <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost wf-unarch" data-wfu="${esc(w.id)}" aria-label="恢复项目「${name}」">恢复</button>
        <div role="alert"></div>
      </div>`;
    }).join('')}
  </section>`;
}
function bindArchivedWorkflows(host, onRestored) {
  host.querySelectorAll('.gf-archive-row').forEach(row => {
    const button = row.querySelector('[data-wfu]');
    const id = button.dataset.wfu;
    const details = row.querySelector('details');
    details.ontoggle = () => {
      if (!details.open) return;
      const w = workflowById(id);
      const nodes = w?.archived && Array.isArray(w.nodes) ? w.nodes : [];
      details.querySelector('.gf-archive-list').textContent =
        nodes.map(n => `${n.done ? '✓' : '·'} ${n.text || '未命名'}`).join('\n') || '暂无节点';
    };
    button.onclick = () => {
      if (!unarchiveWorkflow(id)) {
        const error = row.querySelector('[role="alert"]');
        error.textContent = workflowById(id)?.archived ? '恢复保存失败，项目仍在归档中。' : '项目已变化，请重新打开列表。';
        error.scrollIntoView({ block: 'nearest' });
        return;
      }
      if (onRestored) onRestored();
      showToast('已恢复到项目列表');
    };
  });
}
function renderPeachWorkflowBar() {
  const bar = document.getElementById('wfBar');
  if (!bar) return;
  ensureWorkflows();
  flushActiveWorkflow();
  const liveWfs = state.workflows.filter(w => !w.archived);
  let html = '';
  const ordered = (typeof workflowsOrderedForToday === 'function' ? workflowsOrderedForToday() : liveWfs);
  const todayCounts = todayCountsByWorkflow();
  ordered.forEach(w => {
    const active = w.id === state.activeWorkflowId;
    const filt = todayWfFilterId() === w.id;
    const rank = typeof workflowTodayRank === 'function' ? workflowTodayRank(w.id) : 0;
    const nodes = w.nodes || [];
    let p = 0, done = 0, total = 0, todayN = 0, complete = false;
    if (nodes.length) {
      computeTree(nodes);
      const root = nodes.find(n => !n.parentId) || nodes[0];
      const k = wfLeafCounts(nodes, root);
      if (k.t) { done = k.d; total = k.t; p = Math.round(k.d / k.t * 100); complete = k.d === k.t; }
    }
    todayN = todayCounts.get(w.id) || 0;
    const col = workflowColor(w);
    html += `<div class="peach-proj${active ? ' on' : ''}${filt ? ' filt' : ''}" data-peach-wf="${w.id}" role="button" tabindex="0" style="--wf-color:${col}" title="点击切换今日行动到此项目 · 全项目排期见「📊 今日汇总」">
      <div class="peach-proj-hd">
        <span class="peach-proj-rank" title="今日排期顺位（越靠前越先占时间与逾期补做名额）">#${rank + 1}</span>
        <button type="button" class="peach-proj-rank-btn" data-peach-rank-up="${w.id}" aria-label="上移项目顺位" title="排期更靠前">▲</button>
        <button type="button" class="peach-proj-rank-btn" data-peach-rank-dn="${w.id}" aria-label="下移项目顺位" title="排期更靠后">▼</button>
        <h4>${esc(w.name || '未命名')}</h4>
        <button type="button" class="peach-proj-edit" data-peach-edit="${w.id}" aria-label="编辑项目" title="项目设置：名称 / 标签 / 删除">✎</button>
      </div>
      <div class="peach-proj-progress" title="叶子完成进度（点下方「叶子清单」查看明细）">
        <div class="peach-proj-bar"><i style="width:${p}%;background:${col}"></i></div>
        <div class="peach-proj-meta"><span>已完成 ${done}/${total || '—'}</span><span>今日 ${todayN}</span></div>
      </div>
      <div class="peach-proj-acts">
        <button type="button" class="peach-proj-plan" data-peach-plan="${w.id}">叶子清单</button>
        ${complete ? `<button type="button" class="peach-proj-arch" data-peach-arch="${w.id}" title="叶子全部完成 · 归档">🏆 归档</button>` : ''}
      </div>
    </div>`;
  });
  html += `<button type="button" class="gf-btn gf-btn--sm wf-add" id="wfAdd" style="width:100%;margin-top:6px">＋ 新建项目</button>`;
  bar.innerHTML = html + archivedWorkflowsHtml();
  bindArchivedWorkflows(bar);
  bar.querySelectorAll('[data-peach-wf]').forEach(card => {
    const pick = (e) => {
      if (e.target.closest('[data-peach-plan],[data-peach-edit],[data-peach-arch],[data-peach-rank-up],[data-peach-rank-dn],.peach-proj-rank-btn')) return;
      const id = card.dataset.peachWf;
      const view = currentView();
      if (view === 'plan' || view === 'ai' || id !== state.activeWorkflowId) {
        switchWorkflow(id);
        return;
      }
      toggleTodayWfFilter(id);
    };
    card.onclick = pick;
    bindActivateKeys(card, pick);
  });
  bar.querySelectorAll('[data-peach-rank-up]').forEach(b => {
    b.onclick = async (e) => {
      e.stopPropagation();
      const r = await applyWorkflowTodayOrderMove(b.dataset.peachRankUp, -1);
      if (r.moved) afterChange();
    };
  });
  bar.querySelectorAll('[data-peach-rank-dn]').forEach(b => {
    b.onclick = async (e) => {
      e.stopPropagation();
      const r = await applyWorkflowTodayOrderMove(b.dataset.peachRankDn, 1);
      if (r.moved) afterChange();
    };
  });
  bar.querySelectorAll('[data-peach-plan]').forEach(b => {
    bindPseudoButton(b, (e) => {
      e.stopPropagation();
      const id = b.dataset.peachPlan;
      if (!switchWorkflow(id)) return;
      openProjectOverview(id);
    });
  });
  // v8.42：暖桃左栏补回编辑/删除入口（删除在项目设置弹窗内）
  bar.querySelectorAll('[data-peach-edit]').forEach(b => {
    b.onclick = (e) => {
      e.stopPropagation();
      openWorkflowMetaModal('edit', b.dataset.peachEdit);
    };
  });
  bar.querySelectorAll('[data-peach-arch]').forEach(b => {
    b.onclick = (e) => {
      e.stopPropagation();
      archiveWorkflow(b.dataset.peachArch);
    };
  });
  const add = document.getElementById('wfAdd');
  if (add) add.onclick = () => openWorkflowMetaModal('create');
  try {
    const onView = document.querySelector('.main-scroll .view.on');
    if (onView && onView.dataset.view === 'today') {
      renderPeachTodayHead();
      renderAppTitle();
    }
  } catch (e) { }
}
function renderWorkflowBar() {
  const bar = document.getElementById('wfBar');
  if (!bar) return;
  if (isPeachTheme()) { renderPeachWorkflowBar(); return; }
  ensureWorkflows();
  flushActiveWorkflow();
  let html = `<div class="wf-head"><span>项目 · 可多展开</span><button type="button" class="gf-btn gf-btn--sm wf-add" id="wfAdd" title="新建项目">＋</button></div>`;
  const liveWfs = state.workflows.filter(w => !w.archived);
  const archivedWfs = state.workflows.filter(w => w.archived);
  const todayCounts = todayCountsByWorkflow();
  liveWfs.forEach(w => {
    const open = wfExpanded(w.id);
    const active = w.id === state.activeWorkflowId;
    const nodes = w.nodes || [];
    let pct = '';
    let complete = false;
    if (nodes.length) {
      computeTree(nodes);
      const root = nodes.find(n => !n.parentId) || nodes[0];
      const k = wfLeafCounts(nodes, root);
      if (k.t) { pct = Math.round(k.d / k.t * 100) + '%'; complete = k.d === k.t; }
    }
    const wfCol = workflowColor(w);
    html += `<div class="wf-item${active ? ' active' : ''}${open ? ' open' : ''}" style="--wf-color:${wfCol}">
      <div class="wf-row">
        <button type="button" class="wf-toggle" data-wft="${w.id}" title="${open ? '收起' : '展开'}（不影响当前编辑）">${open ? '▾' : '▸'}</button>
        <span class="wf-dot" style="background:${wfCol}"></span>
        <button type="button" class="wf-name" data-wfs="${w.id}" title="设为当前编辑项目">${esc(w.name || '未命名')}
          <span class="wf-cnt">${nodes.length ? `${nodes.length}节点` : ''}${pct ? ` · ${pct}` : ''}</span></button>
        ${complete ? `<button type="button" class="wf-edit wf-arch" data-wfa="${w.id}" title="叶子全部完成 🎉 归档此项目（移出今日汇总）">🏆</button>` : ''}
        <button type="button" class="wf-edit" data-wfe="${w.id}" title="项目设置：名称 / 标签 / 时间段">✎</button>
      </div>`;
    if (open) {
      const tagChips = (w.tags || []).map(t => `<span class="wf-tagchip">${esc(t)}</span>`).join('');
      const range = (w.startDate || w.endDate) ? `<span class="wf-range">📅 ${esc(w.startDate || '…')} → ${esc(w.endDate || '…')}</span>` : '';
      let progBar = '';
      if (nodes.length) {
        computeTree(nodes);
        const root0 = nodes.find(n => !n.parentId) || nodes[0];
        const k = wfLeafCounts(nodes, root0);
        if (k.t) {
          const p = Math.round(k.d / k.t * 100);
          progBar = `<div class="wf-prog" data-po="${w.id}" role="button" tabindex="0" title="点击查看完成 / 未完成叶子 ${k.d}/${k.t}"><i style="width:${p}%"></i><span>${p}%</span></div>`;
        }
      }
      const todayN = todayCounts.get(w.id) || 0;
      const activeHint = active ? '✓ 当前项目 · 点名称看总览/重新规划' : '点名称 = 设为当前 + 项目总览';
      html +=`<div class="wf-body">
        ${(tagChips || range) ? `<div class="wf-meta">${tagChips}${range}</div>` : ''}
        ${progBar}
        ${wfTreePreviewHtml(w)}
        <div class="wf-foot">
          <span class="wf-today-n" title="今日行动池中属于该项目的待办">☀ 今日待办 ${todayN}</span>
          <span class="wf-hint">${activeHint}</span>
        </div>
      </div>`;
    }
    html += `</div>`;
  });
  const { rels, overlaps } = projectRelations();
  if (rels.length || overlaps.length) {
    html += `<div class="wf-rel"><div class="wf-rel-h">项目关系</div>`;
    rels.forEach(r => {
      html += `<div class="wf-rel-row" title="共享标签">🏷 <b>${esc(r.tag)}</b>：${r.names.map(n => esc(n)).join(' × ')}</div>`;
    });
    overlaps.forEach(([a, b]) => {
      html += `<div class="wf-rel-row" title="时间段重叠">⏳ ${esc(a)} × ${esc(b)} 同期推进</div>`;
    });
    html += `</div>`;
  }
  // v6.5 归档区：完成的项目只读陈列，可恢复
  if (archivedWfs.length) {
    html += `<div class="wf-rel wf-archived"><div class="wf-rel-h">🏆 归档 · ${archivedWfs.length} 个已完成项目</div>`;
    archivedWfs.forEach(w => {
      const k = wfLeafCountsAll(w.nodes);
      const when = w.archivedAt ? new Date(w.archivedAt) : null;
      html += `<div class="wf-rel-row wf-arch-row">
        <span class="wf-arch-name" title="${when ? '归档于 ' + when.toLocaleDateString() : ''}">🏆 ${esc(w.name || '未命名')} <span class="wf-cnt">${k.d}/${k.t} 叶子</span></span>
        <button type="button" class="gf-btn gf-btn--sm gf-btn--ghost wf-unarch" data-wfu="${w.id}" title="恢复到项目列表">↩ 恢复</button>
      </div>`;
    });
    html += `</div>`;
  }
  bar.innerHTML = html;
  bar.querySelectorAll('[data-wft]').forEach(b => b.onclick = e => { e.stopPropagation(); toggleWfExpanded(b.dataset.wft); });
  bar.querySelectorAll('[data-wfs]').forEach(b => b.onclick = e => { e.preventDefault(); if (switchWorkflow(b.dataset.wfs)) openProjectOverview(b.dataset.wfs); });
  bar.querySelectorAll('[data-po]').forEach(b => {
    bindPseudoButton(b, e => { e.stopPropagation(); if (switchWorkflow(b.dataset.po)) openProjectOverview(b.dataset.po); });
  });
  bar.querySelectorAll('[data-wfe]').forEach(b => b.onclick = e => { e.stopPropagation(); openWorkflowMetaModal('edit', b.dataset.wfe); });
  bar.querySelectorAll('[data-wfa]').forEach(b => b.onclick = e => { e.stopPropagation(); archiveWorkflow(b.dataset.wfa); });
  bar.querySelectorAll('[data-wfu]').forEach(b => b.onclick = e => { e.stopPropagation(); unarchiveWorkflow(b.dataset.wfu); });
  const add = document.getElementById('wfAdd');
  if (add) add.onclick = () => openWorkflowMetaModal('create');
  const ws = document.querySelector('.ws-tx p');
  if (ws) {
    const w = workflowById(state.activeWorkflowId);
    const t = (w && w.tags && w.tags.length) ? ` · ${w.tags.join(' / ')}` : '';
    ws.textContent = w ? `项目：${w.name}${t} · 今日行动跨项目` : '本地工作区 · 数据不出机';
  }
  const store = document.getElementById('wsStore');
  if (store) {
    const total = state.workflows.reduce((a, w) => a + ((w.nodes || []).length), 0);
    const saved = state.meta && state.meta.lastSavedAt;
    const time = saved ? new Date(saved) : null;
    const hhmm = time ? pad2(time.getHours()) + ':' + pad2(time.getMinutes()) : '—';
    store.textContent = `💾 ${state.workflows.length} 项目 / ${total} 节点 · 已存 ${hhmm}`;
    store.title = '数据保存在本浏览器 localStorage（换浏览器/端口需用「备份」迁移）';
  }
}
function exportPNG() {
  const svg = document.getElementById('diagram-svg');
  const xml = new XMLSerializer().serializeToString(svg);
  const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    const scale = 2;
    const cv = document.createElement('canvas');
    cv.width = svg.viewBox.baseVal.width * scale;
    cv.height = svg.viewBox.baseVal.height * scale;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, cv.height);
    g.addColorStop(0, cssVar('--bg2', '#131417')); g.addColorStop(1, cssVar('--bg0', '#08090c'));
    ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.scale(scale, scale); ctx.drawImage(img, 0, 0);
    cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '目标流.png'; a.click(); });
  };
  img.src = url;
}
