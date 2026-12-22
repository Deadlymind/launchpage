import { t } from "@/i18n";

// Serialize only trusted dictionary strings and keep the inline script boundary intact.
function literal(key: string) {
  return JSON.stringify(t(key)).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

/**
 * Vanilla JS shipped with every exported page. No dependencies, ES5-compatible,
 * so countdowns and signup forms keep working wherever the page is deployed.
 */
export function runtimeJs() {
  return `/* LaunchPage runtime — countdown, signup form, footer year. */
(function () {
  "use strict";
  var sim = window.__LP_SIM__ || null;
  var isPreview = !!window.__LP_PREVIEW__;
  var t0 = Date.now();
  function now() { return sim ? sim.start + (Date.now() - t0) : Date.now(); }
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function each(list, fn) { for (var i = 0; i < list.length; i++) fn(list[i]); }

  each(document.querySelectorAll("[data-lp-year]"), function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  function initCountdown(el) {
    var target = Date.parse(el.getAttribute("data-target"));
    if (isNaN(target)) return;
    var mode = el.getAttribute("data-expire") || "message";
    var redirect = el.getAttribute("data-redirect") || "";
    var units = {};
    each(el.querySelectorAll("[data-unit]"), function (n) { units[n.getAttribute("data-unit")] = n; });
    var showSeconds = !!units.seconds;
    var timer = null;
    var finished = false;

    function set(node, value) { if (node && node.textContent !== value) node.textContent = value; }

    function finish() {
      finished = true;
      if (timer) clearInterval(timer);
      el.classList.add("is-expired");
      set(units.days, "00"); set(units.hours, "00"); set(units.minutes, "00"); set(units.seconds, "00");
      if (mode === "hide") {
        el.hidden = true;
        // A side card that held only the countdown would stay on the page, empty.
        var box = el.parentNode;
        if (box && box.classList && box.classList.contains("lp-aside")) {
          var left = 0;
          each(box.children, function (c) { if (!c.hidden) left++; });
          if (!left) box.hidden = true;
        }
        return;
      }
      if (mode === "redirect" && redirect) {
        if (isPreview) {
          var note = el.querySelector(".lp-cd-expired");
          if (note) { note.textContent = ${literal("On the published page, visitors would now be redirected to {url}.")}.replace("{url}", function () { return "\\u2066" + redirect + "\\u2069"; }); note.hidden = false; }
          return;
        }
        window.location.href = redirect;
        return;
      }
      var msg = el.querySelector(".lp-cd-expired");
      var grid = el.querySelector(".lp-cd-units");
      if (msg) msg.hidden = false;
      if (grid) grid.hidden = true;
    }

    function tick() {
      var diff = target - now();
      if (diff <= 0) { finish(); return; }
      var total = Math.floor(diff / 1000);
      var d = Math.floor(total / 86400);
      var h = Math.floor((total % 86400) / 3600);
      var m = Math.floor((total % 3600) / 60);
      var s = total % 60;
      if (!showSeconds && s > 0) {
        m += 1;
        if (m === 60) { m = 0; h += 1; }
        if (h === 24) { h = 0; d += 1; }
      }
      set(units.days, d < 100 ? pad(d) : String(d));
      set(units.hours, pad(h));
      set(units.minutes, pad(m));
      set(units.seconds, pad(s));
      el.setAttribute("data-state", "running");
    }

    tick();
    if (!finished) timer = setInterval(tick, 1000);
  }

  each(document.querySelectorAll("[data-lp-countdown]"), initCountdown);

  function initForm(form) {
    var msg = form.querySelector(".lp-form-msg");
    var btn = form.querySelector("button[type=submit]");
    var native = form.getAttribute("data-mode") === "native";
    var encoding = form.getAttribute("data-encoding") || "form";
    var successText = form.getAttribute("data-success") || ${literal("Thanks!")};
    var errorText = form.getAttribute("data-error") || ${literal("Something went wrong. Please try again.")};

    function show(text, kind) {
      if (!msg) return;
      msg.textContent = text;
      msg.className = "lp-form-msg is-" + kind;
    }

    form.addEventListener("submit", function (e) {
      var hp = form.querySelector(".lp-hp");
      var email = form.querySelector("input[type=email]");
      if (email && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email.value.trim())) {
        e.preventDefault();
        show(${literal("Please enter a valid email address.")}, "error");
        email.focus();
        return;
      }
      if (hp && hp.value) { e.preventDefault(); return; }
      if (isPreview && native) {
        e.preventDefault();
        show(${literal("On the published page, the browser would send this form to {url}.")}.replace("{url}", function () { return "\\u2066" + form.action + "\\u2069"; }), "pending");
        return;
      }
      if (native || !window.fetch) return; /* classic form post */
      e.preventDefault();

      var data = new FormData(form);
      var options = { method: "POST", headers: { Accept: "application/json" } };
      if (encoding === "json") {
        var obj = {};
        data.forEach(function (value, key) { obj[key] = value; });
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(obj);
      } else {
        var params = new URLSearchParams();
        data.forEach(function (value, key) { params.append(key, String(value)); });
        options.body = params;
      }

      if (btn) btn.disabled = true;
      form.classList.add("is-loading");
      show(${literal("Sending…")}, "pending");

      fetch(form.action, options)
        .then(function (res) {
          if (res.ok) {
            form.reset();
            form.classList.add("is-success");
            show(successText, "success");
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
          show(errorText + (isPreview ? " " + ${literal("(The endpoint could not be reached from the preview — check the URL and that it allows cross-origin requests.)")} : ""), "error");
        })
        .then(function () {
          if (btn) btn.disabled = false;
          form.classList.remove("is-loading");
        });
    });
  }

  each(document.querySelectorAll("form[data-lp-form]"), initForm);
})();
`;
}

/** Extra script injected only into the builder preview. */
export const PREVIEW_JS = `(function () {
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (href.charAt(0) === "#" || a.target === "_blank") return;
    e.preventDefault();
  });
})();`;
