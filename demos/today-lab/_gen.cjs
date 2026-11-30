/* 生成今日模块三方向初稿 HTML（自包含，双击可开） */
const fs = require('fs');
const path = require('path');
const dir = __dirname;

const DATA = `
const rocks=[{id:'r1',text:'敲定主力 SKU 定价模型',done:false},{id:'r2',text:'上线销售知识库 v1',done:true},{id:'r3',text:'完成 2 场客户共创访谈',done:false}];
const tasks=[
{id:'mit',kind:'mit',text:'联系华东区 Top3 客户，敲定 Q1 试点报价单',meta:'销售 · 剩 2 天 · 优先 86',time:'',est:45,done:false},
{id:'t1',kind:'exec',text:'给 Anna 回电话确认合同附件',meta:'销售',time:'10:30',est:15,done:false},
{id:'t2',kind:'exec',text:'录制 3 分钟产品 Demo 发给销售群',meta:'内容',time:'14:00',est:25,done:false,next:true},
{id:'t3',kind:'od',text:'更新周报里的 pipeline 数字',meta:'逾期补做',time:'',est:10,done:false},
{id:'t4',kind:'overflow',text:'改版非核心设置页图标',meta:'建议顺延',time:'',est:40,done:false}
];
const habits=[
{id:'h1',text:'晨间复盘 10 分钟',meta:'喝完第一杯咖啡之后 · 本周 4/5 · 连续 12',done:true},
{id:'h2',text:'晚间阅读 20 页',meta:'关电脑之后 · 本周 3/5 · 连续 8',done:false}
];
const doneLog=[{hm:'09:12',text:'清空昨晚邮件收件箱',score:8},{hm:'11:05',text:'写完本周销售漏斗复盘',score:15,act:28}];
const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
`;

function shell(opts) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${opts.title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${opts.fonts}" rel="stylesheet">
<style>
${opts.css}
</style>
</head>
<body>
${opts.body}
<script>
${DATA}
${opts.js}
</script>
</body>
</html>`;
}

/* ========== A 清爽 Things ========== */
const A = shell({
  title: '方向 A · 清爽今日 · Things 气质',
  fonts: 'https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;500;600;700&display=swap',
  css: `
:root{--bg:#fff;--side:#f5f5f7;--line:#ececef;--text:#1d1d1f;--muted:#86868b;--blue:#0071e3;--gold:#d4a017;--od:#c7382e;--ok:#1f8a4c}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:"DM Sans",-apple-system,sans-serif;background:var(--bg);color:var(--text);height:100vh;display:flex;overflow:hidden;font-size:14px}
.side{width:248px;background:var(--side);border-right:1px solid var(--line);padding:12px 10px;flex-shrink:0;display:flex;flex-direction:column}
.lights{display:flex;gap:7px;padding:6px 8px 14px}.lights i{width:11px;height:11px;border-radius:50%}
.lights i:nth-child(1){background:#ff5f57}.lights i:nth-child(2){background:#febc2e}.lights i:nth-child(3){background:#28c840}
.si{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:8px;color:var(--text);font-size:13.5px;cursor:default}
.si.on{background:#e8e8ed}.si .n{margin-left:auto;color:var(--muted);font-size:11px}
.sl{font-size:11px;color:var(--muted);padding:16px 10px 4px;font-weight:600}
.main{flex:1;overflow:auto}.inner{max-width:680px;margin:0 auto;padding:28px 28px 100px}
h1{font-size:28px;font-weight:700;letter-spacing:-.03em}
.date{color:var(--muted);font-size:13px;margin:4px 0 22px}
.pillrow{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}
.pill{font-size:12px;padding:5px 10px;border-radius:999px;background:#f2f2f4;color:var(--muted)}
.pill.gold{background:#fbf3d9;color:#8a6a0a}
.rocks{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px}
.rock{border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-size:12.5px;background:#fff;cursor:pointer}
.rock.done{opacity:.55;text-decoration:line-through}
.mit{border:1px solid #f0e0a8;background:linear-gradient(180deg,#fffdf5,#fff);border-radius:14px;padding:16px 18px;margin-bottom:22px;box-shadow:0 8px 28px rgba(212,160,23,.08)}
.mit .k{font-size:11px;color:#9a7412;font-weight:600;margin-bottom:6px}
.mit .t{font-size:16px;font-weight:600;line-height:1.45}
.mit .m{font-size:12.5px;color:var(--muted);margin-top:6px}
.mit .acts{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
.btn{border:0;border-radius:8px;padding:7px 12px;font-size:12.5px;font-weight:500;cursor:pointer;font-family:inherit}
.btn.p{background:var(--blue);color:#fff}.btn.g{background:#f2f2f4;color:var(--text)}
.cap{display:flex;gap:10px;margin-bottom:18px}
.cap input{flex:1;border:1px solid var(--line);border-radius:10px;padding:10px 12px;font:inherit}
.cap button{background:var(--blue);color:#fff;border:0;border-radius:10px;padding:0 14px;font:inherit;cursor:pointer}
.sec{margin-bottom:22px}
.st{font-size:12px;font-weight:600;color:var(--muted);letter-spacing:.04em;margin-bottom:8px;text-transform:uppercase}
.row{display:flex;gap:11px;align-items:flex-start;padding:10px 4px;border-bottom:1px solid var(--line);cursor:pointer}
.row:last-child{border-bottom:0}
.cb{width:18px;height:18px;border:1.5px solid #c7c7cc;border-radius:50%;margin-top:2px;flex-shrink:0;display:grid;place-items:center;font-size:11px;color:transparent}
.row.done .cb{background:var(--ok);border-color:var(--ok);color:#fff}
.row.done .tt{text-decoration:line-through;color:var(--muted)}
.tt{line-height:1.4;font-weight:500}.ss{font-size:12px;color:var(--muted);margin-top:2px}
.meta{margin-left:auto;font-size:12px;color:var(--muted);white-space:nowrap}
.meta.hot{color:var(--od)}.badge{display:inline-block;font-size:10px;background:#fbf3d9;color:#8a6a0a;border-radius:4px;padding:1px 5px;margin-left:6px}
.fold{border:1px solid var(--line);border-radius:12px;margin-bottom:12px;overflow:hidden}
.fold>button{width:100%;text-align:left;background:#fafafa;border:0;padding:12px 14px;font:inherit;cursor:pointer;display:flex;justify-content:space-between}
.fold .body{display:none;padding:8px 12px 12px}.fold .body.open{display:block}
.pulse{position:fixed;left:248px;right:0;bottom:0;background:rgba(255,255,255,.92);backdrop-filter:blur(10px);border-top:1px solid var(--line);padding:10px 28px;display:flex;gap:18px;align-items:center;font-size:12.5px;color:var(--muted)}
.pulse b{color:var(--text)}.back{color:var(--muted);text-decoration:none;font-size:12.5px;padding:10px}
@media(max-width:800px){.side{display:none}.pulse{left:0}.inner{padding:20px 16px 110px}}
`,
  body: `
<aside class="side">
  <div class="lights"><i></i><i></i><i></i></div>
  <div class="si on">今天<span class="n">5</span></div>
  <div class="si">即将到来</div>
  <div class="sl">项目</div>
  <div class="si">月入 5 万<span class="n">34%</span></div>
  <div class="si">销售方法论</div>
  <a class="back" href="index.html">← 方向实验室</a>
</aside>
<main class="main"><div class="inner" id="app"></div></main>
<div class="pulse" id="pulse"></div>
`,
  js: `
function render(){
  const doneN=tasks.filter(t=>t.done).length+habits.filter(h=>h.done).length;
  const app=document.getElementById('app');
  const mit=tasks.find(t=>t.kind==='mit');
  app.innerHTML=\`
  <h1>今天</h1>
  <p class="date">11月27日 周五 · 表现 B · 容量余 45′</p>
  <div class="pillrow"><span class="pill gold">MIT 已钉</span><span class="pill">大石头 \${rocks.filter(r=>r.done).length}/\${rocks.length}</span><span class="pill">习惯进行中</span></div>
  <div class="rocks">\${rocks.map(r=>\`<button type="button" class="rock\${r.done?' done':''}" data-toggle="\${r.id}">\${r.done?'✓ ':'○ '}\${esc(r.text)}</button>\`).join('')}</div>
  <div class="cap"><input placeholder="快速捕获：先丢进来…"><button type="button">加入</button></div>
  <section class="mit">
    <div class="k">当下最重要 · MIT</div>
    <div class="t">\${esc(mit.text)}</div>
    <div class="m">\${esc(mit.meta)} · 估 \${mit.est}′</div>
    <div class="acts"><button class="btn p" type="button">专注 25′</button><button class="btn g" type="button">换一批</button><button class="btn g" type="button" data-toggle="mit">\${mit.done?'撤销完成':'勾完'}</button></div>
  </section>
  <section class="sec"><div class="st">执行清单</div>
  \${tasks.filter(t=>t.kind!=='mit').map(t=>row(t)).join('')}
  </section>
  <section class="sec"><div class="st">习惯</div>
  \${habits.map(h=>row(h,true)).join('')}
  </section>
  <div class="fold"><button type="button" data-fold="done" aria-expanded="false">今日已完成 · \${doneLog.length}<span>▾</span></button>
  <div class="body" data-pane="done">\${doneLog.map(d=>\`<div class="row"><div class="tt">\${esc(d.text)}<div class="ss">\${d.hm}\${d.act?' · 实计 '+d.act+"′":''}</div></div><div class="meta">+\${d.score}</div></div>\`).join('')}</div></div>
  <div class="fold"><button type="button" data-fold="attn" aria-expanded="false">需要关注 · 2<span>▾</span></button>
  <div class="body" data-pane="attn"><div class="row"><div class="tt">停滞：客户共创访谈大纲<div class="ss">7 天未触碰</div></div><div class="meta hot">激活</div></div>
  <div class="row"><div class="tt">收件箱：给物流老王发对账单<div class="ss">周五前</div></div><div class="meta">澄清</div></div></div></div>
  \`;
  document.getElementById('pulse').innerHTML=\`<b>进度</b> \${doneN}/7 · <b>下一项</b> 14:00 录制 Demo · <b>连续</b> 12 天 · <b>表现</b> 72 · B\`;
  app.querySelectorAll('[data-toggle]').forEach(el=>el.onclick=()=>{
    const id=el.getAttribute('data-toggle');
    const it=tasks.concat(habits).concat(rocks).find(x=>x.id===id); if(it){it.done=!it.done; render();}
  });
  app.querySelectorAll('[data-fold]').forEach(el=>el.onclick=()=>{
    const p=app.querySelector('[data-pane="'+el.getAttribute('data-fold')+'"]');
    const open=p.classList.toggle('open'); el.setAttribute('aria-expanded',open?'true':'false');
  });
}
function row(t,habit){
  const cls=(t.done?' done':'')+(t.next?' next':'');
  const meta=t.time?t.time+(t.est?' · '+t.est+"′":''):(t.est?t.est+"′":'');
  return \`<div class="row\${cls}" data-toggle="\${t.id}"><div class="cb">✓</div><div class="tt">\${esc(t.text)}\${t.next?'<span class="badge">②</span>':''}\${t.kind==='od'?'<span class="badge" style="background:#fde8e6;color:#c7382e">逾期</span>':''}\${t.kind==='overflow'?'<span class="badge" style="background:#eee;color:#666">溢出</span>':''}<div class="ss">\${esc(t.meta||'')}</div></div><div class="meta\${t.kind==='od'?' hot':''}">\${esc(meta)}</div></div>\`;
}
render();
`
});

/* ========== B 科技 Linear ========== */
const B = shell({
  title: '方向 B · 科技今日 · Linear 工作台',
  fonts: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap',
  css: `
:root{--bg:#0b0c10;--panel:#131417;--line:#23262e;--text:#e8eaf0;--muted:#7d8590;--iris:#5e6ad2;--gold:#e8b84a;--od:#f07178;--ok:#3dd68c}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:"IBM Plex Sans",system-ui,sans-serif;background:var(--bg);color:var(--text);height:100vh;display:grid;grid-template-columns:56px 220px 1fr;overflow:hidden;font-size:13.5px}
.rail{background:#0e0f13;border-right:1px solid var(--line);display:flex;flex-direction:column;align-items:center;padding:12px 0;gap:8px}
.rail .dot{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;color:var(--muted);font-size:12px}
.rail .dot.on{background:var(--iris);color:#fff}
.side{background:var(--panel);border-right:1px solid var(--line);padding:14px 10px}
.si{padding:7px 10px;border-radius:7px;color:var(--muted);font-size:13px;margin-bottom:2px}
.si.on{background:#1a1d27;color:var(--text);box-shadow:inset 3px 0 0 var(--iris)}
.sl{font-size:10px;color:#555a66;padding:14px 10px 6px;font-family:"IBM Plex Mono",monospace;letter-spacing:.08em}
.main{overflow:auto}.inner{max-width:760px;margin:0 auto;padding:22px 24px 96px}
.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}
.crumb{font-family:"IBM Plex Mono",monospace;font-size:11px;color:var(--muted)}
h1{font-size:18px;font-weight:600}.sub{color:var(--muted);font-size:12.5px;margin-top:2px}
.chip{display:inline-flex;gap:6px;align-items:center;font-size:11px;border:1px solid var(--line);border-radius:6px;padding:3px 8px;color:var(--muted);margin-right:6px}
.chip b{color:var(--gold);font-weight:500}
.rocks{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}
.rock{border:1px solid var(--line);background:#161820;border-radius:8px;padding:6px 10px;font-size:12px;color:var(--muted);cursor:pointer}
.rock.done{color:var(--ok);border-color:#234}
.mit{border:1px solid #3a3420;background:linear-gradient(135deg,#1a1810,#131417);border-left:3px solid var(--gold);border-radius:10px;padding:14px 16px;margin:12px 0 18px}
.mit .k{font-family:"IBM Plex Mono",monospace;font-size:10px;color:var(--gold);letter-spacing:.06em;margin-bottom:6px}
.mit .t{font-size:15px;font-weight:600;line-height:1.45}
.mit .m{font-size:12px;color:var(--muted);margin-top:6px}
.acts{display:flex;gap:8px;margin-top:12px}
.btn{border:1px solid var(--line);background:#1a1d27;color:var(--text);border-radius:7px;padding:6px 10px;font:inherit;cursor:pointer;font-size:12px}
.btn.p{background:var(--iris);border-color:var(--iris);color:#fff}
.cap{display:flex;gap:8px;margin-bottom:16px}
.cap input{flex:1;background:#0e0f13;border:1px solid var(--line);border-radius:8px;padding:9px 11px;color:var(--text);font:inherit}
.cap button{background:var(--iris);color:#fff;border:0;border-radius:8px;padding:0 12px;font:inherit;cursor:pointer}
.st{font-family:"IBM Plex Mono",monospace;font-size:10px;color:#555a66;letter-spacing:.08em;margin:16px 0 8px}
.row{display:grid;grid-template-columns:18px 1fr auto;gap:10px;align-items:start;padding:9px 8px;border-radius:8px;cursor:pointer}
.row:hover{background:#161820}
.cb{width:16px;height:16px;border:1px solid #3a3f4b;border-radius:4px;margin-top:2px;display:grid;place-items:center;font-size:10px;color:transparent}
.row.done .cb{background:var(--ok);border-color:var(--ok);color:#041}
.row.done .tt{color:var(--muted);text-decoration:line-through}
.tt{line-height:1.4}.ss{font-size:11.5px;color:var(--muted);margin-top:2px}
.meta{font-family:"IBM Plex Mono",monospace;font-size:11px;color:var(--muted)}
.meta.hot{color:var(--od)}.badge{font-size:10px;border:1px solid #3a3420;color:var(--gold);border-radius:4px;padding:0 5px;margin-left:6px}
.fold{border:1px solid var(--line);border-radius:10px;margin:10px 0;overflow:hidden}
.fold>button{width:100%;text-align:left;background:#161820;border:0;color:var(--text);padding:11px 12px;font:inherit;cursor:pointer;display:flex;justify-content:space-between}
.fold .body{display:none;padding:6px 8px 10px}.fold .body.open{display:block}
.pulse{position:fixed;left:276px;right:0;bottom:0;background:rgba(11,12,16,.92);border-top:1px solid var(--line);padding:9px 20px;display:flex;gap:16px;font-size:12px;color:var(--muted);backdrop-filter:blur(8px)}
.pulse b{color:var(--text);font-weight:500}
a.back{color:var(--muted);text-decoration:none;font-size:12px;display:inline-block;margin-top:16px}
@media(max-width:900px){body{grid-template-columns:1fr}.rail,.side{display:none}.pulse{left:0}}
`,
  body: `
<nav class="rail"><div class="dot on">今</div><div class="dot">规</div><div class="dot">洞</div><div class="dot">AI</div></nav>
<aside class="side">
  <div class="si on">今日行动</div>
  <div class="si">规划</div>
  <div class="si">洞察</div>
  <div class="sl">PROJECTS</div>
  <div class="si">月入 5 万</div>
  <div class="si">销售方法论</div>
  <a class="back" href="index.html">← 方向实验室</a>
</aside>
<main class="main"><div class="inner" id="app"></div></main>
<div class="pulse" id="pulse"></div>
`,
  js: `
function render(){
  const doneN=tasks.filter(t=>t.done).length+habits.filter(h=>h.done).length;
  const app=document.getElementById('app');
  const mit=tasks.find(t=>t.kind==='mit');
  app.innerHTML=\`
  <div class="top"><div><div class="crumb">TODAY / EXEC</div><h1>今日行动</h1><div class="sub">11月27日 · GOA-今日 · 容量 8h 全局</div></div>
  <div><span class="chip"><b>MIT</b> pinned</span><span class="chip">score <b>72</b></span></div></div>
  <div class="rocks">\${rocks.map(r=>\`<button type="button" class="rock\${r.done?' done':''}" data-toggle="\${r.id}">\${r.done?'✓':'○'} \${esc(r.text)}</button>\`).join('')}</div>
  <div class="cap"><input placeholder="⌘K / 快速捕获"><button type="button">Capture</button></div>
  <section class="mit"><div class="k">MIT · FOCUS</div><div class="t">\${esc(mit.text)}</div><div class="m">\${esc(mit.meta)} · est \${mit.est}m</div>
  <div class="acts"><button class="btn p" type="button">Tomato 25</button><button class="btn" type="button">Skip</button><button class="btn" type="button" data-toggle="mit">\${mit.done?'Undo':'Done'}</button></div></section>
  <div class="st">EXECUTION</div>
  \${tasks.filter(t=>t.kind!=='mit').map(t=>row(t)).join('')}
  <div class="st">HABITS</div>
  \${habits.map(h=>row(h)).join('')}
  <div class="fold"><button type="button" data-fold="done">DONE TODAY · \${doneLog.length}<span>▾</span></button>
  <div class="body" data-pane="done">\${doneLog.map(d=>\`<div class="row"><div class="cb" style="visibility:hidden"></div><div class="tt">\${esc(d.text)}<div class="ss">\${d.hm}</div></div><div class="meta">+\${d.score}</div></div>\`).join('')}</div></div>
  <div class="fold"><button type="button" data-fold="attn">ATTENTION · 2<span>▾</span></button>
  <div class="body" data-pane="attn"><div class="row"><div class="cb" style="visibility:hidden"></div><div class="tt">Stale: 客户共创访谈大纲<div class="ss">7d untouched</div></div><div class="meta hot">ACT</div></div></div></div>
  \`;
  document.getElementById('pulse').innerHTML=\`<b>progress</b> \${doneN}/7 · <b>next</b> 14:00 Demo · <b>streak</b> 12 · <b>grade</b> B\`;
  wire(app);
}
function row(t){
  return \`<div class="row\${t.done?' done':''}" data-toggle="\${t.id}"><div class="cb">✓</div><div class="tt">\${esc(t.text)}\${t.next?'<span class="badge">#2</span>':''}<div class="ss">\${esc(t.meta||'')}</div></div><div class="meta\${t.kind==='od'?' hot':''}">\${t.time||(t.est?t.est+'m':'')}</div></div>\`;
}
function wire(app){
  app.querySelectorAll('[data-toggle]').forEach(el=>el.onclick=()=>{const id=el.getAttribute('data-toggle');const it=tasks.concat(habits).concat(rocks).find(x=>x.id===id);if(it){it.done=!it.done;render();}});
  app.querySelectorAll('[data-fold]').forEach(el=>el.onclick=()=>{const p=app.querySelector('[data-pane="'+el.getAttribute('data-fold')+'"]');p.classList.toggle('open');});
}
render();
`
});

/* ========== C 东亚书卷 ========== */
const C = shell({
  title: '方向 C · 东亚今日 · 书卷旁注',
  fonts: 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;600;700&family=Noto+Sans+SC:wght@400;500&display=swap',
  css: `
:root{--paper:#f3efe6;--ink:#1c1915;--mute:#7a7368;--line:#ddd4c4;--zhu:#b33a2b;--seal:#8c2f24;--ok:#3d6b4f}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:"Noto Sans SC",sans-serif;background:var(--paper);color:var(--ink);min-height:100vh}
.page{max-width:820px;margin:0 auto;padding:36px 28px 110px;display:grid;grid-template-columns:1fr 148px;gap:28px}
. marginal{border-left:1px solid var(--line);padding-left:14px;font-size:12px;color:var(--mute);line-height:1.7}
.marginal .h{font-family:"Noto Serif SC",serif;font-size:13px;color:var(--ink);margin-bottom:8px}
.brand{font-family:"Noto Serif SC",serif;font-size:13px;letter-spacing:.2em;color:var(--mute);margin-bottom:6px}
h1{font-family:"Noto Serif SC",serif;font-size:34px;font-weight:700;letter-spacing:.08em}
.date{color:var(--mute);font-size:13px;margin:6px 0 20px}
.rocks{display:flex;flex-direction:column;gap:8px;margin-bottom:22px}
.rock{text-align:left;background:transparent;border:0;border-bottom:1px dashed var(--line);padding:8px 0;font:inherit;cursor:pointer;color:var(--ink)}
.rock.done{color:var(--mute);text-decoration:line-through}
.mit{border:1px solid var(--line);background:#faf7f0;padding:18px 18px 16px;margin-bottom:22px;position:relative}
.mit::before{content:"要";position:absolute;top:-10px;right:14px;width:28px;height:28px;border:1px solid var(--zhu);color:var(--zhu);font-family:"Noto Serif SC",serif;font-size:14px;display:grid;place-items:center;background:var(--paper);transform:rotate(-6deg)}
.mit .k{font-size:12px;color:var(--zhu);letter-spacing:.18em;margin-bottom:8px}
.mit .t{font-family:"Noto Serif SC",serif;font-size:18px;line-height:1.55;font-weight:600}
.mit .m{font-size:12.5px;color:var(--mute);margin-top:8px}
.acts{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}
.btn{border:1px solid var(--ink);background:transparent;padding:7px 12px;font:inherit;cursor:pointer;font-size:12.5px}
.btn.p{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.cap{display:flex;gap:8px;margin-bottom:18px}
.cap input{flex:1;border:0;border-bottom:1px solid var(--line);background:transparent;padding:8px 2px;font:inherit;outline:none}
.cap button{border:1px solid var(--ink);background:transparent;padding:6px 12px;font:inherit;cursor:pointer}
.st{font-family:"Noto Serif SC",serif;font-size:15px;margin:18px 0 8px;letter-spacing:.12em}
.row{display:grid;grid-template-columns:22px 1fr auto;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);cursor:pointer}
.cb{width:18px;height:18px;border:1px solid var(--ink);margin-top:3px;display:grid;place-items:center;font-size:11px;color:transparent}
.row.done .cb{background:var(--ok);border-color:var(--ok);color:#fff}
.row.done .tt{color:var(--mute);text-decoration:line-through}
.tt{line-height:1.45}.ss{font-size:12px;color:var(--mute);margin-top:3px}
.meta{font-size:12px;color:var(--mute)}.meta.hot{color:var(--zhu)}
.fold{margin:12px 0;border-top:1px solid var(--line)}
.fold>button{width:100%;text-align:left;background:transparent;border:0;border-bottom:1px solid var(--line);padding:12px 0;font:inherit;cursor:pointer;display:flex;justify-content:space-between;letter-spacing:.08em}
.fold .body{display:none;padding:8px 0}.fold .body.open{display:block}
.pulse{position:fixed;left:0;right:0;bottom:0;background:rgba(243,239,230,.94);border-top:1px solid var(--line);padding:12px 28px;display:flex;justify-content:center;gap:28px;font-size:12.5px;color:var(--mute)}
.pulse b{color:var(--ink);font-weight:500}
.topnav{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
a.back{color:var(--mute);text-decoration:none;font-size:12.5px}
@media(max-width:760px){.page{grid-template-columns:1fr}.marginal{display:none}}
`,
  body: `
<div class="page">
  <div id="app"></div>
  <aside class="marginal">
    <div class="h">旁注</div>
    <p>今日只守一件要事。其余按时刻入列，溢出沉底，不抢视线。</p>
    <p style="margin-top:12px">大石头是本周承诺；习惯跟在「之后」——先动作，再打卡。</p>
    <p style="margin-top:12px">朱印只盖在 MIT 上。</p>
    <p style="margin-top:18px"><a class="back" href="index.html">← 方向实验室</a></p>
  </aside>
</div>
<div class="pulse" id="pulse"></div>
`,
  js: `
function render(){
  const doneN=tasks.filter(t=>t.done).length+habits.filter(h=>h.done).length;
  const app=document.getElementById('app');
  const mit=tasks.find(t=>t.kind==='mit');
  app.innerHTML=\`
  <div class="topnav"><div class="brand">GOALFLOW · 今日</div></div>
  <h1>今日</h1>
  <p class="date">十一月廿七 · 表现 ethereal B · 余力四十五刻</p>
  <div class="rocks">\${rocks.map(r=>\`<button type="button" class="rock\${r.done?' done':''}" data-toggle="\${r.id}">\${r.done?'〔已〕':'〔石〕'} \${esc(r.text)}</button>\`).join('')}</div>
  <div class="cap"><input placeholder="随手记下…"><button type="button">入匣</button></div>
  <section class="mit"><div class="k">当下最重要</div><div class="t">\${esc(mit.text)}</div><div class="m">\${esc(mit.meta)} · 约 \${mit.est} 分</div>
  <div class="acts"><button class="btn p" type="button">专注一刻</button><button class="btn" type="button">换一件</button><button class="btn" type="button" data-toggle="mit">\${mit.done?'撤回':'勾完'}</button></div></section>
  <div class="st">执行</div>
  \${tasks.filter(t=>t.kind!=='mit').map(t=>row(t)).join('')}
  <div class="st">日课</div>
  \${habits.map(h=>row(h)).join('')}
  <div class="fold"><button type="button" data-fold="done">已完成 · \${doneLog.length}<span>▾</span></button>
  <div class="body" data-pane="done">\${doneLog.map(d=>\`<div class="row"><div class="cb" style="visibility:hidden"></div><div class="tt">\${esc(d.text)}<div class="ss">\${d.hm}</div></div><div class="meta">+\${d.score}</div></div>\`).join('')}</div></div>
  <div class="fold"><button type="button" data-fold="attn">需关注 · 2<span>▾</span></button>
  <div class="body" data-pane="attn"><div class="row"><div class="cb" style="visibility:hidden"></div><div class="tt">停滞：客户共创访谈大纲<div class="ss">七日未触</div></div><div class="meta hot">激活</div></div></div></div>
  \`;
  document.getElementById('pulse').innerHTML=\`<span><b>进度</b> \${doneN}/7</span><span><b>下一项</b> 十四时 · Demo</span><span><b>连续</b> 十二日</span><span><b>表现</b> 七十二 · B</span>\`;
  app.querySelectorAll('[data-toggle]').forEach(el=>el.onclick=()=>{const id=el.getAttribute('data-toggle');const it=tasks.concat(habits).concat(rocks).find(x=>x.id===id);if(it){it.done=!it.done;render();}});
  app.querySelectorAll('[data-fold]').forEach(el=>el.onclick=()=>{const p=app.querySelector('[data-pane="'+el.getAttribute('data-fold')+'"]');p.classList.toggle('open');});
}
function row(t){
  return \`<div class="row\${t.done?' done':''}" data-toggle="\${t.id}"><div class="cb">✓</div><div class="tt">\${esc(t.text)}<div class="ss">\${esc(t.meta||'')}</div></div><div class="meta\${t.kind==='od'?' hot':''}">\${t.time||''}</div></div>\`;
}
render();
`
});

fs.writeFileSync(path.join(dir, 'A-qingshuang.html'), A);
fs.writeFileSync(path.join(dir, 'B-keji.html'), B);
fs.writeFileSync(path.join(dir, 'C-dongya.html'), C);
console.log('wrote A B C');
