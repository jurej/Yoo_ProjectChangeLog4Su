// Settings dialog wiring - Precision CAD UI + bridge.js.

"use strict";

const state = {
  masterPath: "",
  enableAutoPrompts: false,
  skipThresholdMinutes: 5,
};

async function init() {
  if (window.customElements && customElements.whenDefined) {
    await customElements.whenDefined("cad-number-input");
  }

  const masterInput = document.getElementById("master_path");
  const autoPromptsEl = document.getElementById("enable_auto_prompts");
  const thresholdEl = document.getElementById("skip_threshold_minutes");

  try {
    const res = await callRuby("settings_ready", {});
    if (res && !res.dev) {
      state.masterPath = res.masterPath || "";
      state.enableAutoPrompts = Boolean(res.enableAutoPrompts);
      state.skipThresholdMinutes = Number(res.skipThresholdMinutes);
      if (isNaN(state.skipThresholdMinutes)) state.skipThresholdMinutes = 5;

      masterInput.value = state.masterPath;
      autoPromptsEl.checked = state.enableAutoPrompts;
      thresholdEl.valueAsNumber = state.skipThresholdMinutes;
    }
  } catch (e) {
    // Keep defaults when bridge is unavailable.
  }

  masterInput.addEventListener("input", () => {
    state.masterPath = masterInput.value;
  });

  autoPromptsEl.addEventListener("change", () => {
    state.enableAutoPrompts = autoPromptsEl.checked;
  });

  const syncThreshold = () => {
    const val = Number(thresholdEl.valueAsNumber);
    if (!isNaN(val)) state.skipThresholdMinutes = val;
  };
  thresholdEl.addEventListener("input", syncThreshold);
  thresholdEl.addEventListener("change", syncThreshold);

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

  document.getElementById("btn-cancel").addEventListener("click", () => {
    callRuby("cancel", {});
  });

  document.getElementById("btn-save").addEventListener("click", async () => {
    let threshold = Number(thresholdEl.valueAsNumber);
    if (isNaN(threshold) || threshold < 0) threshold = 5;
    threshold = Math.max(0, Math.min(60, Math.round(threshold)));

    try {
      const res = await callRuby("save_settings", {
        masterPath: masterInput.value,
        enableAutoPrompts: autoPromptsEl.checked,
        skipThresholdMinutes: threshold,
      });
      if (res && res.success === false) {
        showResult("result", "error", res.message || "Settings could not be saved.");
        return;
      }
      showResult("result", "success", "Settings saved.");
      setTimeout(() => callRuby("cancel", {}), 900);
    } catch (err) {
      showResult("result", "error", err.message);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") callRuby("cancel", {});
  });
}

document.addEventListener("DOMContentLoaded", init);
