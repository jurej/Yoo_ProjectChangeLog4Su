// Ruby <-> JS bridge + shared helpers for SketchUp HtmlDialog (Precision CAD UI).
//
// Ruby side registers callbacks via Helpers.html_dialog(callbacks: { ... })
// which exposes window.sketchup.<name>(reqId, jsonStr).
// JS calls back via callRuby(action, payload) -> Promise, resolved or rejected
// by Ruby calling window.__rubyReply(reqId, ok, data).
//
// Browser dev loop: when window.sketchup is missing, callRuby resolves { dev: true }.

"use strict";

(function () {
  var pref = "system"; // "light" | "dark" | "system"
  function resolveTheme(m) {
    if (m === "system") {
      return window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    }
    return m;
  }
  window.__cadSetTheme = function (m) {
    document.documentElement.setAttribute("data-theme", resolveTheme(m || pref));
  };
  window.__cadSetTheme(pref);
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq && mq.addEventListener) {
      mq.addEventListener("change", function () {
        window.__cadSetTheme(pref);
      });
    }
  }
})();

let _reqId = 0;
const _pending = new Map();

function callRuby(action, payload = {}) {
  return new Promise((resolve, reject) => {
    if (!window.sketchup || typeof window.sketchup[action] !== "function") {
      console.warn("[dev] window.sketchup." + action + " is not available - mocked response");
      resolve({ dev: true });
      return;
    }
    const reqId = ++_reqId;
    _pending.set(reqId, { resolve, reject });
    window.sketchup[action](reqId, JSON.stringify(payload));
  });
}

window.__rubyReply = function (reqId, ok, payload) {
  const entry = _pending.get(reqId);
  if (!entry) return;
  _pending.delete(reqId);
  if (ok) entry.resolve(payload);
  else entry.reject(new Error((payload && payload.message) || "Ruby error"));
};

function showResult(containerId, kind, message) {
  const box = document.getElementById(containerId);
  if (!box) return;
  const banner = document.createElement("div");
  banner.className = "cad-status-msg cad-status-msg--" + kind;
  banner.textContent = message;
  box.hidden = false;
  box.replaceChildren(banner);
}
