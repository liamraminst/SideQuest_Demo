/* Side Quest MVP (demo)
 * Static, no backend. The "assistant" is a local mock and all data lives in
 * the viewer's browser (localStorage). Listings and students are fictional.
 */
(() => {
  "use strict";

  // ---------- reference data (fictional / placeholder) ----------
  // Hourly rates are placeholders for the demo, not wage recommendations.
  const CATEGORIES = [
    { id: "event", name: "Event setup", ico: "🎪", rate: 16, verb: "Event setup help", skills: ["Event setup", "Lifting", "On time"] },
    { id: "design", name: "Design & social", ico: "🎨", rate: 22, verb: "Graphic design help", skills: ["Canva or Figma", "Social media", "Brand sense"] },
    { id: "photo", name: "Photography", ico: "📸", rate: 25, verb: "Event photographer", skills: ["Own camera", "Photo editing", "People skills"] },
    { id: "tutor", name: "Tutoring", ico: "📚", rate: 20, verb: "Tutoring session", skills: ["Subject knowledge", "Patience", "Clear explainer"] },
    { id: "moving", name: "Moving & lifting", ico: "📦", rate: 18, verb: "Moving help", skills: ["Lifting", "Careful handling", "On time"] },
    { id: "inventory", name: "Inventory & ops", ico: "🗂️", rate: 16, verb: "Inventory count help", skills: ["Detail oriented", "Spreadsheets", "Organized"] },
    { id: "tech", name: "Tech help", ico: "💻", rate: 22, verb: "Tech setup help", skills: ["Troubleshooting", "AV or Wi-Fi", "Patient with users"] },
  ];
  const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

  const STUDENTS = [
    { id: "s1", name: "Maya J.", major: "Industrial Design", cats: ["design", "photo"], kw: ["canva", "figma", "instagram", "flyer", "poster", "camera"], days: [4, 5, 6], gigs: 6, rating: 4.9 },
    { id: "s2", name: "Dev P.", major: "Mechanical Eng.", cats: ["event", "moving"], kw: ["setup", "tables", "chairs", "truck", "lift", "move"], days: [5, 6, 0], gigs: 9, rating: 4.8 },
    { id: "s3", name: "Sofia R.", major: "Business Admin.", cats: ["inventory", "event"], kw: ["inventory", "count", "excel", "sheets", "check-in", "registration"], days: [1, 2, 3], gigs: 4, rating: 4.7 },
    { id: "s4", name: "Jalen W.", major: "Computer Science", cats: ["tech", "tutor"], kw: ["wifi", "projector", "laptop", "python", "calculus", "setup"], days: [1, 3, 5], gigs: 7, rating: 4.9 },
    { id: "s5", name: "Priya S.", major: "Biomedical Eng.", cats: ["tutor"], kw: ["chemistry", "biology", "calculus", "physics", "study"], days: [0, 2, 4], gigs: 11, rating: 5.0 },
    { id: "s6", name: "Marcus L.", major: "Literature, Media & Comm.", cats: ["photo", "design"], kw: ["camera", "photos", "headshots", "edit", "lightroom", "video"], days: [5, 6], gigs: 5, rating: 4.8 },
    { id: "s7", name: "Hannah K.", major: "Supply Chain Eng.", cats: ["inventory", "moving"], kw: ["inventory", "warehouse", "boxes", "organize", "stock"], days: [2, 4, 6], gigs: 3, rating: 4.6 },
    { id: "s8", name: "Andre T.", major: "Civil Eng.", cats: ["moving", "event"], kw: ["move", "furniture", "lift", "setup", "tent", "booth"], days: [0, 5, 6], gigs: 8, rating: 4.7 },
    { id: "s9", name: "Lena O.", major: "Computational Media", cats: ["design", "tech"], kw: ["figma", "website", "logo", "social", "canva"], days: [1, 2, 3, 4], gigs: 2, rating: 4.9 },
    { id: "s10", name: "Chris N.", major: "Economics", cats: ["tutor", "inventory"], kw: ["economics", "statistics", "excel", "count", "study"], days: [0, 1, 3], gigs: 6, rating: 4.8 },
  ];
  const STU = Object.fromEntries(STUDENTS.map((s) => [s.id, s]));
  const FOUNDERS = ["Liam", "Arushi", "Cooper"];

  // ---------- helpers ----------
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const round5 = (n) => Math.max(5, Math.round(n / 5) * 5);
  const uid = () => Math.random().toString(36).slice(2, 9);
  const hue = (s) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0) * 37 % 360;
  const initials = (n) => n.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  const isoDay = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); };
  const fmtDate = (iso) => new Date(iso + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const fmtTime = (ts) => new Date(ts).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const payText = (p) => (p.lo === p.hi ? `$${p.lo}` : `$${p.lo}–$${p.hi}`);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 2600);
  }

  // ---------- mock assistant ----------
  function suggestPay(catId, hours) {
    const base = CAT[catId].rate * hours;
    return { lo: round5(base * 0.9), hi: round5(base * 1.15) };
  }

  function rankStudents(post) {
    const text = `${post.desc || ""} ${post.where || ""}`.toLowerCase();
    const day = new Date(post.date + "T12:00:00").getDay();
    return STUDENTS.map((s) => {
      const reasons = [];
      let score = 0;
      if (s.cats[0] === post.category) { score += 50; reasons.push(`${CAT[post.category].name} is their main skill`); }
      else if (s.cats.includes(post.category)) { score += 38; reasons.push(`Has done ${CAT[post.category].name.toLowerCase()} gigs`); }
      const hits = s.kw.filter((k) => text.includes(k));
      score += Math.min(hits.length, 3) * 8;
      if (hits.length) reasons.push(`Mentions: ${hits.slice(0, 3).join(", ")}`);
      if (s.days.includes(day)) { score += 12; reasons.push(`Usually free on ${fmtDate(post.date).split(",")[0]}s`); }
      score += Math.min(s.gigs, 10) * 1.2 + (s.rating - 4.5) * 10;
      return { id: s.id, fit: Math.min(98, Math.round(score)), reasons };
    }).sort((a, b) => b.fit - a.fit).slice(0, 4);
  }

  function draftPosting(f) {
    const c = CAT[f.category];
    const firstSentence = f.desc.trim().replace(/\s+/g, " ").split(/(?<=[.!?])\s/)[0].replace(/[.!?]$/, "");
    const who = f.people > 1 ? `${f.people} students` : "1 student";
    const title = `${c.verb} for ${f.poster}`;
    const body =
`${f.poster} (${f.ptype.toLowerCase()}) is looking for ${who} for about ${f.hours} hour${f.hours == 1 ? "" : "s"}.

What you'll do
• ${firstSentence}.
• Check in with the organizer on arrival and confirm the plan.

Good fit if you
• ${c.skills.join("\n• ")}

Pay is per student and confirmed before the gig.`;
    const pay = f.budget > 0 ? { lo: f.budget, hi: f.budget } : suggestPay(f.category, f.hours);
    return { title, body, skills: c.skills, pay };
  }

  // ---------- storage ----------
  const KEY = "sidequest_mvp_v1";
  function seed() {
    const raw = [
      ["event", "GT Hiking Club", "Student org", "Set up tables, chairs and a gear swap booth for the fall meetup, then break down.", 1, 3, 2, "Student Center Ballroom"],
      ["design", "Rosebud Coffee", "Local business", "Design 3 Instagram posts and a counter flyer for our holiday menu.", 3, 4, 1, "Remote + Home Park"],
      ["photo", "Society of Women Engineers", "Student org", "Photograph our networking night, about 80 guests, edited photos within a week.", 5, 3, 1, "Klaus Atrium"],
      ["tutor", "Midtown Learning Pod", "Local business", "Calculus I review session for a small group before finals.", 2, 2, 1, "Tech Square"],
      ["moving", "Bearings Bike Shop", "Local business", "Move display racks and boxed inventory to our new back room.", 4, 4, 2, "Marietta St"],
      ["inventory", "Theta Xi", "Student org", "Count and log house supplies into a shared spreadsheet before winter break.", 6, 3, 1, "Fraternity Row"],
      ["tech", "GT Model UN", "Student org", "Set up projector, mics and Wi-Fi check for conference weekend.", 8, 2, 1, "Clough Commons"],
      ["event", "Westside Night Market", "Local business", "Help vendors set up booths and tents, then direct foot traffic.", 9, 5, 3, "Westside Provisions"],
      ["design", "Robotics Club", "Student org", "Logo refresh and a one-page sponsor flyer in Figma.", 10, 5, 1, "Remote"],
      ["photo", "Atwood's Pizza", "Local business", "Shoot menu item photos for our new website.", 7, 2, 1, "Home Park"],
      ["inventory", "Campus Thrift Collective", "Student org", "Sort and tag donated clothes for the pop-up sale.", 3, 4, 2, "Student Center"],
      ["tutor", "Atlanta Prep Academy", "Local business", "Chemistry homework help for two high schoolers.", 5, 2, 1, "Midtown Library"],
    ];
    const now = Date.now();
    return raw.map(([category, poster, ptype, desc, off, hours, people, where], i) => {
      const f = { category, poster, ptype, desc, date: isoDay(off), hours, people, where, budget: 0 };
      const d = draftPosting(f);
      const matches = rankStudents(f);
      const by = FOUNDERS[i % 3];
      const t0 = now - (i + 2) * 3600e3 * 5;
      return {
        id: uid(), ...f, title: d.title, body: d.body, skills: d.skills, pay: d.pay,
        matches, matchIdx: 0, status: "approved", seed: true, createdAt: t0,
        trail: [
          { t: t0, who: "Poster", what: "Submitted task" },
          { t: t0 + 1000, who: "Assistant", what: `Drafted posting and proposed ${STU[matches[0].id].name}` },
          { t: t0 + 3600e3, who: by, what: "Approved match and published" },
        ],
      };
    });
  }
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch { state = null; }
  if (!state || !Array.isArray(state.posts)) state = { posts: seed() };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep in memory */ } };
  save();

  // ---------- routing ----------
  const ROUTES = ["home", "gigs", "post", "review"];
  function route() {
    const r = (location.hash.slice(1) || "home").split("?")[0];
    const view = ROUTES.includes(r) ? r : "home";
    $$(".view").forEach((v) => (v.hidden = v.dataset.view !== view));
    $$(".nav a").forEach((a) => a.classList.toggle("active", a.dataset.route === view));
    $(".nav").classList.remove("open");
    $("#menu-btn").setAttribute("aria-expanded", "false");
    closeDrawer();
    if (view === "gigs") renderGigs();
    if (view === "review") renderReview();
    if (view === "home") renderHome();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  $("#menu-btn").addEventListener("click", (e) => {
    const nav = $(".nav");
    nav.classList.toggle("open");
    e.currentTarget.setAttribute("aria-expanded", nav.classList.contains("open"));
  });

  // ---------- home ----------
  function renderHome() {
    const live = state.posts.filter((p) => p.status === "approved");
    $("#stat-open").textContent = live.length;
    $("#stat-students").textContent = STUDENTS.length;
    $("#home-cats").innerHTML = CATEGORIES.map((c) => {
      const n = live.filter((p) => p.category === c.id).length;
      return `<button class="cat-card" data-cat="${c.id}"><span class="cat-ico">${c.ico}</span><strong>${c.name}</strong><span class="muted">${n} open</span></button>`;
    }).join("");
    updateBadge();
  }
  $("#home-cats").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    filters.cat = b.dataset.cat;
    location.hash = "gigs";
  });

  function updateBadge() {
    const n = state.posts.filter((p) => p.status === "pending").length;
    const b = $("#review-count");
    b.textContent = n;
    b.hidden = n === 0;
  }

  // ---------- gigs board ----------
  const filters = { q: "", cat: "", pay: 0, poster: "" };
  $("#f-cat").innerHTML += CATEGORIES.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");

  function syncFilterInputs() {
    $("#f-q").value = filters.q;
    $("#f-cat").value = filters.cat;
    $("#f-pay").value = String(filters.pay);
    $("#f-poster").value = filters.poster;
  }

  function renderGigs() {
    syncFilterInputs();
    $("#cat-pills").innerHTML =
      `<button class="cat-pill ${filters.cat ? "" : "on"}" data-cat="">All</button>` +
      CATEGORIES.map((c) => `<button class="cat-pill ${filters.cat === c.id ? "on" : ""}" data-cat="${c.id}">${c.ico} ${c.name}</button>`).join("");

    const q = filters.q.trim().toLowerCase();
    const list = state.posts
      .filter((p) => p.status === "approved")
      .filter((p) => !filters.cat || p.category === filters.cat)
      .filter((p) => !filters.poster || p.ptype === filters.poster)
      .filter((p) => p.pay.hi >= filters.pay)
      .filter((p) => !q || [p.title, p.body, p.poster, p.where, CAT[p.category].name, ...p.skills].join(" ").toLowerCase().includes(q))
      .sort((a, b) => a.date.localeCompare(b.date));

    $("#result-count").textContent = `${list.length} gig${list.length === 1 ? "" : "s"}`;
    $("#gig-empty").hidden = list.length > 0;
    const dayAgo = Date.now() - 864e5;
    $("#gig-grid").innerHTML = list.map((p, i) => `
      <button class="gig" data-id="${p.id}" style="animation-delay:${Math.min(i, 10) * 30}ms">
        <div class="gig-top">
          <span class="pill pill-gray">${CAT[p.category].ico} ${CAT[p.category].name}</span>
          ${!p.seed && p.createdAt > dayAgo ? `<span class="new-tag">● NEW</span>` : `<span class="muted">${esc(p.ptype)}</span>`}
        </div>
        <h3>${esc(p.title)}</h3>
        <div class="gig-meta"><span>📅 ${fmtDate(p.date)}</span><span>⏱ ${p.hours}h</span><span>📍 ${esc(p.where)}</span></div>
        <div class="gig-foot">
          <span class="gig-pay">${payText(p.pay)} <small>/ student</small></span>
          <span class="muted small">${p.people} spot${p.people > 1 ? "s" : ""}</span>
        </div>
      </button>`).join("");
  }

  $("#f-q").addEventListener("input", (e) => { filters.q = e.target.value; renderGigs(); $("#f-q").focus(); });
  $("#f-cat").addEventListener("change", (e) => { filters.cat = e.target.value; renderGigs(); });
  $("#f-pay").addEventListener("change", (e) => { filters.pay = +e.target.value; renderGigs(); });
  $("#f-poster").addEventListener("change", (e) => { filters.poster = e.target.value; renderGigs(); });
  const resetFilters = () => { Object.assign(filters, { q: "", cat: "", pay: 0, poster: "" }); renderGigs(); };
  $("#f-reset").addEventListener("click", resetFilters);
  $("#f-reset-2").addEventListener("click", resetFilters);
  $("#cat-pills").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (b) { filters.cat = b.dataset.cat; renderGigs(); }
  });
  $("#gig-grid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-id]");
    if (b) openDrawer(b.dataset.id);
  });

  // drawer
  function openDrawer(id) {
    const p = state.posts.find((x) => x.id === id);
    if (!p) return;
    $("#drawer-body").innerHTML = `
      <span class="pill pill-gray">${CAT[p.category].ico} ${CAT[p.category].name}</span>
      <h2 id="dr-title">${esc(p.title)}</h2>
      <p class="muted">${esc(p.poster)} · ${esc(p.ptype)}</p>
      <div class="kv">
        <div><span>Pay per student</span><strong>${payText(p.pay)}</strong></div>
        <div><span>When</span><strong>${fmtDate(p.date)}</strong></div>
        <div><span>Time</span><strong>~${p.hours} hours</strong></div>
        <div><span>Where</span><strong>${esc(p.where)}</strong></div>
      </div>
      <div class="body">${esc(p.body)}</div>
      <button class="btn btn-primary btn-lg" style="width:100%" id="interest">I'm interested</button>
      <p class="fineprint" style="text-align:center">Demo only: no one is contacted.</p>`;
    $("#scrim").hidden = false;
    const d = $("#drawer");
    d.classList.add("open");
    d.setAttribute("aria-hidden", "false");
    $("#drawer-close").focus();
    $("#interest").addEventListener("click", () => { toast("Interest noted. In the real product, our team would follow up."); closeDrawer(); });
  }
  function closeDrawer() {
    $("#drawer").classList.remove("open");
    $("#drawer").setAttribute("aria-hidden", "true");
    $("#scrim").hidden = true;
  }
  $("#scrim").addEventListener("click", closeDrawer);
  $("#drawer-close").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });

  // ---------- post a task ----------
  let chosenCat = "event";
  let pending = null;

  $("#p-cat").innerHTML = CATEGORIES.map((c) => `<button type="button" data-cat="${c.id}" class="${c.id === chosenCat ? "on" : ""}">${c.ico} ${c.name}</button>`).join("");
  $("#p-cat").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    chosenCat = b.dataset.cat;
    $$("#p-cat button").forEach((x) => x.classList.toggle("on", x === b));
  });
  $("#p-date").min = isoDay(0);
  $("#p-date").value = isoDay(3);
  $("#p-desc").addEventListener("input", (e) => { $("#desc-count").textContent = `${e.target.value.length}/600`; });

  $("#fill-example").addEventListener("click", () => {
    $("#p-poster").value = "GT Spikeball Club";
    $$("input[name=ptype]")[0].checked = true;
    chosenCat = "event";
    $$("#p-cat button").forEach((x) => x.classList.toggle("on", x.dataset.cat === "event"));
    $("#p-desc").value = "Need help setting up nets, tables and a check-in booth for our charity tournament, then breaking everything down after.";
    $("#p-date").value = isoDay(5);
    $("#p-hours").value = 4;
    $("#p-people").value = 2;
    $("#p-where").value = "Burger Bowl Field";
    $("#p-budget").value = "";
    $("#p-desc").dispatchEvent(new Event("input"));
  });

  function setStep(n) {
    $$("#stepper li").forEach((li, i) => {
      li.classList.toggle("on", i === n);
      li.classList.toggle("past", i < n);
    });
    $("#post-form").hidden = n !== 0;
    $("#draft-wrap").hidden = n !== 1;
    $("#done").hidden = n !== 2;
  }

  const PII = /(\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b)|([\w.+-]+@[\w-]+\.[\w.]+)/;

  $("#post-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("#form-error");
    err.hidden = true;
    $$(".invalid").forEach((x) => x.classList.remove("invalid"));
    const f = {
      poster: $("#p-poster").value.trim(),
      ptype: $("input[name=ptype]:checked").value,
      category: chosenCat,
      desc: $("#p-desc").value.trim(),
      date: $("#p-date").value,
      hours: Math.min(12, Math.max(1, +$("#p-hours").value || 0)),
      people: Math.min(6, Math.max(1, Math.round(+$("#p-people").value || 0))),
      where: $("#p-where").value.trim(),
      budget: Math.max(0, +$("#p-budget").value || 0),
    };
    const missing = [["#p-poster", f.poster], ["#p-desc", f.desc.length >= 10], ["#p-date", f.date], ["#p-where", f.where]].filter(([, v]) => !v);
    if (missing.length) {
      missing.forEach(([s]) => $(s).classList.add("invalid"));
      err.textContent = "Please fill in the highlighted fields (description needs at least 10 characters).";
      err.hidden = false;
      $(missing[0][0]).focus();
      return;
    }
    if (PII.test(f.desc)) {
      $("#p-desc").classList.add("invalid");
      err.textContent = "Please remove phone numbers or emails. We share contact details after the match is approved.";
      err.hidden = false;
      return;
    }
    await runDraft(f);
  });

  async function typeInto(el, text, speed) {
    el.value = "";
    const step = Math.max(1, Math.ceil(text.length / speed));
    for (let i = 0; i < text.length; i += step) {
      el.value = text.slice(0, i + step);
      await wait(16);
    }
    el.value = text;
  }

  async function runDraft(f) {
    setStep(1);
    const d = draftPosting(f);
    const matches = rankStudents(f);
    pending = { ...f, ...d, matches };
    const wrap = $("#draft-wrap");
    wrap.classList.add("writing");
    $("#draft-status").textContent = "Writing…";
    $("#d-meta").textContent = `${f.poster} · ${fmtDate(f.date)} · ~${f.hours}h · ${f.where} · ${f.people} student${f.people > 1 ? "s" : ""}`;
    $("#d-skills").innerHTML = "";
    $("#d-pay").textContent = "…";
    $("#d-pay-note").textContent = "";
    $("#d-match").innerHTML = `<div class="shimmer"></div><div class="shimmer" style="width:70%"></div>`;
    $("#submit-post").disabled = true;
    window.scrollTo({ top: 0, behavior: "smooth" });

    await typeInto($("#d-title"), d.title, 25);
    await typeInto($("#d-body"), d.body, 60);
    $("#d-skills").innerHTML = d.skills.map((s) => `<span>${esc(s)}</span>`).join("");
    $("#d-pay").textContent = payText(d.pay);
    $("#d-pay-note").textContent = f.budget > 0 ? "Using the budget you entered, per student." : `Per student, for ~${f.hours}h of ${CAT[f.category].name.toLowerCase()}.`;
    await wait(350);
    renderMatch(matches[0]);
    wrap.classList.remove("writing");
    $("#draft-status").textContent = "Draft ready. Click text to edit.";
    $("#submit-post").disabled = false;
  }

  function matchHTML(m, withWhy = true) {
    const s = STU[m.id];
    return `<div class="match">
        <div class="avatar" style="--h:${hue(s.name)}">${initials(s.name)}</div>
        <div><strong>${esc(s.name)}</strong><span class="muted">${esc(s.major)} · ${s.gigs} gigs · ★ ${s.rating.toFixed(1)}</span></div>
        <span class="fit">${m.fit}%</span>
      </div>
      ${withWhy && m.reasons.length ? `<ul class="why">${m.reasons.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>` : ""}`;
  }
  function renderMatch(m) { $("#d-match").innerHTML = matchHTML(m); }

  $("#back-edit").addEventListener("click", () => setStep(0));
  $("#post-another").addEventListener("click", () => {
    $("#post-form").reset();
    $("#p-date").value = isoDay(3);
    $("#desc-count").textContent = "0/600";
    setStep(0);
  });

  $("#submit-post").addEventListener("click", () => {
    if (!pending) return;
    const now = Date.now();
    const post = {
      id: uid(),
      category: pending.category, poster: pending.poster, ptype: pending.ptype, desc: pending.desc,
      date: pending.date, hours: pending.hours, people: pending.people, where: pending.where, budget: pending.budget,
      title: $("#d-title").value.trim() || pending.title,
      body: $("#d-body").value.trim() || pending.body,
      skills: pending.skills, pay: pending.pay, matches: pending.matches, matchIdx: 0,
      status: "pending", seed: false, createdAt: now,
      trail: [
        { t: now, who: "Poster", what: "Submitted task" },
        { t: now + 1, who: "Assistant", what: `Drafted posting, suggested ${payText(pending.pay)}, proposed ${STU[pending.matches[0].id].name}` },
      ],
    };
    const edited = post.title !== pending.title || post.body !== pending.body;
    if (edited) post.trail.push({ t: now + 2, who: "Poster", what: "Edited the AI draft" });
    state.posts.unshift(post);
    save();
    pending = null;
    updateBadge();
    setStep(2);
  });

  // ---------- company review ----------
  let tab = "pending";
  try { $("#reviewer").value = localStorage.getItem("sidequest_reviewer") || "Liam"; } catch { /* ignore */ }
  $("#reviewer").addEventListener("change", (e) => { try { localStorage.setItem("sidequest_reviewer", e.target.value); } catch { /* ignore */ } });

  $$(".tab").forEach((t) => t.addEventListener("click", () => {
    tab = t.dataset.tab;
    $$(".tab").forEach((x) => x.classList.toggle("on", x === t));
    renderReview();
  }));

  function renderReview() {
    const counts = { pending: 0, approved: 0, declined: 0 };
    state.posts.forEach((p) => counts[p.status]++);
    $("#t-pending").textContent = counts.pending;
    $("#t-approved").textContent = counts.approved;
    $("#t-declined").textContent = counts.declined;
    updateBadge();

    const list = state.posts.filter((p) => p.status === tab).sort((a, b) => b.createdAt - a.createdAt);
    $("#review-empty").hidden = list.length > 0;
    $("#review-list").innerHTML = list.map((p) => {
      const m = p.matches[p.matchIdx];
      const statusPill = { pending: `<span class="pill pill-amber">Awaiting review</span>`, approved: `<span class="pill pill-green">Approved · live</span>`, declined: `<span class="pill pill-red">Declined</span>` }[p.status];
      const more = p.matchIdx < p.matches.length - 1;
      return `
      <article class="card rv" data-id="${p.id}">
        <div class="rv-main">
          <div class="rv-top">${statusPill}<span class="pill pill-gray">${CAT[p.category].ico} ${CAT[p.category].name}</span><span class="muted">${esc(p.poster)} · ${esc(p.ptype)}</span></div>
          <h3>${esc(p.title)}</h3>
          <p class="muted small" style="margin-top:4px">${fmtDate(p.date)} · ~${p.hours}h · ${esc(p.where)} · ${p.people} student${p.people > 1 ? "s" : ""} · <strong style="color:var(--ink)">${payText(p.pay)}</strong>/student</p>
          <div class="body">${esc(p.body)}</div>
          <ul class="trail">${p.trail.map((x) => `<li><span><strong>${esc(x.who)}</strong> · ${esc(x.what)} · ${fmtTime(x.t)}</span></li>`).join("")}</ul>
        </div>
        <div class="rv-side">
          <h3 class="card-title" style="margin:0">Proposed match ${p.matches.length > 1 ? `<span class="muted">(${p.matchIdx + 1} of ${p.matches.length})</span>` : ""}</h3>
          ${matchHTML(m)}
          ${p.status === "pending" ? `
          <div class="rv-actions">
            <button class="btn btn-green btn-sm" data-act="approve">✓ Approve & publish</button>
            ${more ? `<button class="btn btn-ghost btn-sm" data-act="next">Try next match</button>` : ""}
            <button class="btn btn-danger btn-sm" data-act="decline">Decline</button>
          </div>` : `
          <div class="rv-actions"><button class="btn btn-ghost btn-sm" data-act="reopen">Move back to pending</button></div>`}
        </div>
      </article>`;
    }).join("");
  }

  $("#review-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const p = state.posts.find((x) => x.id === b.closest("[data-id]").dataset.id);
    const who = $("#reviewer").value;
    const t = Date.now();
    const name = STU[p.matches[p.matchIdx].id].name;
    switch (b.dataset.act) {
      case "approve":
        p.status = "approved";
        p.trail.push({ t, who, what: `Approved ${name} and published` });
        toast(`Approved by ${who}. The gig is now live.`);
        break;
      case "next":
        p.matchIdx++;
        p.trail.push({ t, who, what: `Passed on ${name}, moved to ${STU[p.matches[p.matchIdx].id].name}` });
        break;
      case "decline":
        p.status = "declined";
        p.trail.push({ t, who, what: "Declined posting" });
        toast(`Declined by ${who}.`);
        break;
      case "reopen":
        p.status = "pending";
        p.trail.push({ t, who, what: "Moved back to pending" });
        break;
    }
    save();
    renderReview();
  });

  $("#reset-demo").addEventListener("click", () => {
    state = { posts: seed() };
    save();
    renderReview();
    toast("Demo data reset.");
  });

  // ---------- boot ----------
  route();
})();
