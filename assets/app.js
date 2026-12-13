(() => {
  "use strict";

  const CONFIG = window.PM_PULSE_CONFIG || {};
  const SEGMENTS = CONFIG.segments || [];
  const SEGMENT_LABEL = Object.fromEntries(SEGMENTS.map((s) => [s.id, s.label]));
  const FOCUS = (CONFIG.focusCompanies || []).map((c) => c.toLowerCase());
  const SECTIONS = (CONFIG.sections || []).map((s) => ({
    ...s,
    title: s.title.replace("{focus}", (CONFIG.focusCompanies || []).join(" & ") || "Your companies"),
  }));
  const SECTION_BY_ID = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));

  const main = document.getElementById("main");
  const chipsEl = document.getElementById("segment-chips");
  const searchEl = document.getElementById("search");

  const state = {
    index: [], // [{date, title, summary}], newest first
    issueCache: new Map(),
    segment: localStorage.getItem("pmpulse.segment") || "all",
    query: "",
  };

  // ---------- helpers ----------
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : null);

  const parseDate = (d) => new Date(d + "T00:00:00Z");
  const fmtDate = (d, opts = { weekday: "long", month: "long", day: "numeric", year: "numeric" }) =>
    parseDate(d).toLocaleDateString(undefined, { timeZone: "UTC", ...opts });
  const fmtShort = (d) => fmtDate(d, { weekday: "short", month: "short", day: "numeric" });
  const toISO = (dt) => dt.toISOString().slice(0, 10);

  // ISO-8601 week, e.g. "2026-W50"
  function weekKey(d) {
    const dt = parseDate(d);
    const day = (dt.getUTCDay() + 6) % 7; // Mon=0
    dt.setUTCDate(dt.getUTCDate() - day + 3); // Thursday of this week
    const year = dt.getUTCFullYear();
    const jan4 = new Date(Date.UTC(year, 0, 4));
    const week = 1 + Math.round(((dt - jan4) / 86400000 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
    return `${year}-W${String(week).padStart(2, "0")}`;
  }

  // Monday..Sunday ISO dates for a week key
  function weekRange(key) {
    const [y, w] = key.split("-W").map(Number);
    const jan4 = new Date(Date.UTC(y, 0, 4));
    const monday = new Date(jan4);
    monday.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() + 6) % 7) + (w - 1) * 7);
    const sunday = new Date(monday);
    sunday.setUTCDate(monday.getUTCDate() + 6);
    return { start: toISO(monday), end: toISO(sunday) };
  }

  function weekLabel(key) {
    const { start, end } = weekRange(key);
    const o = { month: "short", day: "numeric" };
    return `${fmtDate(start, o)} – ${fmtDate(end, { ...o, year: "numeric" })}`;
  }

  function shiftWeek(key, delta) {
    const { start } = weekRange(key);
    const dt = parseDate(start);
    dt.setUTCDate(dt.getUTCDate() + 7 * delta);
    return weekKey(toISO(dt));
  }

  async function getJSON(url) {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error(`${res.status} loading ${url}`);
    return res.json();
  }

  async function loadIssue(date) {
    if (!state.issueCache.has(date)) {
      state.issueCache.set(date, getJSON(`data/issues/${date}.json`).catch((e) => {
        state.issueCache.delete(date);
        throw e;
      }));
    }
    return state.issueCache.get(date);
  }

  function matches(item) {
    const segs = item.segments || ["everyone"];
    if (state.segment !== "all" && !segs.includes(state.segment)) return false;
    if (!state.query) return true;
    const hay = [item.title, item.summary, item.what, item.why, item.source, item.category, ...(item.companies || []), ...(item.tags || [])]
      .join(" ")
      .toLowerCase();
    return state.query.split(/\s+/).every((t) => hay.includes(t));
  }

  // ---------- rendering pieces ----------
  const isFocus = (item) => (item.companies || []).some((c) => FOCUS.includes(c.toLowerCase()));

  function renderCard(item) {
    const url = safeUrl(item.url);
    const title = url
      ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(item.title)}</a>`
      : esc(item.title);
    const sec = SECTION_BY_ID[item.category] || {};
    const companies = (item.companies || [])
      .map((c) => `<span class="tag ${FOCUS.includes(c.toLowerCase()) ? "tag-focus" : "tag-company"}">${esc(c)}</span>`)
      .join("");
    const segs = (item.segments || [])
      .map((s) => `<span class="tag">${esc(SEGMENT_LABEL[s] || s)}</span>`)
      .join("");
    const pair =
      item.what || item.why
        ? `<dl class="pair">
            ${item.what ? `<dt>${esc(sec.what || "What happened")}</dt><dd>${esc(item.what)}</dd>` : ""}
            ${item.why ? `<dt>${esc(sec.why || "Why it matters")}</dt><dd>${esc(item.why)}</dd>` : ""}
          </dl>`
        : "";
    return `
      <article class="card${isFocus(item) ? " card-focus" : ""}">
        <h3>${title}</h3>
        ${pair}
        ${item.summary ? `<p>${esc(item.summary)}</p>` : ""}
        <div class="meta">
          ${item.sample ? `<span class="tag tag-sample">Sample</span>` : ""}
          ${companies}${segs}
          ${item.source ? `<span class="source">${esc(item.source)}</span>` : ""}
        </div>
      </article>`;
  }

  function renderItemsByCategory(items) {
    const visible = items.filter(matches);
    if (!visible.length) {
      return `<div class="empty">Nothing here for this filter. Try “All” or clear the search.</div>`;
    }
    const groups = new Map();
    for (const it of visible) {
      const c = it.category || "other";
      if (!groups.has(c)) groups.set(c, []);
      groups.get(c).push(it);
    }
    const ids = SECTIONS.map((s) => s.id);
    const order = [...groups.keys()].sort((a, b) => {
      const ia = ids.indexOf(a), ib = ids.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
    });
    return order
      .map((c) => {
        const sec = SECTION_BY_ID[c];
        const num = sec && c !== "prep" ? `<span class="sec-num">${ids.indexOf(c) + 1}</span>` : "";
        return `
        <section class="section">
          <h2 class="section-title">${num}${esc(sec ? sec.title : c)} <span class="count">${groups.get(c).length}</span></h2>
          <div class="cards">${groups.get(c).map(renderCard).join("")}</div>
        </section>`;
      })
      .join("");
  }

  function renderTasks(tasks) {
    if (!tasks || (!tasks.question && !tasks.tryProduct)) return "";
    const q = tasks.question, t = tasks.tryProduct;
    const tUrl = t && safeUrl(t.url);
    return `
      <section class="section tasks">
        <h2 class="section-title">Today's two tasks</h2>
        <ol class="task-list">
          ${q ? `<li><span class="task-kind">Analyze</span>
                <strong>${esc(q.text)}</strong>
                ${q.hint ? `<p>${esc(q.hint)}</p>` : ""}</li>` : ""}
          ${t ? `<li><span class="task-kind">Try for 5 minutes</span>
                <strong>${tUrl ? `<a href="${esc(tUrl)}" target="_blank" rel="noopener">${esc(t.name)}</a>` : esc(t.name)}</strong>
                ${t.why ? `<p>${esc(t.why)}</p>` : ""}</li>` : ""}
        </ol>
      </section>`;
  }

  function renderWeekPanel(currentDate, key) {
    const days = state.index.filter((i) => weekKey(i.date) === key);
    const oldest = state.index.length ? weekKey(state.index[state.index.length - 1].date) : key;
    const newest = state.index.length ? weekKey(state.index[0].date) : key;
    const prev = shiftWeek(key, -1), next = shiftWeek(key, 1);
    return `
      <div class="panel">
        <h2>This week</h2>
        <div class="week-nav">
          <a class="btn" href="#/week/${prev}" ${key <= oldest ? 'aria-disabled="true"' : ""} aria-label="Previous week">←</a>
          <a href="#/week/${key}">${esc(weekLabel(key))}</a>
          <a class="btn" href="#/week/${next}" ${key >= newest ? 'aria-disabled="true"' : ""} aria-label="Next week">→</a>
        </div>
        ${
          days.length
            ? `<ul class="day-list">${days
                .map(
                  (d) => `<li><a href="#/issue/${d.date}" class="${d.date === currentDate ? "current" : ""}">
                    <span>${esc(fmtShort(d.date))}</span><span class="n">${d.count ?? ""}</span></a></li>`
                )
                .join("")}</ul>`
            : `<p class="muted">No issues this week.</p>`
        }
      </div>`;
  }

  function renderSidePanels(currentDate, key) {
    return `
      <aside class="sidebar">
        ${renderWeekPanel(currentDate, key)}
        <div class="panel">
          <h2>Get it by email</h2>
          <p class="muted" style="font-size:.92rem">A free daily or weekly digest.</p>
          <a class="btn btn-primary" href="#/subscribe">Subscribe</a>
        </div>
      </aside>`;
  }

  // ---------- views ----------
  async function viewIssue(date) {
    if (!date) {
      main.innerHTML = `<div class="empty">No issues published yet.</div>`;
      return;
    }
    const pos = state.index.findIndex((i) => i.date === date);
    let issue;
    try {
      issue = await loadIssue(date);
    } catch {
      main.innerHTML = `<div class="empty">No issue for ${esc(fmtDate(date))}. <a href="#/archive">Browse the archive</a>.</div>`;
      return;
    }
    const newer = pos > 0 ? state.index[pos - 1].date : null;
    const older = pos >= 0 && pos < state.index.length - 1 ? state.index[pos + 1].date : null;
    const key = weekKey(date);

    main.innerHTML = `
      <div class="layout">
        <div>
          <header class="issue-head">
            <div class="eyebrow">${pos === 0 ? "Latest · " : ""}${esc(fmtDate(date))}</div>
            <h1>${esc(issue.title || "Daily update")}</h1>
            ${issue.intro ? `<p class="intro">${esc(issue.intro)}</p>` : ""}
            <div class="pager">
              <a class="btn" href="${older ? "#/issue/" + older : "#"}" ${older ? "" : 'aria-disabled="true"'}>← Older</a>
              <a class="btn" href="${newer ? "#/issue/" + newer : "#"}" ${newer ? "" : 'aria-disabled="true"'}>Newer →</a>
              <a class="btn" href="#/week/${key}">Whole week</a>
            </div>
          </header>
          ${renderItemsByCategory(issue.items || [])}
          ${renderTasks(issue.tasks)}
          <div class="discussion" id="discussion"></div>
        </div>
        ${renderSidePanels(date, key)}
      </div>`;
    mountDiscussion(`issue-${date}`);
  }

  async function viewWeek(key) {
    if (!/^\d{4}-W\d{2}$/.test(key)) return viewNotFound();
    const days = state.index.filter((i) => weekKey(i.date) === key);
    const issues = await Promise.all(days.map((d) => loadIssue(d.date).catch(() => null)));
    const blocks = days
      .map((d, i) =>
        issues[i]
          ? `<section class="day-block">
              <h2><a href="#/issue/${d.date}" style="color:inherit">${esc(fmtDate(d.date))}</a></h2>
              ${issues[i].intro ? `<p class="muted">${esc(issues[i].intro)}</p>` : ""}
              ${renderItemsByCategory(issues[i].items || [])}
              ${renderTasks(issues[i].tasks)}
            </section>`
          : ""
      )
      .join("");

    main.innerHTML = `
      <div class="layout">
        <div>
          <header class="issue-head">
            <div class="eyebrow">Week ${esc(key.split("-W")[1])} · ${esc(key.split("-W")[0])}</div>
            <h1>${esc(weekLabel(key))}</h1>
            <p class="intro">${days.length} issue${days.length === 1 ? "" : "s"} this week.</p>
          </header>
          ${blocks || `<div class="empty">No issues this week.</div>`}
          <div class="discussion" id="discussion"></div>
        </div>
        ${renderSidePanels(null, key)}
      </div>`;
    mountDiscussion(`week-${key}`);
  }

  function viewArchive() {
    const q = state.query;
    const list = state.index.filter((i) => !q || `${i.title} ${i.summary}`.toLowerCase().includes(q));
    const weeks = new Map();
    for (const i of list) {
      const k = weekKey(i.date);
      if (!weeks.has(k)) weeks.set(k, []);
      weeks.get(k).push(i);
    }
    main.innerHTML = `
      <header class="issue-head">
        <div class="eyebrow">Archive</div>
        <h1>Every issue, by week</h1>
        <p class="intro">${state.index.length} issues so far. The segment filter applies inside each issue; search here matches issue titles and summaries.</p>
      </header>
      ${
        weeks.size
          ? [...weeks.entries()]
              .map(
                ([k, days]) => `
          <section class="week-group">
            <h2><span>${esc(weekLabel(k))}</span><a class="btn" href="#/week/${k}">Read the week →</a></h2>
            <ul class="archive-list">
              ${days
                .map(
                  (d) => `<li><a href="#/issue/${d.date}">
                    <span class="date">${esc(fmtDate(d.date))}</span>
                    <span class="title">${esc(d.title)}</span>
                    ${d.summary ? `<span class="sum">${esc(d.summary)}</span>` : ""}
                  </a></li>`
                )
                .join("")}
            </ul>
          </section>`
              )
              .join("")
          : `<div class="empty">No matching issues.</div>`
      }`;
  }

  function viewSubscribe() {
    const nl = CONFIG.newsletter || {};
    const live = nl.enabled && safeUrl(nl.formAction);
    main.innerHTML = `
      <div class="prose">
        <div class="eyebrow">Newsletter</div>
        <h1>Get ${esc(CONFIG.siteName || "the briefing")} in your inbox</h1>
        <p class="intro">Free. The day's product news, career moves and one piece of interview prep. Unsubscribe any time.</p>
        ${
          live
            ? `<form class="subscribe-form" action="${esc(nl.formAction)}" method="post" target="_blank">
                 <label class="visually-hidden" for="sub-email">Email address</label>
                 <input id="sub-email" type="email" name="${esc(nl.emailFieldName || "email")}" placeholder="you@example.com" required />
                 <button class="btn btn-primary" type="submit">Subscribe</button>
               </form>`
            : `<p class="notice">Email sign-up is coming soon. Until then, bookmark this page: a new issue goes up every day.</p>`
        }
      </div>`;
  }

  function viewAbout() {
    main.innerHTML = `
      <div class="prose">
        <div class="eyebrow">About</div>
        <h1>What is ${esc(CONFIG.siteName || "this")}?</h1>
        <p class="intro">${esc(CONFIG.tagline || "")} ${esc(CONFIG.motto || "")}</p>
        <p>One place to keep up with product: what shipped, why it matters, and how to get (and keep) a PM job.</p>
        <h2>Who it's for</h2>
        <ul>
          <li><strong>Software engineers moving into PM:</strong> how to make the switch, what to learn, which roles hire from engineering.</li>
          <li><strong>Students preparing for APM and PM roles:</strong> program deadlines, interview formats, practice questions.</li>
          <li><strong>PMs and senior PMs:</strong> leadership and strategy reading, interview loops for senior roles.</li>
          <li><strong>Anyone who follows product:</strong> the day's launches and changes, in plain words.</li>
        </ul>
        <h2>How to use it</h2>
        <ul>
          <li>Pick your segment at the top. The site remembers it.</li>
          <li>Use <a href="#/archive">Archive</a> to browse by week, or the arrows beside each issue to step through days.</li>
          <li>Every item links to its original source.</li>
        </ul>
      </div>`;
  }

  function viewNotFound() {
    main.innerHTML = `<div class="empty">That page doesn't exist. <a href="#/">Go to the latest issue</a>.</div>`;
  }

  // ---------- discussion (Giscus) ----------
  function mountDiscussion(term) {
    const g = CONFIG.giscus || {};
    const el = document.getElementById("discussion");
    if (!el) return;
    if (!g.enabled || !g.repo || !g.repoId || !g.categoryId) {
      el.remove();
      return;
    }
    el.innerHTML = `<h2>Discussion</h2>`;
    const s = document.createElement("script");
    s.src = "https://giscus.app/client.js";
    s.async = true;
    s.crossOrigin = "anonymous";
    Object.entries({
      repo: g.repo,
      "repo-id": g.repoId,
      category: g.category,
      "category-id": g.categoryId,
      mapping: "specific",
      term,
      "reactions-enabled": "1",
      "input-position": "top",
      theme: "preferred_color_scheme",
      lang: "en",
      loading: "lazy",
    }).forEach(([k, v]) => s.setAttribute(`data-${k}`, v));
    el.appendChild(s);
  }

  // ---------- chrome ----------
  function renderChips() {
    const all = [{ id: "all", label: "All" }, ...SEGMENTS];
    chipsEl.innerHTML = all
      .map((s) => `<button class="chip" type="button" data-seg="${esc(s.id)}" aria-pressed="${s.id === state.segment}">${esc(s.label)}</button>`)
      .join("");
  }

  chipsEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-seg]");
    if (!b) return;
    state.segment = b.dataset.seg;
    localStorage.setItem("pmpulse.segment", state.segment);
    renderChips();
    route(false);
  });

  let searchTimer;
  searchEl.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = searchEl.value.trim().toLowerCase();
      route(false);
    }, 150);
  });

  function setActiveNav(name) {
    document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("active", a.dataset.nav === name));
  }

  // ---------- router ----------
  async function route(scroll = true) {
    const parts = location.hash.replace(/^#\/?/, "").split("/");
    const [page, arg] = parts;
    const showToolbar = !["subscribe", "about"].includes(page);
    document.querySelector(".toolbar").hidden = !showToolbar;

    if (!page) { setActiveNav("latest"); await viewIssue(state.index[0]?.date); }
    else if (page === "issue") { setActiveNav(arg === state.index[0]?.date ? "latest" : ""); await viewIssue(arg); }
    else if (page === "week") { setActiveNav(""); await viewWeek(arg); }
    else if (page === "archive") { setActiveNav("archive"); viewArchive(); }
    else if (page === "subscribe") { setActiveNav("subscribe"); viewSubscribe(); }
    else if (page === "about") { setActiveNav("about"); viewAbout(); }
    else viewNotFound();

    if (scroll) window.scrollTo(0, 0);
  }

  async function init() {
    document.querySelectorAll("[data-site-name]").forEach((n) => (n.textContent = CONFIG.siteName || "Produc-Tea"));
    document.querySelectorAll("[data-motto]").forEach((n) => (n.textContent = CONFIG.motto || ""));
    document.querySelectorAll("[data-tagline]").forEach((n) => (n.textContent = CONFIG.tagline || ""));
    if (!SEGMENTS.some((s) => s.id === state.segment)) state.segment = "all";
    renderChips();
    try {
      const data = await getJSON("data/index.json");
      state.index = (data.issues || []).slice().sort((a, b) => b.date.localeCompare(a.date));
    } catch (e) {
      main.innerHTML = `<div class="empty">Couldn't load the issue list (${esc(e.message)}).<br/>
        If you opened index.html straight from disk, run a local server instead: <code>python3 -m http.server</code></div>`;
      return;
    }
    window.addEventListener("hashchange", () => route(true));
    route(false);
  }

  init();
})();
