#!/usr/bin/env node
/** 从 TEST-CASES.md 生成 docs/qa/coverage-checklist.generated.json */
import fs from 'node:fs';
import path from 'node:path';
import { buildChecklist, checklistPath } from './lib.mjs';

const checklist = buildChecklist();
const dir = path.dirname(checklistPath);
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(checklistPath, JSON.stringify(checklist, null, 2) + '\n', 'utf8');
console.log('Wrote', checklistPath);
console.log('  matrix rows:', checklist.matrix.length);
console.log('  unit:', checklist.suites.unit.length, 'flow:', checklist.suites.flow.length);
console.log('  flowScenarios:', (checklist.flowScenarios || []).length);