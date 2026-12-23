// The script inside the page while it is being edited. The frame has no access
// to this site: it says what was clicked or typed, and is told how the page
// looks now. Changes are worked into the page that is there, so that the scroll
// position, an open answer and the text cursor stay where they are.

/** From the frame to the workspace. */
export type FromFrame =
  | { type: "ready" }
  | { type: "select"; part: string | null }
  | { type: "words"; path: string; value: string }
  | { type: "done" }
  | { type: "key"; key: string; shift: boolean; mod: boolean; alt: boolean };

/** From the workspace to the frame. */
export type ToFrame =
  /** Rules and fonts only when they have changed. */
  | { type: "patch"; css: string | null; fonts: string | null; html: string; lang: string; dir: string }
  /** How much of the frame lies under a sheet, in its own pixels. */
  | { type: "room"; hidden: number }
  | { type: "time"; start: number | null }
  | { type: "show"; part: string | null; scroll: boolean };

export const EDIT_CSS = `.lp-edit-box{position:absolute;z-index:2147483000;pointer-events:none;outline:3px solid #ff5a1f;box-shadow:0 0 0 5px #1f0b04;outline-offset:0}
.lp-edit-box.is-hover{outline-width:2px;box-shadow:none;outline-style:dashed}
[data-part]{cursor:pointer}
[data-words]{cursor:text}
[contenteditable]{outline:0!important;white-space:pre-wrap;cursor:text;min-width:.5em}
.lp-reveal>*{animation:none!important}`;

export const editJs = (token: string): string => `(function () {
  "use strict";
  var token = ${JSON.stringify(token)};
  var selected = null, editing = null, hovered = null, hidden = 0;
  function send(message) { message.token = token; window.parent.postMessage(message, "*"); }
  function each(list, fn) { for (var i = 0; i < list.length; i++) fn(list[i], i); }

  /* Frames around the selected part and the one under the pointer */
  var chosenBoxes = [], hoverBoxes = [];
  function partsOf(id) { return id ? document.querySelectorAll('[data-part="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]') : []; }
  /* The tails of large letters hang out of their line */
  function outline(one) {
    var r = one.getBoundingClientRect(), type = getComputedStyle(one.querySelector(".lp-headline") || one);
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom + (Math.max(0, parseFloat(type.fontSize) * 1.15 - parseFloat(type.lineHeight)) / 2 || 0), empty: !r.width && !r.height };
  }
  function join(one, other) { return { left: Math.min(one.left, other.left), top: Math.min(one.top, other.top), right: Math.max(one.right, other.right), bottom: Math.max(one.bottom, other.bottom) }; }
  /* One frame for all that stands together, others for what stands elsewhere */
  function place(boxes, look, list) {
    var groups = [];
    each(list, function (one) {
      var next = outline(one), i, known;
      if (next.empty) return;
      for (i = 0; i < groups.length; i++) {
        known = groups[i];
        if (known.parent === one.parentNode || (next.top - known.bottom < 32 && known.top - next.bottom < 32 && Math.min(next.right, known.right) > Math.max(next.left, known.left))) {
          groups[i] = join(known, next);
          groups[i].parent = one.parentNode;
          return;
        }
      }
      next.parent = one.parentNode;
      groups.push(next);
    });
    /* Where the page begins: beside the scroll bar when it is written from right to left */
    var sheet = document.documentElement.getBoundingClientRect();
    each(groups, function (group, at) {
      var el = boxes[at];
      if (!el) { el = boxes[at] = document.createElement("div"); el.className = "lp-edit-box" + look; document.body.appendChild(el); }
      el.hidden = false;
      var x = Math.max(6, group.left - sheet.left - 8);
      el.style.left = x + "px";
      el.style.top = Math.max(6, group.top - sheet.top - 8) + "px";
      el.style.width = Math.min(document.documentElement.clientWidth - 6, group.right - sheet.left + 8) - x + "px";
      el.style.height = group.bottom - group.top + 16 + "px";
    });
    for (var i = groups.length; i < boxes.length; i++) boxes[i].hidden = true;
  }
  function frames() {
    place(chosenBoxes, "", partsOf(selected));
    place(hoverBoxes, " is-hover", hovered && hovered !== selected ? partsOf(hovered) : []);
  }
  window.addEventListener("resize", frames);
  if (window.ResizeObserver) new ResizeObserver(frames).observe(document.body);
  if (document.fonts) document.fonts.addEventListener("loadingdone", frames);
  document.addEventListener("toggle", frames, true);

  /* Typing on the page */
  function edit(el) {
    if (editing === el) return;
    stop();
    editing = el;
    if (el.hasAttribute("data-raw")) el.textContent = el.getAttribute("data-raw");
    el.setAttribute("contenteditable", "plaintext-only");
    if (el.contentEditable !== "plaintext-only") el.setAttribute("contenteditable", "true");
    el.setAttribute("spellcheck", "false");
    el.focus();
    var range = document.createRange();
    range.selectNodeContents(el);
    var marked = window.getSelection();
    marked.removeAllRanges();
    marked.addRange(range);
    frames();
  }
  function stop() {
    if (!editing) return;
    var el = editing;
    editing = null;
    el.removeAttribute("contenteditable");
    el.removeAttribute("spellcheck");
    window.getSelection().removeAllRanges();
    send({ type: "done" });
  }
  document.addEventListener("input", function (e) {
    if (editing && e.target === editing) { send({ type: "words", path: editing.getAttribute("data-words"), value: editing.innerText.replace(/\\u00a0/g, " ").replace(/\\n$/, "") }); frames(); }
  });
  document.addEventListener("paste", function (e) {
    if (!editing) return;
    e.preventDefault();
    document.execCommand("insertText", false, (e.clipboardData || { getData: function () { return ""; } }).getData("text/plain"));
  });
  document.addEventListener("focusout", function (e) { if (e.target === editing) stop(); });

  function partAt(node) { var el = node && node.closest ? node.closest("[data-part]") : null; return el ? el.getAttribute("data-part") : null; }
  document.addEventListener("click", function (e) {
    var target = e.target;
    var link = target.closest && target.closest("a,button");
    if (link) e.preventDefault();
    if (editing && editing.contains(target)) return;
    var part = partAt(target);
    var words = target.closest && target.closest("[data-words]");
    if (words && part === selected && !target.closest("summary")) { edit(words); return; }
    stop();
    selected = part;
    frames();
    send({ type: "select", part: part });
  });
  document.addEventListener("dblclick", function (e) {
    var words = e.target.closest && e.target.closest("[data-words]");
    if (words) edit(words);
  });
  document.addEventListener("submit", function (e) { e.preventDefault(); e.stopImmediatePropagation(); }, true);
  document.addEventListener("pointermove", function (e) {
    var part = e.pointerType === "touch" ? null : partAt(e.target);
    if (part !== hovered) { hovered = part; frames(); }
  });
  document.documentElement.addEventListener("pointerleave", function () { hovered = null; frames(); });
  document.addEventListener("keydown", function (e) {
    if (editing) {
      var many = /(description|text|headline|statusMessage)$/.test(editing.getAttribute("data-words"));
      if (e.key === "Escape" || (e.key === "Enter" && (!many || !e.shiftKey && /headline$/.test(editing.getAttribute("data-words"))))) { e.preventDefault(); stop(); return; }
      /* A space would press the button that the words stand on. */
      if (e.key === " " && editing.closest("button,summary")) { e.preventDefault(); document.execCommand("insertText", false, " "); }
      if (!((e.ctrlKey || e.metaKey) && /^[zys]$/i.test(e.key))) return;
      e.preventDefault();
      stop();
    }
    var moves = e.altKey && /^Arrow(Up|Down)$/.test(e.key);
    if (e.ctrlKey || e.metaKey || moves || /^(Escape|Delete|Backspace|\\?)$/.test(e.key)) {
      if (moves || (e.ctrlKey || e.metaKey) && /^[zysko]$/i.test(e.key)) e.preventDefault();
      send({ type: "key", key: e.key, shift: e.shiftKey, mod: e.ctrlKey || e.metaKey, alt: e.altKey });
    }
  });

  /* Working a new version into the page */
  function alike(a, b) { return a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || (a.getAttribute("data-part") || a.getAttribute("data-words")) === (b.getAttribute("data-part") || b.getAttribute("data-words"))); }
  function work(from, to) {
    if (from === editing) return;
    if (from.nodeType !== 1) { if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue; return; }
    each([].slice.call(to.attributes), function (one) { if (from.getAttribute(one.name) !== one.value) from.setAttribute(one.name, one.value); });
    each([].slice.call(from.attributes), function (one) { if (!to.hasAttribute(one.name) && !(one.name === "open" && from.nodeName === "DETAILS")) from.removeAttribute(one.name); });
    var a = from.firstChild, b = to.firstChild;
    while (b) {
      var after = b.nextSibling;
      if (a && alike(a, b)) { var next = a.nextSibling; work(a, b); a = next; }
      else {
        var later = a && a.nextSibling;
        while (later && !alike(later, b)) later = later.nextSibling;
        if (later && b.nodeType === 1) { from.insertBefore(later, a); work(later, b); }
        else from.insertBefore(b, a || null);
      }
      b = after;
    }
    while (a) { var gone = a; a = a.nextSibling; if (!gone.contains(editing)) from.removeChild(gone); }
  }

  /* A part that was asked for before it was on the page, such as a new section */
  var awaited = null;
  /* Brings a part into the piece of the window that nothing lies over */
  function reveal(el) {
    var r = el.getBoundingClientRect(), room = window.innerHeight - hidden, gap = Math.max(16, (room - r.height) / 2);
    if (r.top >= 0 && r.bottom <= room) return;
    window.scrollTo({ top: Math.max(0, window.scrollY + r.top - gap), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  window.addEventListener("message", function (e) {
    if (e.source !== window.parent || !e.data || e.data.token !== token) return;
    var message = e.data;
    if (message.type === "patch") {
      var css = document.getElementById("lp-css");
      if (message.css !== null) css.textContent = message.css;
      if (message.fonts !== null) document.getElementById("lp-fonts").textContent = message.fonts;
      document.documentElement.lang = message.lang;
      document.documentElement.dir = message.dir;
      var fresh = document.createElement("template");
      fresh.innerHTML = message.html;
      each([".lp-bg", ".lp-page"], function (name) { var now = document.querySelector(name), next = fresh.content.querySelector(name); if (now && next) work(now, next); });
      if (window.__LP_START__) window.__LP_START__();
      var late = awaited && partsOf(awaited)[0];
      if (late) { awaited = null; reveal(late); }
      frames();
    } else if (message.type === "time") {
      window.__LP_SIM__ = message.start === null ? null : { start: message.start, at: Date.now() };
      if (window.__LP_START__) window.__LP_START__();
    } else if (message.type === "show") {
      if (message.part !== selected) stop();
      selected = message.part;
      var first = partsOf(selected)[0];
      awaited = first ? null : selected;
      if (first && message.scroll) reveal(first);
      frames();
    } else if (message.type === "room") {
      hidden = message.hidden;
      document.body.style.paddingBottom = hidden ? hidden + "px" : "";
      var shown = partsOf(selected)[0];
      if (shown && hidden) reveal(shown);
      frames();
    }
  });
  send({ type: "ready" });
})();`;
