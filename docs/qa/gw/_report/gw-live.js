(() => {
  const root = document.querySelector(".q-live");
  if (!root) return;
  const byId = id => document.getElementById("q-" + id);
  const rows = [...root.querySelectorAll(".q-row")];

  function reveal(el) {
    for (let node=el; node && node!==root; node=node.parentElement) {
      if (node.tagName==="DETAILS") node.open=true;
    }
  }
  const filter = () => {
    const term = byId("search").value.trim().toLowerCase();
    const flag = byId("filter").value;
    for (const row of rows) {
      row.hidden = !(row.textContent+" "+(row.closest(".q-part").querySelector(".q-heading, h2:not([data-tone])")?.textContent||"")).toLowerCase().includes(term) ||
        Boolean(flag && !row.dataset.flags.split(" ").includes(flag));
    }
    byId("count").textContent = rows.filter(r => !r.hidden).length + " 条";
  };
  byId("search").oninput = byId("filter").onchange = filter;
  byId("expand").onclick = () => rows.forEach(r => { if (!r.hidden) reveal(r); });
  byId("close").onclick = () => rows.forEach(r => { r.open = false; });
  byId("theme").onclick = () => root.classList.toggle("dark");
  root.querySelectorAll(".q-copy").forEach(button => {
    button.onclick = async () => {
      const code = button.nextElementSibling;
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = "已复制";
      } catch {
        window.getSelection().selectAllChildren(code);
        button.textContent = "已选中，请手动复制";
      }
    };
  });
  byId("owner").value = root.dataset.stage;
  const fields = [...root.querySelectorAll(".q-annotation textarea")];
  for (const row of rows) {
    const summary = row.querySelector("summary");
    const item = row.parentElement.id.startsWith("q-gap-")
      ? row.parentElement.id.slice(6)
      : summary.querySelector(".q-tag")?.textContent || summary.textContent.trim();
    const box = document.createElement("div");
    box.className = "q-inline";
    const field = document.createElement("textarea");
    field.dataset.item = item;
    field.placeholder = "补充 " + item + " 的具体要求";
    field.setAttribute("aria-label", field.placeholder);
    field.hidden = true;
    const add = document.createElement("button");
    add.type = "button";
    add.textContent = "＋ 补充此条";
    add.setAttribute("aria-expanded", "false");
    const save = document.createElement("button");
    save.className = "q-save";
    save.type = "button";
    save.textContent = "导出本页补充";
    save.hidden = true;
    add.onclick = () => {
      field.hidden = !field.hidden;
      save.hidden = field.hidden;
      add.textContent = field.hidden ? (field.value ? "编辑补充" : "＋ 补充此条") : "收起补充";
      add.setAttribute("aria-expanded", String(!field.hidden));
      if (!field.hidden) field.focus();
    };
    box.append(add, field, save, document.createElement("output"));
    row.append(box);
    fields.push(field);
  }
  const allFields = [...fields, byId("note")];
  const drawer = byId("drawer");
  const keyFor = f => f.dataset.legacyKey || f.id || f.closest(".q-part").id + "/" + f.dataset.item;
  const key = "gw:notes:" + location.pathname;
  let sent = "", storage = true;
  const values = () => Object.fromEntries(allFields.filter(f => f.value.trim()).map(f => [keyFor(f), f.value]));
  const saved = () => JSON.stringify({owner:byId("owner").value, values:values()});
  function updateDrafts() {
    const data = saved();
    const count = Object.keys(values()).length;
    try {
      if (count) localStorage.setItem(key, JSON.stringify({data, exported:sent===data}));
      else localStorage.removeItem(key);
      storage = true;
    } catch { storage = false; }
    byId("drafts").textContent = "草稿 " + count + (count && !storage ? " · 未保存" : count && sent!==data ? " · 未导出" : "");
    (byId("draft-storage") || byId("storage")).textContent = (storage ? "已在当前浏览器本地保存。" : "本地存储不可用，离开前请导出。") +
      "导出不会清空草稿。将 JSON 放入对应需求的 .gw/ 目录后续跑。";
  }
  function showDrafts() {
    const list = byId("list");
    list.replaceChildren();
    allFields.filter(f => f.value.trim() && !drawer.contains(f)).forEach(f => {
      const box = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = f.closest(".q-part").querySelector(".q-heading, h2:not([data-tone])").textContent + " " + (f.dataset.item || "");
      const editor = document.createElement("textarea");
      editor.value = f.value;
      editor.oninput = () => { f.value = editor.value; updateDrafts(); };
      const jump = document.createElement("button");
      jump.textContent = "定位";
      jump.onclick = () => {
        drawer.close();
        byId("search").value = byId("filter").value = "";
        filter();
        reveal(f);
        if (f.hidden) f.parentElement.querySelector("button").click();
        f.focus(); f.scrollIntoView({block:"center"});
      };
      const remove = document.createElement("button");
      remove.textContent = "移除草稿";
      remove.onclick = () => {
        if (editor.disabled) {
          editor.disabled=false; f.value=editor.value; remove.textContent="移除草稿";
        } else {
          editor.disabled=true; f.value=""; remove.textContent="撤销移除";
        }
        updateDrafts();
      };
      if (f.closest(".q-part").hidden) jump.hidden=true;
      box.append(title,editor,jump,remove);
      list.append(box);
    });
    if (!list.childElementCount) list.textContent = "本页暂无补充。";
    drawer.showModal();
  }
  if (drawer) {
    try {
      const record = JSON.parse(localStorage.getItem(key) || "null");
      if (record) {
        const draft = JSON.parse(record.data);
        byId("owner").value = draft.owner;
        // Preserve drafts keyed by sections removed in earlier report layouts.
        const active = new Set(allFields.map(keyFor));
        for (const [id,text] of Object.entries(draft.values)) {
          if (active.has(id) || !text) continue;
          const [base,...rest] = id.split("/");
          const section = document.createElement("div");
          section.className = "q-part";
          section.dataset.legacy = base.replace(/^q-note-/, "q-");
          const label = document.createElement("h2");
          label.textContent = "旧版补充 · " + section.dataset.legacy;
          const field = document.createElement("textarea");
          if (rest.length) field.dataset.item = rest.join("/");
          field.dataset.legacyKey = id;
          section.append(label,field);
          section.hidden = true;
          root.append(section);
          fields.push(field);
          allFields.push(field);
        }
        for (const f of allFields) f.value = draft.values[keyFor(f)] || "";
        if (record.exported) sent = record.data;
      }
    } catch { storage = false; }
    allFields.forEach(f => f.addEventListener("input",updateDrafts));
    byId("owner").addEventListener("change",updateDrafts);
    byId("drafts").onclick = showDrafts;
    byId("close-drafts").onclick = () => drawer.close();
    window.addEventListener("beforeunload", e => {
      if (!storage && Object.keys(values()).length && saved()!==sent) {
        e.preventDefault(); e.returnValue = true;
      }
    });
    updateDrafts();
  }
  root.querySelectorAll("button[data-parent]").forEach(button => {
    button.onclick = () => {
      const field = byId("note");
      if (!field.value) byId("owner").value=button.dataset.skill;
      field.value += (field.value ? "\n" : "")+"修订 N-"+button.dataset.parent+" · "+button.dataset.text;
      field.focus();
      field.scrollIntoView({block:"center"});
      updateDrafts();
    };
  });
  root.querySelectorAll("button[data-risk]").forEach(button => {
    button.onclick = () => {
      const field = byId("note-risk");
      field.value += (field.value ? "\n" : "")+button.dataset.risk+" · ";
      field.focus();
      field.scrollIntoView({block:"center"});
      updateDrafts();
    };
  });
  function exportNotes(event) {
    const out = event.currentTarget.nextElementSibling;
    const items = [];
    for (const field of fields) {
      if (!field.value.trim()) continue;
      const section = field.closest(".q-part");
      const sectionID = section.dataset.legacy || section.id;
      const owner = sectionID.slice(2);
      const item = field.dataset.item;
      const owners = {manual:"test",handoff:"pipeline",unverified:"run",recheck:"review",model:"plan",storage:"plan",architecture:"plan",scope:"plan",protocol:"plan",diffs:"plan",requirements:"plan",modules:"plan",
        journeys:"test",risk:"test",coverage:"test",findings:"review",gate:"run",environment:"run",budgets:"run",results:"run",integration:"run",compare:"run",
        implementation:"code",changes:"pipeline",timeline:"pipeline",focus:root.dataset.stage};
      const skill = owner.startsWith("module-") ? "plan" :
        owner === "pipeline" && item ? item : owners[owner] || owner;
      items.push({report: root.dataset.stage, section: sectionID,
        label: section.querySelector(".q-heading, h2:not([data-tone])").textContent, skill, item, text: field.value.trim()});
    }
    const text = byId("note").value.trim();
    if (text) items.push({skill: byId("owner").value, report: root.dataset.stage, section:"q-notes", text});
    if (!items.length) {
      out.textContent = "请先输入补充";
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(items,null,2)], {type:"application/json"}));
    a.download = "notes-" + Date.now() + ".json";
    a.click();
    if (drawer) { sent=saved(); updateDrafts(); }
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    out.textContent = "已导出 " + items.length + " 条，请将 JSON 放入本需求的 .gw/ 目录供下次执行读取。";
  }
  root.querySelectorAll(".q-save,#q-export").forEach(button => {button.onclick = exportNotes;});
  const matrix = root.querySelector(".q-matrix");
  if (matrix) {
    const cells = [...matrix.children];
    for (let i = 0; i < cells.length; i += 4) {
      const row = document.createElement("div");
      row.className = "q-matrix-row";
      row.append(...cells.slice(i, i + 4));
      matrix.append(row);
    }
  }
  const links = [...root.querySelectorAll(".q-jump a")];
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        links.forEach(link => link.classList.toggle("q-active", link.hash === (entry.target.id.startsWith("q-module-") ? "#q-modules" : "#" + entry.target.id)));
      }
    }
  }, {rootMargin: "-10% 0px -60% 0px"});
  root.querySelectorAll(".q-part").forEach(section => observer.observe(section));
  const locate = () => {
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    if (target.closest("#q-history")) byId("history").open = true;
    reveal(target);
    const row = target.querySelector(".q-row");
    if (row) {
      if (row.hidden) {
        byId("search").value = byId("filter").value = "";
        filter();
      }
      row.open = true;
    }
    target.scrollIntoView();
  };
  window.addEventListener("hashchange", locate);
  root.addEventListener("click",e=>{
    const link=e.target.closest("a");
    if (link && link.hash && link.href===location.href) locate();
  });
  filter();
  locate();
})();
