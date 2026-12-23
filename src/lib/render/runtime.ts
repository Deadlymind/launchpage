// The script that goes with a page: plain JavaScript without any library, so
// that the page keeps working wherever it is put. It holds only what the page needs.
import { t } from "@/i18n";

// Only texts of this app, and safe inside a script tag.
const literal = (key: string) => JSON.stringify(t(key)).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

export interface RuntimeNeeds {
  countdown: boolean;
  form: boolean;
  year: boolean;
  /** In the app: the clock can be moved, and the page never leads away from itself. A form that answers on the page can be tried out. */
  preview: boolean;
}

const countdown = (preview: boolean) => `
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function now() { ${preview ? "var sim = window.__LP_SIM__; return sim ? sim.start + (Date.now() - sim.at) : Date.now();" : "return Date.now();"} }

  function initCountdown(el) {
    clearInterval(el.__lp);
    var target = Date.parse(el.getAttribute("data-target"));
    if (isNaN(target)) return;
    var mode = el.getAttribute("data-expire") || "message";
    var redirect = el.getAttribute("data-redirect") || "";
    var note = el.querySelector(".lp-cd-expired");
    var grid = el.querySelector(".lp-cd-units");
    var flips = / lp-cd-flip/.test(el.className);
    var units = {};
    each(el.querySelectorAll("[data-unit]"), function (n) { units[n.getAttribute("data-unit")] = n; });
    var finished = false;

    function set(node, value) {
      if (!node || node.textContent === value) return;
      node.textContent = value;
      if (flips) { node.classList.remove("is-new"); void node.offsetWidth; node.classList.add("is-new"); }
    }

    function finish() {
      finished = true;
      clearInterval(el.__lp);
      set(units.days, "00"); set(units.hours, "00"); set(units.minutes, "00"); set(units.seconds, "00");
      if (mode === "hide") {
        el.hidden = true;
        /* A side panel that held only the countdown would stay behind, empty. */
        var box = el.parentNode;
        if (box && box.classList && box.classList.contains("lp-aside")) {
          var left = 0;
          each(box.children, function (c) { if (!c.hidden) left++; });
          if (!left) box.hidden = true;
        }
        return;
      }
      if (mode === "redirect" && redirect) {
        ${
          preview
            ? `if (note) { note.textContent = ${literal("On the published page, visitors would now be redirected to {url}.")}.replace("{url}", function () { return "\\u2066" + redirect + "\\u2069"; }); note.hidden = false; }
        return;`
            : `window.location.href = redirect;
        return;`
        }
      }
      if (note) note.hidden = false;
      if (grid) grid.hidden = true;
    }

    function tick() {
      var diff = target - now();
      if (diff <= 0) { finish(); return; }
      var total = Math.floor(diff / 1000);
      /* Without seconds the last minute reads 1, not 0. */
      if (!units.seconds) total = Math.ceil(total / 60) * 60;
      set(units.days, pad(Math.floor(total / 86400)));
      set(units.hours, pad(Math.floor((total % 86400) / 3600)));
      set(units.minutes, pad(Math.floor((total % 3600) / 60)));
      set(units.seconds, pad(total % 60));
    }
${
  preview
    ? `
    /* The clock may have been turned back since the end was shown. */
    el.hidden = false;
    if (note) note.hidden = true;
    if (grid) grid.hidden = false;
    if (el.parentNode) el.parentNode.hidden = false;
`
    : ""
}
    tick();
    if (!finished) el.__lp = setInterval(tick, 1000);
  }`;

const form = (preview: boolean) => `
  function initForm(form) {
    if (form.__lp) return;
    form.__lp = true;
    var msg = form.querySelector(".lp-form-msg");
    var btn = form.querySelector("button[type=submit]");
    var sending = false;

    function show(text, kind) {
      if (!msg) return;
      msg.textContent = text;
      msg.className = "lp-form-msg is-" + kind;
    }

    form.addEventListener("submit", function (e) {
      var native = form.getAttribute("data-mode") === "native";
      var hp = form.querySelector(".lp-hp");
      var email = form.querySelector("input[type=email]");
      if (sending) { e.preventDefault(); return; }
      if (email && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email.value.trim())) {
        e.preventDefault();
        show(${literal("Please enter a valid email address.")}, "error");
        email.focus();
        return;
      }
      if (hp && hp.value) { e.preventDefault(); return; }
      ${
        preview
          ? `if (native) {
        e.preventDefault();
        show(${literal("On the published page, the browser would send this form to {url}.")}.replace("{url}", function () { return "\\u2066" + form.action + "\\u2069"; }), "pending");
        return;
      }`
          : ""
      }
      if (native || !window.fetch) return; /* a classic form post */
      e.preventDefault();

      var data = new FormData(form);
      var options = { method: "POST", headers: { Accept: "application/json" } };
      if (form.getAttribute("data-encoding") === "json") {
        var obj = {};
        data.forEach(function (value, key) { obj[key] = value; });
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(obj);
      } else {
        var params = new URLSearchParams();
        data.forEach(function (value, key) { params.append(key, String(value)); });
        options.body = params;
      }

      var errorText = form.getAttribute("data-error") || ${literal("Something went wrong. Please try again.")};
      sending = true;
      form.classList.add("is-loading");
      show(${literal("Sending…")}, "pending");

      fetch(form.action, options)
        .then(function (res) {
          if (res.ok) {
            form.reset();
            show(form.getAttribute("data-success") || ${literal("Thanks!")}, "success");
            return;
          }
          return res.json().then(
            function (body) {
              var detail = body && (body.error || (body.errors && body.errors[0] && body.errors[0].message));
              show(detail ? String(detail) : errorText, "error");
            },
            function () { show(errorText, "error"); }
          );
        })
        .catch(function () {
          show(errorText${preview ? ` + " " + ${literal("(The address could not be reached from here. Check it, and that it accepts requests from other sites.)")}` : ""}, "error");
        })
        .then(function () {
          sending = false;
          if (btn) btn.disabled = false;
          form.classList.remove("is-loading");
        });
    });
  }`;

export function runtimeJs(needs: RuntimeNeeds): string {
  if (!needs.countdown && !needs.form && !needs.year) return "";
  return `/* LaunchPage */
(function () {
  "use strict";
  function each(list, fn) { for (var i = 0; i < list.length; i++) fn(list[i]); }
${needs.countdown ? countdown(needs.preview) : ""}${needs.form ? form(needs.preview) : ""}

  function start() {${needs.year ? '\n    each(document.querySelectorAll("[data-lp-year]"), function (el) { el.textContent = String(new Date().getFullYear()); });' : ""}${needs.countdown ? '\n    each(document.querySelectorAll("[data-lp-countdown]"), initCountdown);' : ""}${needs.form ? '\n    each(document.querySelectorAll("form[data-lp-form]"), initForm);' : ""}
  }
  start();${needs.preview ? "\n  window.__LP_START__ = start;" : ""}
})();
`;
}
