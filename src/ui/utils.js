import { getCardStatus } from "../core/srs.js";

export const ICONS = {
  sun: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.8 4.8l1.6 1.6M17.6 17.6l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.8 19.2l1.6-1.6M17.6 6.4l1.6-1.6"/></svg>`,
  moon: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>`,
  flame: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.6 3.2-2.4 5-2.4 8 0 1.4 1.1 2.5 2.4 2.5 1.8 0 2.9-1.7 2.5-3.8 2 1.3 3.5 3.6 3.5 6.1A6 6 0 0 1 6 15.8C6 11.4 9.1 8 12 3Z"/></svg>`,
  arrowRight: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
  arrowLeft: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>`,
  check: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 9.5 17 19 7.5"/></svg>`,
  alert: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 21 19.5H3L12 3.5Z"/><path d="M12 10v4.2M12 17.2h.01"/></svg>`,
  pause: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/></svg>`,
  download: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4 19h16"/></svg>`,
  upload: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 19h16"/></svg>`,
  search: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>`,
  eye: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>`,
};

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 220);
  }, 2800);
}

export function statusLabel(status) {
  if (status === "mastered") return { text: "Dikuasai", cls: "status-mastered" };
  if (status === "learning") return { text: "Belajar", cls: "status-learning" };
  return { text: "Baru", cls: "status-new" };
}

export function openKanjiModal(kanjiChar, kanjiIndex, progressMap, kanjiDict = {}) {
  const backdrop = document.getElementById("modal-backdrop");
  const titleEl = document.getElementById("modal-title");
  const bodyEl = document.getElementById("modal-body");
  if (!backdrop || !titleEl || !bodyEl) return;

  const related = kanjiIndex.get(kanjiChar) || [];
  const info = kanjiDict[kanjiChar] || null;
  titleEl.textContent = `Indeks Kanji 「${kanjiChar}」`;

  const rows = related
    .map((c) => {
      const st = statusLabel(getCardStatus(progressMap[c.id]));
      return `
        <div class="kanji-related-item">
          <div class="kanji-related-main">
            <span class="jp-text kanji-related-word">${escapeHtml(c.kanji)}</span>
            <span class="jp-text kanji-related-reading">${escapeHtml(c.reading)}</span>
          </div>
          <div class="kanji-related-meta">
            <span class="kanji-related-meaning">${escapeHtml(c.meaning_id)}</span>
            <div class="meta-inline">
              <span class="mono-tag">Bab ${String(c.lesson).padStart(2, "0")} · ${c.jlpt_level}</span>
              <span class="status-tag ${st.cls}">${st.text}</span>
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  const onList = info?.on || [];
  const kunList = info?.kun || [];
  const infoHtml = info
    ? `
      <div class="kanji-meaning-head">${escapeHtml(info.meaning_id)}</div>
      <dl class="kanji-meta-dl">
        ${
          onList.length
            ? `<div class="kanji-meta-row"><dt>On'yomi</dt><dd class="jp-text">${escapeHtml(onList.join("、"))}</dd></div>`
            : ""
        }
        ${
          kunList.length
            ? `<div class="kanji-meta-row"><dt>Kun'yomi</dt><dd class="jp-text">${escapeHtml(kunList.join("、"))}</dd></div>`
            : ""
        }
      </dl>
      <div class="kanji-meta-foot muted">
        ${info.strokes ? `${info.strokes} goresan · ` : ""}Muncul di <strong>${related.length} kosakata</strong> N5 &amp; N4
      </div>
    `
    : `<p>Muncul di <strong>${related.length} kosakata</strong> pada daftar N5 &amp; N4.</p>`;

  bodyEl.innerHTML = `
    <div class="kanji-hero-box">
      <div class="masume-box masume-sm" aria-hidden="true">
        <span class="jp-display kanji-hero-char">${escapeHtml(kanjiChar)}</span>
      </div>
      <div class="kanji-hero-info">
        ${infoHtml}
      </div>
    </div>
    <div class="kanji-related-list">
      ${rows || '<p class="muted">Belum ada kosakata lain yang memakai huruf ini.</p>'}
    </div>
  `;

  backdrop.classList.remove("hidden");
}

export function closeModal() {
  const backdrop = document.getElementById("modal-backdrop");
  if (backdrop) backdrop.classList.add("hidden");
}

export function downloadTextFile(filename, content, mimeType = "application/json;charset=utf-8") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
