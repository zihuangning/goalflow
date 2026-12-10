/**
 * GoalFlow QA 清单与对账（改编自 wechat_fitness/scripts/e2e-checklist-lib.mjs）。
 * 真源：docs/TEST-CASES.md「双视口用例矩阵」+ 仓库内自动化套件文件名。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(__dirname, '../..');
export const testCasesPath = path.join(repoRoot, 'docs/TEST-CASES.md');
export const checklistPath = path.join(repoRoot, 'docs/qa/coverage-checklist.generated.json');

export function parseTestCasesMatrix(md) {
  const start = md.indexOf('### 双视口用例矩阵');
  const end = md.indexOf('### 高风险缺口追踪');
  if (start < 0 || end < 0) return [];
  const block = md.slice(start, end);
  const rows = [];
  for (const line of block.split(/\r?\n/)) {
    if (!/^\| T-\d+ /.test(line)) continue;
    let cols = line.split('|').map((s) => s.trim());
    if (cols[0] === '') cols = cols.slice(1);
    if (cols[cols.length - 1] === '') cols = cols.slice(0, -1);
    if (cols.length < 9) continue;
    rows.push({
      id: cols[0],
      scenario: cols[1],
      desktop: cols[2],
      mobile: cols[3],
      unit: cols[4] || '',
      smoke: cols[5] || '',
      verify: cols[6] || '',
      e2e: cols[7] || '',
      manual: cols[8] || '',
    });
  }
  return rows;
}

/** 读取 scripts/qa/scenarios/*.json（不含 _catalog.json） */
export function loadStoriesCatalog() {
  const catalogPath = path.join(repoRoot, 'scripts/qa/stories/_catalog.json');
  if (!fs.existsSync(catalogPath)) return { runnableStoryFiles: [], matrixCoverage: {} };
  const data = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const dir = path.join(repoRoot, 'scripts/qa/stories');
  const stories = (data.runnableStoryFiles || []).map((file) => {
    const p = path.join(dir, file);
    const j = JSON.parse(fs.readFileSync(p, 'utf8'));
    return { id: j.id, title: j.title, matrixIds: j.matrixIds || [], file };
  });
  return {
    runnableStoryFiles: data.runnableStoryFiles || [],
    matrixCoverage: data.matrixCoverage || {},
    stories,
  };
}

export function loadFlowScenarios() {
  const dir = path.join(repoRoot, 'scripts/qa/scenarios');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json') && f !== '_catalog.json')
    .sort()
    .map((file) => {
      const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
      return {
        file,
        id: data.id,
        title: data.title,
        flowSuite: data.flowSuite,
        matrixIds: data.matrixIds || [],
        riskAreas: data.riskAreas || [],
        stepCount: Array.isArray(data.steps) ? data.steps.length : 0,
      };
    });
}

export function listAutomationSuites() {
  const unitDir = path.join(repoRoot, 'scripts/tests/unit');
  const flowDir = path.join(repoRoot, 'scripts/tests/flow');
  const checksDir = path.join(repoRoot, 'scripts/checks');
  const e2eDir = path.join(repoRoot, 'scripts/e2e');
  const pick = (dir, re) =>
    fs.existsSync(dir)
      ? fs.readdirSync(dir).filter((f) => re.test(f)).sort()
      : [];
  return {
    unit: pick(unitDir, /\.cjs$/),
    flow: pick(flowDir, /\.cjs$/),
    verify: pick(checksDir, /^verify-.*\.cjs$/),
    smoke: pick(checksDir, /^smoke-.*\.cjs$/),
    e2e: pick(e2eDir, /\.spec\.cjs$/),
  };
}

/** 从矩阵单元格拆出套件 token（unit-v852、smoke-v853、v851、today-hub） */
export function tokensFromCell(cell) {
  if (!cell || !String(cell).trim()) return [];
  return String(cell)
    .split(/[,，、;；\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function loadChecklist(file = checklistPath) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function buildChecklist() {
  const md = fs.readFileSync(testCasesPath, 'utf8');
  const matrix = parseTestCasesMatrix(md);
  const suites = listAutomationSuites();
  let catalog = null;
  const catalogPath = path.join(repoRoot, 'scripts/qa/scenarios/_catalog.json');
  if (fs.existsSync(catalogPath)) {
    catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  }
  const storiesCatalog = loadStoriesCatalog();
  return {
    generatedAt: new Date().toISOString(),
    source: 'docs/TEST-CASES.md#双视口用例矩阵',
    matrix,
    suites,
    flowScenarios: loadFlowScenarios(),
    scenarioCatalog: catalog,
    stories: storiesCatalog.stories,
    matrixCoverage: storiesCatalog.matrixCoverage,
  };
}

/**
 * Flow 场景 JSON ↔ 本次 flow 套件是否通过
 * @param {object} report
 * @param {object} checklist
 */
export function reconcileFlowScenarios(report, checklist) {
  const passed = new Set(
    (report.passedSuites?.flow || []).map((s) => s.replace(/\.cjs$/, '')),
  );
  return (checklist.flowScenarios || []).map((sc) => {
    const base = path.basename(sc.flowSuite || '', '.cjs');
    const ok = passed.has(base) || [...passed].some((p) => (sc.flowSuite || '').includes(p));
    return {
      id: sc.id,
      title: sc.title,
      flowSuite: sc.flowSuite,
      matrixIds: sc.matrixIds || [],
      covered: ok ? '已覆盖' : '缺口',
    };
  });
}

function storyCoverageForMatrix(matrixId, storyReconcile) {
  if (!storyReconcile || !storyReconcile.matrixRollup) return '未跑';
  const row = storyReconcile.matrixRollup.find((r) => r.matrixId === matrixId);
  if (!row) return '—';
  return row.ok ? '已覆盖' : '缺口';
}

function viewportStoryStatus(report, project) {
  const sp = report.storyPack;
  if (!sp || !sp[project]) return '未测';
  const f = sp[project].failed;
  if (f == null) return '未测';
  return f === 0 ? '绿' : `红(${f})`;
}

/**
 * @param {object} report - run-pipeline 产出
 * @param {object} checklist
 */
export function reconcileMatrix(report, checklist, storyReconcile = null) {
  const passed = new Set([
    ...(report.passedSuites?.unit || []).map((s) => s.replace(/\.cjs$/, '')),
    ...(report.passedSuites?.flow || []).map((s) => s.replace(/\.cjs$/, '')),
    ...(report.passedSuites?.smoke || []).map((s) => s.replace(/\.cjs$/, '')),
    ...(report.passedSuites?.e2e || []).map((s) => s.replace(/\.spec\.cjs$/, '')),
  ]);
  const checksOk =
    !!report.steps?.find((s) => s.name === 'checks' && s.ok) ||
    (!!report.summary?.ok && !report.steps?.some((s) => s.name === 'checks' && !s.ok));
  const verifyNote = checksOk ? 'checks 全量（含 verify）' : '';

  return (checklist.matrix || []).map((row) => {
    const layers = { U: '—', S: '—', V: '—', E: '—', H: row.manual ? '待手测' : '—' };
    const matchAny = (cell, layer) => {
      const tokens = tokensFromCell(cell);
      if (!tokens.length) return;
      const hit = tokens.some((t) => {
        const bare = t.replace(/^v/, 'verify-v').replace(/^verify-vverify/, 'verify-v');
        if (layer === 'V' && (t.startsWith('v') || t.startsWith('verify'))) {
          return [...passed].some((p) => p.includes(t.replace(/^v/, '')) || p === bare)
            || (checksOk && tokensFromCell(cell).some((tok) => tok === t || tok.startsWith('v')));
        }
        if (layer === 'U') return [...passed].some((p) => p.includes(t) || t.includes(p));
        if (layer === 'S') return [...passed].some((p) => p.includes(t));
        if (layer === 'E') return report.e2eRan && [...passed].some((p) => p.includes(t));
        return false;
      });
      layers[layer] = hit ? '已覆盖' : tokens.length ? '未覆盖' : '—';
    };
    matchAny(row.unit, 'U');
    matchAny(row.smoke, 'S');
    matchAny(row.verify, 'V');
    matchAny(row.e2e, 'E');
    if (checksOk && tokensFromCell(row.verify).length && layers.V === '未覆盖') {
      layers.V = '已覆盖(checks)';
    }
    const storyLayer = storyCoverageForMatrix(row.id, storyReconcile);
    const desktopVm = viewportStoryStatus(report, 'desktop');
    const mobileVm = viewportStoryStatus(report, 'mobile');
    const requiredAuto = [row.unit, row.smoke, row.verify, row.e2e].some((c) => tokensFromCell(c).length);
    const autoCovered =
      (!row.unit || layers.U === '已覆盖') &&
      (!row.smoke || layers.S === '已覆盖') &&
      (!row.verify || layers.V.startsWith('已覆盖')) &&
      (!row.e2e || (report.e2eRan ? layers.E === '已覆盖' : '跳过'));
    return {
      ...row,
      layers,
      storyLayer,
      desktopVm,
      mobileVm,
      verifyNote,
      regressionCoverage: requiredAuto ? (autoCovered ? '已覆盖' : '缺口') : row.manual ? '仅手测' : '—',
    };
  });
}

export function escapeMdCell(s) {
  return String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
}