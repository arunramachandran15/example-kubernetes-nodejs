/**
 * components.js
 * -----------------------------------------------------------------------------
 * Reusable rendering helpers used by every chapter and page.
 * Every page in the course is composed from these functions, so any styling
 * update propagates everywhere.
 *
 * Exposes a single global namespace: window.PD (Platform Developer toolkit).
 * -----------------------------------------------------------------------------
 */
(function () {
  const PD = {};

  // -------- HTML escaping --------
  PD.escape = function (s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  // -------- Naive but readable syntax highlighter --------
  // Supports: apex, java, javascript, html, xml, soql, json
  const APEX_KW = /\b(public|private|protected|global|static|final|abstract|virtual|override|with|without|sharing|class|interface|extends|implements|new|return|if|else|for|while|do|try|catch|finally|throw|throws|null|true|false|this|super|void|instanceof|enum|trigger|on|before|after|insert|update|delete|undelete|merge|upsert)\b/g;
  const APEX_TYPE = /\b(Integer|String|Decimal|Double|Boolean|Long|Date|Datetime|Time|Id|Object|List|Set|Map|Account|Contact|Opportunity|Lead|Case|User|Schema|System|Database|Test|Trigger|SObject|Http|HttpRequest|HttpResponse|JSON|HttpCalloutMock|StubProvider|Queueable|Database\.Batchable|Schedulable|PageReference|ApexPages)\b/g;

  PD.highlight = function (code, lang) {
    let s = PD.escape(code);
    lang = (lang || "").toLowerCase();

    if (lang === "html" || lang === "xml" || lang === "vf" || lang === "lwc-html" || lang === "aura") {
      s = s.replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="tok-com">$1</span>');
      s = s.replace(/(&lt;\/?)([a-zA-Z][\w:-]*)/g, '$1<span class="tok-tag">$2</span>');
      s = s.replace(/([a-zA-Z-]+)=(&quot;[^&]*?&quot;)/g,
        '<span class="tok-attr">$1</span>=<span class="tok-str">$2</span>');
      return s;
    }
    if (lang === "json") {
      s = s.replace(/(&quot;[^&]*?&quot;)\s*:/g, '<span class="tok-prop">$1</span>:');
      s = s.replace(/:\s*(&quot;[^&]*?&quot;)/g, ': <span class="tok-str">$1</span>');
      s = s.replace(/\b(true|false|null)\b/g, '<span class="tok-kw">$1</span>');
      s = s.replace(/\b(\d+\.?\d*)\b/g, '<span class="tok-num">$1</span>');
      return s;
    }
    if (lang === "soql" || lang === "sosl") {
      const KW = /\b(SELECT|FROM|WHERE|AND|OR|NOT|IN|LIKE|ORDER|BY|GROUP|HAVING|LIMIT|OFFSET|ASC|DESC|NULL|TRUE|FALSE|FIND|RETURNING|WITH|SECURITY_ENFORCED|TYPEOF|WHEN|THEN|END|FOR|VIEW|UPDATE|USING|SCOPE|ALL|ROWS)\b/gi;
      s = s.replace(KW, '<span class="tok-kw">$1</span>');
      s = s.replace(/'([^']*)'/g, '<span class="tok-str">\'$1\'</span>');
      s = s.replace(/(--[^\n]*)/g, '<span class="tok-com">$1</span>');
      return s;
    }
    if (lang === "javascript" || lang === "js" || lang === "lwc-js") {
      s = s.replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g, '<span class="tok-com">$1</span>');
      s = s.replace(/('[^']*'|&quot;[^&]*?&quot;|`[^`]*`)/g, '<span class="tok-str">$1</span>');
      s = s.replace(/\b(import|export|from|as|const|let|var|function|return|if|else|for|while|do|class|extends|new|this|super|null|undefined|true|false|async|await|try|catch|finally|throw|of|in|switch|case|break|default)\b/g, '<span class="tok-kw">$1</span>');
      s = s.replace(/\b(LightningElement|api|track|wire)\b/g, '<span class="tok-type">$1</span>');
      s = s.replace(/\b(\d+\.?\d*)\b/g, '<span class="tok-num">$1</span>');
      s = s.replace(/(@\w+)/g, '<span class="tok-anno">$1</span>');
      return s;
    }
    // default = apex / java
    s = s.replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g, '<span class="tok-com">$1</span>');
    s = s.replace(/('[^']*')/g, '<span class="tok-str">$1</span>');
    s = s.replace(/(@[A-Za-z][\w]*)/g, '<span class="tok-anno">$1</span>');
    s = s.replace(APEX_KW, '<span class="tok-kw">$1</span>');
    s = s.replace(APEX_TYPE, '<span class="tok-type">$1</span>');
    s = s.replace(/\b(\d+\.?\d*)\b/g, '<span class="tok-num">$1</span>');
    return s;
  };

  // -------- Code block --------
  PD.code = function (codeText, opts = {}) {
    const lang = opts.lang || "apex";
    const filename = opts.file || "";
    const highlighted = PD.highlight(codeText.replace(/^\n+/, "").replace(/\n+$/, ""), lang);
    return `
      <div class="code-block">
        <div class="code-bar">
          <span class="lang">${PD.escape(lang)}</span>
          ${filename ? `<span class="filename">${PD.escape(filename)}</span>` : ""}
          <button class="copy-btn" onclick="PD.copyCode(this)">Copy</button>
        </div>
        <pre><code>${highlighted}</code></pre>
      </div>`;
  };

  PD.copyCode = function (btn) {
    const codeEl = btn.closest(".code-block").querySelector("code");
    const text = codeEl.innerText;
    navigator.clipboard.writeText(text).then(() => {
      btn.textContent = "Copied!";
      setTimeout(() => (btn.textContent = "Copy"), 1500);
    });
  };

  PD.inline = function (s) {
    return `<code class="inline-code">${PD.escape(s)}</code>`;
  };

  // -------- Section block --------
  PD.section = function (title, html, tone = "") {
    return `<section class="section ${tone ? "tone-" + tone : ""}">
      <h2>${PD.escape(title)}</h2>
      ${html}
    </section>`;
  };

  // -------- Callouts --------
  PD.callout = function (kind, title, html) {
    const icons = {
      info: "ℹ️", tip: "💡", warn: "⚠️", danger: "🛑",
      exam: "🎓", usecase: "🧭"
    };
    return `<div class="callout ${kind}">
      <strong><span class="ico">${icons[kind] || "ℹ️"}</span>${PD.escape(title)}</strong>
      <div>${html}</div>
    </div>`;
  };

  // -------- Click flow (sequential UI steps) --------
  PD.clickFlow = function (steps) {
    const items = steps.map((s, i) => `
      <div class="click-step">
        <span class="num">${i + 1}</span>
        <span class="label">${PD.escape(s.label)}</span>
        ${s.detail ? `<div class="detail">${PD.escape(s.detail)}</div>` : ""}
      </div>`).join("");
    return `<div class="click-flow">${items}</div>`;
  };

  // -------- Concept tile grid --------
  PD.concepts = function (tiles) {
    const t = tiles.map((c, i) => {
      const palette = ["#0176d3", "#6f42c1", "#2e844a", "#ff9a3c", "#16325c", "#ba0517"];
      const accent = c.accent || palette[i % palette.length];
      return `<div class="concept-tile" style="--accent:${accent}">
        <h4>${PD.escape(c.title)}</h4>
        <p>${c.desc}</p>
      </div>`;
    }).join("");
    return `<div class="concept-grid">${t}</div>`;
  };

  // -------- Data table --------
  PD.table = function (headers, rows) {
    const head = headers.map(h => `<th>${h}</th>`).join("");
    const body = rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("");
    return `<table class="data-table">
      <thead><tr>${head}</tr></thead>
      <tbody>${body}</tbody>
    </table>`;
  };

  // -------- Quiz --------
  PD.quiz = function (question, options, correctIndex, explain) {
    const id = "q" + Math.random().toString(36).slice(2, 8);
    const opts = options.map((o, i) =>
      `<button class="quiz-option" onclick="PD.answerQuiz(this, ${i}, ${correctIndex}, '${id}')">${PD.escape(o)}</button>`
    ).join("");
    return `<div class="quiz-card" id="${id}">
      <div class="quiz-q">🎯 ${PD.escape(question)}</div>
      <div class="quiz-options">${opts}</div>
      <div class="quiz-explain">${explain}</div>
    </div>`;
  };
  PD.answerQuiz = function (btn, picked, correct, cardId) {
    const card = document.getElementById(cardId);
    card.classList.add("answered");
    [...card.querySelectorAll(".quiz-option")].forEach((b, i) => {
      b.disabled = true;
      if (i === correct) b.classList.add("correct");
      else if (i === picked) b.classList.add("wrong");
    });
  };

  // -------- SVG flow diagram --------
  // Nodes: { id, label, x, y, w, h, kind: 'start'|'end'|'decision'|null }
  // Edges: { from, to, label?, animated? }
  PD.flowDiagram = function (nodes, edges, opts = {}) {
    const width = opts.width || 720;
    const height = opts.height || 320;
    const nodeMap = {};
    nodes.forEach(n => (nodeMap[n.id] = n));

    const nodeSvg = nodes.map(n => {
      const w = n.w || 140, h = n.h || 50;
      const x = n.x - w / 2, y = n.y - h / 2;
      let shape;
      if (n.kind === "decision") {
        const cx = n.x, cy = n.y;
        const pts = [
          [cx, cy - h / 2],
          [cx + w / 2, cy],
          [cx, cy + h / 2],
          [cx - w / 2, cy]
        ].map(p => p.join(",")).join(" ");
        shape = `<polygon class="flow-node decision" points="${pts}" />`;
      } else if (n.kind === "start" || n.kind === "end") {
        shape = `<rect class="flow-node ${n.kind}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" ry="${h / 2}" />`;
      } else {
        shape = `<rect class="flow-node" x="${x}" y="${y}" width="${w}" height="${h}" rx="8" ry="8" />`;
      }
      return `${shape}<text class="flow-text" x="${n.x}" y="${n.y + 4}">${PD.escape(n.label)}</text>`;
    }).join("");

    const edgeSvg = edges.map(e => {
      const a = nodeMap[e.from], b = nodeMap[e.to];
      if (!a || !b) return "";
      // simple straight or right-angle path
      const dx = b.x - a.x, dy = b.y - a.y;
      let d;
      if (Math.abs(dy) > Math.abs(dx)) {
        // mostly vertical
        const startY = a.y + (dy > 0 ? (a.h || 50) / 2 : -(a.h || 50) / 2);
        const endY = b.y + (dy > 0 ? -(b.h || 50) / 2 : (b.h || 50) / 2);
        d = `M ${a.x} ${startY} L ${b.x} ${endY}`;
      } else {
        const startX = a.x + (dx > 0 ? (a.w || 140) / 2 : -(a.w || 140) / 2);
        const endX = b.x + (dx > 0 ? -(b.w || 140) / 2 : (b.w || 140) / 2);
        d = `M ${startX} ${a.y} L ${endX} ${b.y}`;
      }
      const labelSvg = e.label
        ? `<text class="flow-edge-label" x="${(a.x + b.x) / 2}" y="${(a.y + b.y) / 2 - 6}">${PD.escape(e.label)}</text>`
        : "";
      return `<path class="flow-edge ${e.animated ? "animated" : ""}" d="${d}" />${labelSvg}`;
    }).join("");

    return `<div class="flow-diagram">
      <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}">
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="8" refY="4" orient="auto">
            <path d="M0,0 L0,8 L8,4 z" fill="#5a6a85" />
          </marker>
        </defs>
        ${edgeSvg}
        ${nodeSvg}
      </svg>
    </div>`;
  };

  // -------- Two-column split --------
  PD.split = function (left, right) {
    return `<div class="split"><div>${left}</div><div>${right}</div></div>`;
  };

  // -------- List builders --------
  PD.ul = function (items) {
    return `<ul>${items.map(i => `<li>${i}</li>`).join("")}</ul>`;
  };
  PD.ol = function (items) {
    return `<ol>${items.map(i => `<li>${i}</li>`).join("")}</ol>`;
  };

  // Expose
  window.PD = PD;
})();
