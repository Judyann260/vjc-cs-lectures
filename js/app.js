(function () {
  "use strict";
  const C = window.SITE_CONFIG, F = C.faculty, $ = (s, r = document) => r.querySelector(s);
  const app = $("#app"), page = document.body.dataset.page;
  const CATS = [["syllabus","Syllabus"],["lecture-notes","Lecture notes"],["presentations","Presentations"],["assignments","Assignments"],["lab-manuals","Lab manuals"],["sample-programs","Sample programs"],["internal-exams","Internal examination papers"],["university-papers","Previous university papers"],["references","Reference materials"],["additional","Additional resources"]];
  const CATNAME = Object.fromEntries(CATS);
  const PREVIEW = { pdf: "pdf", jpg: "img", jpeg: "img", png: "img", webp: "img", txt: "text", md: "md", py: "text", c: "text", cpp: "text", java: "text", js: "text", sql: "text", csv: "text" };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const yr = y => String(y).replace("-", "\u2013");
  const sem = s => "Semester " + String(s).replace(/^S/i, "");
  const safeRel = p => typeof p === "string" && !/^([a-z]+:|\/|\\)/i.test(p) && !p.split(/[\\/]/).includes("..");
  const safeId = id => /^[a-z0-9-]+$/i.test(id || "");
  async function getJSON(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + " (" + r.status + ")"); return r.json(); }
  const fail = e => { app.innerHTML = `<div class="wrap"><p class="state err" role="alert">Could not load content: ${esc(e.message)}. Serve the site over HTTP (for example VS Code Live Server) and check the JSON files.</p></div>`; };

  // theme, header, footer
  const saved = localStorage.getItem("theme");
  document.documentElement.dataset.theme = saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.style.setProperty("--primary-custom", C.theme.primary);
  document.title = (page === "index" ? "" : document.title + " | ") + C.siteTitle;
  const links = [["index.html","Home","index"],["subjects.html","Subjects","subjects"],["archive.html","Academic Archive","archive"],["profile.html","Faculty Profile","profile"],["mailto:" + F.email,"Contact",""]];
  $("#site-header").innerHTML = `<div class="wrap bar"><a class="brand" href="index.html"><img src="${esc(C.college.logo)}" alt="${esc(C.college.shortName)} logo">${esc(C.siteTitle)}</a>
    <button id="menu" class="icon-btn" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav id="nav" aria-label="Main">${links.map(l => `<a href="${esc(l[0])}"${l[2] === page || (page === "subject" && l[2] === "subjects") ? ' aria-current="page"' : ""}>${l[1]}</a>`).join("")}<button id="theme" class="icon-btn">Dark mode</button></nav></div>`;
  $("#site-footer").innerHTML = `<div class="wrap"><strong>${esc(F.name)}</strong>, ${esc(F.designation)}, ${esc(F.department)}<br>${esc(C.college.name)} (${esc(C.college.shortName)}) · <a href="${esc(C.college.website)}" rel="noopener" target="_blank">College website</a> · <a href="mailto:${esc(F.email)}">${esc(F.email)}</a></div>`;
  const tbtn = $("#theme"), setLabel = () => tbtn.textContent = document.documentElement.dataset.theme === "dark" ? "Light mode" : "Dark mode";
  setLabel();
  tbtn.onclick = () => { const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = t; localStorage.setItem("theme", t); setLabel(); };
  $("#menu").onclick = e => { const o = $("#nav").classList.toggle("open"); e.target.setAttribute("aria-expanded", o); };

  // shared data helpers
  const loadIndex = () => getJSON("materials/academic-index.json").then(d => d.subjects.filter(s => safeId(s.id) && safeRel(s.path)));
  const counts = {};
  async function resCount(s) { if (counts[s.id] == null) { try { counts[s.id] = (await getJSON(s.path + "materials.json")).resources.length; } catch { counts[s.id] = 0; } } return counts[s.id]; }
  const uniq = (a, k) => [...new Set(a.map(x => x[k]))].sort();
  const opts = (vals, all, f = x => x) => `<option value="">${all}</option>` + vals.map(v => `<option value="${esc(v)}">${esc(f(v))}</option>`).join("");

  async function subjectCards(list, el) {
    if (!list.length) { el.innerHTML = '<p class="state">No subjects match these filters yet.</p>'; return; }
    const n = await Promise.all(list.map(resCount));
    el.innerHTML = list.map((s, i) => `<article class="card"><h3>${esc(s.name)}</h3><p class="meta">${s.code ? "Code: " + esc(s.code) + "<br>" : ""}${esc(yr(s.academicYear))} · ${esc(s.branch)} · ${esc(sem(s.semester))}</p>
      <p class="meta" id="m${i}">Loading…</p><a class="btn" href="subject.html?id=${encodeURIComponent(s.id)}">View subject</a></article>`).join("");
    list.forEach((s, i) => { $("#m" + i).textContent = "" ; });
    list.forEach((s, i) => { getJSON(s.path + "subject.json").then(j => { $("#m" + i).textContent = `${(j.modules || []).length} modules · ${n[i]} resources`; }).catch(() => { $("#m" + i).textContent = `${n[i]} resources`; }); });
  }
  function filterUI(list, mount, out, scope) {
    mount.innerHTML = `<div class="filters"><input type="search" id="q" placeholder="Search by subject name or code" aria-label="Search subjects"><select id="fy" aria-label="Academic year"></select><select id="fb" aria-label="Branch"></select><select id="fs" aria-label="Semester"></select></div>`;
    const base = scope(list);
    $("#fy").innerHTML = opts(uniq(base, "academicYear"), "All years", yr); $("#fb").innerHTML = opts(uniq(base, "branch"), "All branches"); $("#fs").innerHTML = opts(uniq(base, "semester"), "All semesters", sem);
    const run = () => { const q = $("#q").value.trim().toLowerCase();
      subjectCards(base.filter(s => (!$("#fy").value || s.academicYear === $("#fy").value) && (!$("#fb").value || s.branch === $("#fb").value) && (!$("#fs").value || s.semester === $("#fs").value) && (!q || (s.name + " " + s.code).toLowerCase().includes(q))), out); };
    mount.addEventListener("input", run); run();
  }

  const pages = {
    async index() {
      const list = await loadIndex(), cur = list.find(s => s.id === C.currentSubjectId);
      app.innerHTML = `<div class="wrap"><section class="hero"><div><p class="meta">${esc(C.college.name)} (${esc(C.college.shortName)})</p><h1>${esc(C.welcomeMessage)}</h1>
        <p><strong>${esc(F.name)}</strong>, ${esc(F.designation)}<br>Department of ${esc(F.department)}</p>${F.introduction ? `<p>${esc(F.introduction)}</p>` : ""}
        <p>Academic year ${esc(yr(C.currentAcademicYear))}${cur ? ` · Now teaching <strong>${esc(cur.name)}</strong>` : ""}</p>
        <div class="row">${cur ? `<a class="btn" href="subject.html?id=${encodeURIComponent(cur.id)}">Open ${esc(cur.name)} notes</a>` : ""}<a class="btn alt" href="subjects.html">All subjects</a><a class="btn alt" href="archive.html">Academic archive</a><a class="btn alt" href="profile.html">Faculty profile</a></div></div>
        <img class="photo" src="${esc(F.photo)}" alt="Photograph of ${esc(F.name)}"></section>
        <p class="meta" style="margin-top:20px">Visit the <a href="${esc(C.college.website)}" target="_blank" rel="noopener">official ${esc(C.college.shortName)} website</a>.</p></div>`;
    },
    async subjects() {
      const list = await loadIndex();
      app.innerHTML = `<div class="wrap"><h1>Subjects</h1><div id="fm"></div><div id="out" class="grid"></div></div>`;
      filterUI(list, $("#fm"), $("#out"), l => l.filter(s => s.academicYear === C.currentAcademicYear).length ? l.filter(s => s.academicYear === C.currentAcademicYear) : l);
    },
    async archive() {
      const list = await loadIndex(), cy = C.currentAcademicYear;
      app.innerHTML = `<div class="wrap"><h1>Academic archive</h1><p class="meta">Subjects from academic years before ${esc(yr(cy))}.</p><div id="fm"></div><div id="out" class="grid"></div></div>`;
      const old = list.filter(s => s.academicYear < cy);
      if (!old.length) { $("#out").innerHTML = '<p class="state">Nothing is archived yet. Earlier years appear here once their subjects are added to academic-index.json.</p>'; return; }
      filterUI(list, $("#fm"), $("#out"), l => l.filter(s => s.academicYear < cy));
    },
    profile() {
      const row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : "", sec = (t, h) => h ? `<section class="card" style="margin-top:16px"><h2>${t}</h2>${h}</section>` : "";
      const ul = a => a && a.length ? "<ul>" + a.map(x => `<li>${esc(typeof x === "string" ? x : x.title || x.name)}</li>`).join("") + "</ul>" : "";
      const lk = (F.profileLinks || []).filter(l => /^https?:/.test(l.url));
      app.innerHTML = `<div class="wrap profile"><img class="photo" src="${esc(F.photo)}" alt="Photograph of ${esc(F.name)}"><div><h1>${esc(F.name)}</h1><p>${esc(F.designation)}, Department of ${esc(F.department)}</p>
        <dl>${row("Qualification", esc(F.qualification))}${row("Experience", F.experienceYears ? esc(F.experienceYears) + " years of teaching" : "")}${row("Email", `<a href="mailto:${esc(F.email)}">${esc(F.email)}</a>`)}${row("Institution", esc(C.college.name))}</dl>
        ${sec("Biography", F.biography ? `<p>${esc(F.biography)}</p>` : "")}${sec("Areas of expertise", ul(F.expertise))}${sec("Research interests", ul(F.researchInterests))}${sec("Publications", ul(F.publications))}${sec("Achievements", ul(F.achievements))}
        ${sec("Profiles", lk.length ? "<ul>" + lk.map(l => `<li><a href="${esc(l.url)}" rel="noopener" target="_blank">${esc(l.label)}</a></li>`).join("") + "</ul>" : "")}</div></div>`;
    },
    async subject() {
      const id = new URLSearchParams(location.search).get("id");
      if (!safeId(id)) throw new Error("Missing or invalid subject id in the address");
      const entry = (await loadIndex()).find(s => s.id === id);
      if (!entry) throw new Error("Subject not found in academic-index.json");
      const [sub, mat] = await Promise.all([getJSON(entry.path + "subject.json"), getJSON(entry.path + "materials.json")]);
      const res = mat.resources.filter(r => safeRel(r.path));
      document.title = sub.name + " | " + C.siteTitle;
      app.innerHTML = `<div class="wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="subjects.html">${esc(yr(sub.academicYear))}</a> › ${esc(sub.branch)} › ${esc(sem(sub.semester))} › ${esc(sub.name)}</nav>
        <h1>${esc(sub.name)}</h1><p class="meta">${sub.code ? "Code: " + esc(sub.code) + " · " : ""}${esc(yr(sub.academicYear))} · ${esc(sub.branchName || sub.branch)} · ${esc(sem(sub.semester))}${sub.scheme ? " · Scheme: " + esc(sub.scheme) : ""}</p>
        ${sub.description ? `<p>${esc(sub.description)}</p>` : ""}<p class="tag">Sample files marked DEMONSTRATION MATERIAL are not official syllabus content.</p>
        <div class="filters"><input type="search" id="rq" placeholder="Search learning materials" aria-label="Search learning materials"></div><div id="list"></div></div>`;
      const item = r => { const ext = String(r.fileType || r.path.split(".").pop()).toLowerCase(), url = entry.path + r.path;
        return `<div class="res"><div class="ext" aria-hidden="true">${esc(ext.toUpperCase())}</div><div class="grow"><strong>${esc(r.title)}</strong> <span class="tag">${esc(CATNAME[r.category] || r.category)}</span>
        ${r.description ? `<p class="meta">${esc(r.description)}</p>` : ""}<div class="row">${PREVIEW[ext] ? `<button class="btn alt" data-pv="${esc(url)}" data-ext="${esc(ext)}" data-t="${esc(r.title)}">Preview</button>` : ""}<a class="btn" href="${esc(url)}" download>Download .${esc(ext)}</a></div></div></div>`; };
      const draw = () => { const q = $("#rq").value.trim().toLowerCase(), m = res.filter(r => !q || (r.title + " " + (r.description || "") + " " + r.category).toLowerCase().includes(q));
        if (!m.length) { $("#list").innerHTML = '<p class="state">No learning materials found.</p>'; return; }
        const empty = '<p class="meta">No materials added yet.</p>', mods = sub.modules.map(md => { const x = m.filter(r => r.moduleId === md.id);
          return `<details class="mod" ${q && x.length ? "open" : ""}><summary>${esc(md.name)} <span class="tag">${x.length}</span></summary><div class="body">${x.length ? x.map(item).join("") : empty}</div></details>`; }).join("");
        const rest = CATS.map(([k, n]) => [n, m.filter(r => r.category === k && !sub.modules.some(md => md.id === r.moduleId))]).filter(c => c[1].length || !q && c[0] === "Syllabus")
          .map(([n, x]) => `<details class="mod" ${q ? "open" : ""}><summary>${esc(n)} <span class="tag">${x.length}</span></summary><div class="body">${x.length ? x.map(item).join("") : empty}</div></details>`).join("");
        $("#list").innerHTML = `<h2>Modules</h2>${mods}<h2>Other materials</h2>${rest}`; };
      $("#rq").addEventListener("input", draw); draw();
      document.body.insertAdjacentHTML("beforeend", `<dialog id="dlg" aria-labelledby="dt"><header><strong id="dt"></strong><button class="icon-btn" id="dx">Close</button></header><div class="pv" id="pv"></div></dialog>`);
      $("#dx").onclick = () => $("#dlg").close();
      $("#list").addEventListener("click", async e => { const b = e.target.closest("[data-pv]"); if (!b) return;
        const k = PREVIEW[b.dataset.ext], url = b.dataset.pv, pv = $("#pv"); $("#dt").textContent = b.dataset.t; pv.innerHTML = '<p class="state">Loading preview…</p>'; $("#dlg").showModal();
        try { if (k === "pdf") pv.innerHTML = `<iframe src="${esc(url)}" title="${esc(b.dataset.t)}"></iframe>`;
          else if (k === "img") pv.innerHTML = `<img src="${esc(url)}" alt="${esc(b.dataset.t)}">`;
          else { const r = await fetch(url); if (!r.ok) throw 0; const t = await r.text(); pv.innerHTML = k === "md" ? md(t) : `<pre>${esc(t)}</pre>`; }
        } catch { pv.innerHTML = '<p class="state err">This file could not be loaded. Check that it exists at the path in materials.json.</p>'; } });
    }
  };
  // tiny safe Markdown: everything is escaped first
  function md(t) { const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`(.+?)`/g, "<code>$1</code>");
    let h = "", ul = false; const close = () => { if (ul) { h += "</ul>"; ul = false; } };
    t.split("\n").forEach(l => { let m;
      if ((m = l.match(/^(#{1,3})\s+(.*)/))) { close(); h += `<h${m[1].length + 1}>${inl(m[2])}</h${m[1].length + 1}>`; }
      else if ((m = l.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/))) { if (!ul) { h += "<ul>"; ul = true; } h += `<li>${inl(m[1])}</li>`; }
      else if ((m = l.match(/^>\s?(.*)/))) { close(); h += `<blockquote>${inl(m[1])}</blockquote>`; }
      else if (l.trim()) { close(); h += `<p>${inl(l)}</p>`; } else close(); });
    close(); return h; }
  Promise.resolve().then(() => pages[page]()).catch(fail);
})();
