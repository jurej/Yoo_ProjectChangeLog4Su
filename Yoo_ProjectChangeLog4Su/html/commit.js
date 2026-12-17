// Commit dialog wiring - Precision CAD UI + bridge.js.

"use strict";

const state = {
  message: "",
  pushToMaster: false,
  masterPath: "",
};

async function submitCommit(msgEl, pushEl, masterInput) {
  const submitBtn = document.getElementById("btn-submit");
  submitBtn.disabled = true;

  try {
    const res = await callRuby("submit_log", {
      message: msgEl.value,
      pushToMaster: pushEl.checked,
      masterPath: masterInput.value,
    });
    if (res && res.success === false) {
      showResult("result", "error", res.message || "Push to master failed.");
      submitBtn.disabled = false;
      return;
    }
    showResult("result", "success", (res && res.message) || "Changes logged.");
    setTimeout(() => callRuby("cancel", {}), 900);
  } catch (err) {
    showResult("result", "error", err.message);
    submitBtn.disabled = false;
  }
}

async function init() {
  const msgEl = document.getElementById("msg");
  const pushEl = document.getElementById("push_to_master");
  const masterInput = document.getElementById("master_path");

  try {
    const res = await callRuby("commit_ready", {});
    if (res && !res.dev) {
      state.masterPath = res.masterPath || "";
      state.pushToMaster = Boolean(res.pushToMaster);
      masterInput.value = state.masterPath;
      pushEl.checked = state.pushToMaster;
    }
  } catch (e) {
    // Keep defaults when bridge is unavailable.
  }

  msgEl.addEventListener("input", () => {
    state.message = msgEl.value;
  });
  masterInput.addEventListener("input", () => {
    state.masterPath = masterInput.value;
  });
  pushEl.addEventListener("change", () => {
    state.pushToMaster = pushEl.checked;
  });

  document.getElementById("btn-browse").addEventListener("click", async () => {
    try {
      const res = await callRuby("browse_master", {});
      if (res && res.path) {
        state.masterPath = res.path;
        masterInput.value = res.path;
      }
    } catch (e) {
      // User cancelled save panel.
    }
  });

  document.getElementById("btn-settings").addEventListener("click", () => {
    callRuby("open_settings", {});
  });

  document.getElementById("btn-cancel").addEventListener("click", () => {
    callRuby("cancel", {});
  });

  document.getElementById("btn-submit").addEventListener("click", () => {
    submitCommit(msgEl, pushEl, masterInput);
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      submitCommit(msgEl, pushEl, masterInput);
    } else if (e.key === "Escape") {
      callRuby("cancel", {});
    }
  });

  msgEl.focus();
}

document.addEventListener("DOMContentLoaded", init);
