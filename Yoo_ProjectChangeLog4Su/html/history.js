// History viewer wiring - Precision CAD UI + bridge.js.

"use strict";

let allRows = [];

function renderRows(rows) {
  const tbody = document.getElementById("log-tbody");
  const tableWrap = document.getElementById("table-wrap");
  const emptyState = document.getElementById("empty-state");
  const countBadge = document.getElementById("entry-count");

  const label = rows.length === 1 ? "1 entry" : rows.length + " entries";
  countBadge.textContent = label;

  if (rows.length === 0) {
    tableWrap.hidden = true;
    const msg =
      allRows.length === 0
        ? "No history entries yet. Save the model to create the first entry."
        : "No history entries match your filter.";
    showResult("empty-state", "info", msg);
    tbody.replaceChildren();
    return;
  }

  emptyState.hidden = true;
  tableWrap.hidden = false;

  const frag = document.createDocumentFragment();
  rows.forEach((row) => {
    const tr = document.createElement("tr");

    const tdTime = document.createElement("td");
    tdTime.className = "meta-cell time-cell";
    tdTime.textContent = row.timestamp || "";

    const tdUser = document.createElement("td");
    tdUser.className = "meta-cell";
    tdUser.textContent = row.user || "";

    const tdMsg = document.createElement("td");
    tdMsg.className = "msg-cell";
    tdMsg.textContent = row.message || "";

    tr.appendChild(tdTime);
    tr.appendChild(tdUser);
    tr.appendChild(tdMsg);
    frag.appendChild(tr);
  });

  tbody.replaceChildren(frag);
}

function applyFilter() {
  const query = document.getElementById("filter-input").value.trim().toLowerCase();
  if (!query) {
    renderRows(allRows);
    return;
  }
  const filtered = allRows.filter((r) => {
    return (
      (r.timestamp || "").toLowerCase().includes(query) ||
      (r.user || "").toLowerCase().includes(query) ||
      (r.message || "").toLowerCase().includes(query)
    );
  });
  renderRows(filtered);
}

async function init() {
  const autoPromptsEl = document.getElementById("enable_auto_prompts");
  const filterEl = document.getElementById("filter-input");

  try {
    const res = await callRuby("history_ready", {});
    if (res && res.dev) {
      allRows = [
        {
          timestamp: "2026-11-24 09:15:23",
          user: "DevUser",
          message: "- Sample entry\n- Second line",
        },
        {
          timestamp: "2026-11-23 15:20:33",
          user: "DevUser",
          message: "- Earlier sample entry",
        },
      ];
      renderRows(allRows);
    } else if (res) {
      const titleEl = document.getElementById("history-title");
      titleEl.textContent = res.fileName
        ? "Project history (" + res.fileName + ")"
        : "Project history";
      autoPromptsEl.checked = Boolean(res.autoPrompts);
      allRows = Array.isArray(res.rows) ? res.rows : [];
      renderRows(allRows);
    }
  } catch (e) {
    document.getElementById("table-wrap").hidden = true;
    showResult("empty-state", "error", e.message);
  }

  autoPromptsEl.addEventListener("change", () => {
    callRuby("update_auto_prompts", { enabled: autoPromptsEl.checked });
  });

  filterEl.addEventListener("input", applyFilter);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") callRuby("cancel", {});
  });
}

document.addEventListener("DOMContentLoaded", init);
