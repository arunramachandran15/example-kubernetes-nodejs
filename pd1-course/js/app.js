/**
 * app.js
 * -----------------------------------------------------------------------------
 * Single-page application controller.
 *  - Hash-based router (#/ , #/c1 , #/c1/p2)
 *  - Sidebar rendering & search
 *  - Progress tracking (localStorage)
 *  - Theme toggle (light/dark)
 *  - Page navigation (Prev / Next)
 * -----------------------------------------------------------------------------
 */
(function () {
  const COURSE = window.PD_COURSE; // populated by content/index.js
  const STORAGE_KEY = "pd1.progress.v1";
  const THEME_KEY = "pd1.theme";

  // ---- progress ----
  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
    catch (_) { return {}; }
  }
  function saveProgress(p) { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); }
  function totalPages() {
    return COURSE.chapters.reduce((s, c) => s + c.pages.length, 0);
  }
  function completedCount(p) {
    return Object.values(p).filter(Boolean).length;
  }
  function updateProgressBar() {
    const p = loadProgress();
    const total = totalPages();
    const done = completedCount(p);
    const pct = total ? Math.round((done / total) * 100) : 0;
    const bar = document.getElementById("progressBar");
    const lbl = document.getElementById("progressLabel");
    if (bar) bar.style.width = pct + "%";
    if (lbl) lbl.textContent = pct + "%";
  }
  function markComplete(chId, pageIdx) {
    const p = loadProgress();
    p[chId + ":" + pageIdx] = true;
    saveProgress(p);
    updateProgressBar();
    renderSidebar();
  }

  // ---- routing ----
  function parseHash() {
    const h = (location.hash || "#/").replace(/^#/, "");
    const parts = h.split("/").filter(Boolean);
    if (parts.length === 0) return { view: "home" };
    if (parts.length === 1) return { view: "chapter", chapter: parts[0] };
    return { view: "page", chapter: parts[0], page: parseInt(parts[1].replace(/[^\d]/g, ""), 10) || 0 };
  }
  function go(hash) { location.hash = hash; }

  // ---- sidebar ----
  function renderSidebar() {
    const nav = document.getElementById("chapterNav");
    if (!nav) return;
    const route = parseHash();
    const progress = loadProgress();
    const search = (document.getElementById("searchInput")?.value || "").toLowerCase();

    nav.innerHTML = COURSE.chapters.map(c => {
      const isOpen = route.chapter === c.id || c.id === route.chapter;
      const matchedPages = c.pages
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => !search ||
          p.title.toLowerCase().includes(search) ||
          c.title.toLowerCase().includes(search));
      if (search && matchedPages.length === 0) return "";
      const pages = matchedPages.map(({ p, i }) => {
        const done = progress[c.id + ":" + i];
        const active = route.view === "page" && route.chapter === c.id && route.page === i;
        return `<li>
          <a class="page-link ${active ? "active" : ""} ${done ? "completed" : ""}"
             href="#/${c.id}/p${i}">${PD.escape(p.title)}</a>
        </li>`;
      }).join("");
      const open = isOpen || search ? "open" : "";
      return `<div class="chapter-group ${open}">
        <button class="chapter-title" onclick="this.parentElement.classList.toggle('open')">
          <span class="ch-num">${c.num}</span>
          <span>${PD.escape(c.title)}</span>
          <span class="caret">›</span>
        </button>
        <ul class="page-list">${pages}</ul>
      </div>`;
    }).join("");
  }

  // ---- page view ----
  function renderHome() {
    const total = totalPages();
    const progress = loadProgress();
    const done = completedCount(progress);
    const heroHtml = `
      <div class="hero">
        <h1>Salesforce Platform Developer 1 — In-Depth Course</h1>
        <p>An end-to-end, hands-on study companion covering data modeling, declarative
           automation, security, Apex programming, triggers, testing, Lightning Web
           Components, debugging, deployment — plus a bonus chapter introducing
           Platform Developer 2 (PD2) advanced topics.</p>
        <a class="hero-cta" href="#/${COURSE.chapters[0].id}/p0">Start Chapter 1 →</a>
      </div>

      <div class="stat-row">
        <div class="stat-card"><div class="label">Chapters</div><div class="value">${COURSE.chapters.length}</div></div>
        <div class="stat-card"><div class="label">Total pages</div><div class="value">${total}</div></div>
        <div class="stat-card"><div class="label">Completed</div><div class="value">${done}</div></div>
        <div class="stat-card"><div class="label">Coverage area</div><div class="value">PD1 + PD2</div></div>
      </div>

      <h2 style="margin:8px 0 16px;">Course Outline</h2>
      <div class="chapter-grid">
        ${COURSE.chapters.map(c => `
          <a class="chapter-card" style="--accent:${c.color};" href="#/${c.id}/p0">
            <span class="badge">Chapter ${c.num}</span>
            <h3>${PD.escape(c.title)}</h3>
            <p>${PD.escape(c.summary)}</p>
            <div class="meta">
              <span>${c.pages.length} pages</span>
              <span>${c.tag || "PD1"}</span>
            </div>
          </a>`).join("")}
      </div>`;
    document.getElementById("view").innerHTML = heroHtml;
    document.getElementById("pageInfo").textContent = "";
    document.getElementById("prevBtn").disabled = true;
    document.getElementById("nextBtn").disabled = false;
    document.getElementById("nextBtn").onclick = () => go("#/" + COURSE.chapters[0].id + "/p0");
    document.getElementById("prevBtn").onclick = null;
  }

  function renderPage(chId, pageIdx) {
    const ch = COURSE.chapters.find(c => c.id === chId);
    if (!ch) return go("#/");
    const page = ch.pages[pageIdx];
    if (!page) return go("#/" + chId + "/p0");

    const view = document.getElementById("view");
    view.innerHTML = `
      <div class="page-header">
        <div class="crumbs">
          <a href="#/">Home</a> ›
          <a href="#/${ch.id}/p0">Chapter ${ch.num}: ${PD.escape(ch.title)}</a> ›
          <span>Page ${pageIdx + 1} of ${ch.pages.length}</span>
        </div>
        <h1>${PD.escape(page.title)}</h1>
        ${page.summary ? `<p class="summary">${page.summary}</p>` : ""}
      </div>
      ${typeof page.body === "function" ? page.body() : page.body}`;
    view.scrollTo({ top: 0 });
    window.scrollTo({ top: 0, behavior: "smooth" });

    // Pager
    document.getElementById("pageInfo").textContent =
      `Chapter ${ch.num} · Page ${pageIdx + 1} / ${ch.pages.length}`;
    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");

    if (pageIdx > 0) {
      prevBtn.disabled = false;
      prevBtn.onclick = () => go("#/" + ch.id + "/p" + (pageIdx - 1));
    } else {
      const prevChIdx = COURSE.chapters.indexOf(ch) - 1;
      if (prevChIdx >= 0) {
        const prevCh = COURSE.chapters[prevChIdx];
        prevBtn.disabled = false;
        prevBtn.onclick = () => go("#/" + prevCh.id + "/p" + (prevCh.pages.length - 1));
      } else {
        prevBtn.disabled = true;
        prevBtn.onclick = null;
      }
    }

    const isLastPage = pageIdx === ch.pages.length - 1;
    const chIdx = COURSE.chapters.indexOf(ch);
    if (!isLastPage) {
      nextBtn.disabled = false;
      nextBtn.onclick = () => {
        markComplete(ch.id, pageIdx);
        go("#/" + ch.id + "/p" + (pageIdx + 1));
      };
    } else if (chIdx < COURSE.chapters.length - 1) {
      const nextCh = COURSE.chapters[chIdx + 1];
      nextBtn.disabled = false;
      nextBtn.textContent = "Next chapter →";
      nextBtn.onclick = () => {
        markComplete(ch.id, pageIdx);
        go("#/" + nextCh.id + "/p0");
      };
    } else {
      nextBtn.disabled = false;
      nextBtn.textContent = "Finish 🎉";
      nextBtn.onclick = () => {
        markComplete(ch.id, pageIdx);
        go("#/");
      };
    }
    if (nextBtn.textContent !== "Next chapter →" && nextBtn.textContent !== "Finish 🎉") {
      nextBtn.textContent = "Next →";
    }

    // Auto-mark current as complete when user has scrolled to bottom
    setTimeout(() => markComplete(ch.id, pageIdx), 800);
  }

  function renderRoute() {
    const route = parseHash();
    if (route.view === "home") renderHome();
    else if (route.view === "chapter") {
      // redirect to first page
      go("#/" + route.chapter + "/p0");
    } else if (route.view === "page") {
      renderPage(route.chapter, route.page);
    }
    renderSidebar();
  }

  // ---- theme ----
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  }
  function initTheme() {
    const t = localStorage.getItem(THEME_KEY) || "light";
    applyTheme(t);
  }

  // ---- bootstrap ----
  function init() {
    initTheme();
    renderSidebar();
    renderRoute();
    updateProgressBar();

    window.addEventListener("hashchange", renderRoute);

    document.getElementById("themeToggle").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || "light";
      applyTheme(cur === "light" ? "dark" : "light");
    });
    document.getElementById("resetProgress").addEventListener("click", () => {
      if (confirm("Reset all course progress?")) {
        localStorage.removeItem(STORAGE_KEY);
        updateProgressBar();
        renderSidebar();
      }
    });
    document.getElementById("searchInput").addEventListener("input", renderSidebar);
    document.getElementById("menuToggle").addEventListener("click", () => {
      document.getElementById("sidebar").classList.toggle("open");
    });

    // Close mobile sidebar on link click
    document.getElementById("chapterNav").addEventListener("click", (e) => {
      if (e.target.classList.contains("page-link") && window.innerWidth < 900) {
        document.getElementById("sidebar").classList.remove("open");
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
