const fs = require('fs');
const p = 'assets/js/gf-ui.js';
let s = fs.readFileSync(p, 'utf8');
const pairs = [
  ['本周还没排大石头 <button type="button" class="gf-btn gf-btn--sm" id="rtWeekPlan">🗓 先排本周大石头</button>',
   '本周还没定重点 <button type="button" class="gf-btn gf-btn--sm" id="rtWeekPlan">🗓 先选本周重点</button>'],
];
let n = 0;
for (const [a, b] of pairs) {
  if (!s.includes(a)) {
    console.log('MISS', a.slice(0, 40));
  } else {
    s = s.split(a).join(b);
    n++;
    console.log('OK', a.slice(0, 24));
  }
}
fs.writeFileSync(p, s);
console.log('done', n);
