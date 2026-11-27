import { SECTION_LABELS, WORD_TYPE_LABELS } from "../core/dataset.js";
import { getCardStatus, isLeechCard } from "../core/srs.js";
import { escapeHtml, ICONS, openKanjiModal, statusLabel } from "./utils.js";

const explorerFilters = {
  query: "",
};

export function renderExplorer(container, ctx) {
  const { allCards, kanjiIndex, kanjiDict = {}, state } = ctx;

  container.innerHTML = `
    <section class="explorer-view">
      <div class="page-head">
        <div>
          <span class="mono-tag">KAMUS KURIKULUM · ${allCards.length} ENTRI</span>
          <h1>Kamus Kanji</h1>
          <p class="muted">Cari berdasarkan Kanji, Hiragana, bacaan On/Kun, bab, atau arti Indonesia. Klik huruf Kanji untuk membuka seluruh kosakata terkait.</p>
        </div>
      </div>

      <div class="explorer-filters paper-panel">
        <div class="search-field">
          <span class="search-icon">${ICONS.search}</span>
          <input
            id="exp-search"
            type="search"
            class="text-input search-input"
            placeholder="Cari Kanji, hiragana, bacaan, bab, atau arti (misal: 食べ, たべ, makan, bab 6)..."
            value="${escapeHtml(explorerFilters.query)}"
          />
        </div>
      </div>

      <div id="exp-count" class="explorer-count muted"></div>
      <div id="exp-list" class="lexicon-list paper-panel"></div>
    </section>
  `;

  const listEl = container.querySelector("#exp-list");
  const countEl = container.querySelector("#exp-count");

  const renderKanjiBreakdown = (chars) => {
    if (!chars || !chars.length) return "";
    return `
      <div class="vocab-kanji-breakdown">
        ${chars
          .map((ch) => {
            const info = kanjiDict[ch];
            const onText = info?.on?.length ? info.on.join("、") : "";
            const kunText = info?.kun?.length ? info.kun.join("、") : "";
            return `
              <div class="kanji-bd-item">
                <button class="kanji-chip jp-text" data-kanji-char="${escapeHtml(ch)}" title="Lihat detail & kosakata lain dengan Kanji ${escapeHtml(ch)}">${escapeHtml(ch)}</button>
                <div class="kanji-bd-body">
                  ${info?.meaning_id ? `<span class="kanji-bd-meaning">${escapeHtml(info.meaning_id)}</span>` : ""}
                  <div class="kanji-bd-readings">
                    ${onText ? `<span class="reading-tag"><abbr>ON</abbr><span class="jp-text">${escapeHtml(onText)}</span></span>` : ""}
                    ${kunText ? `<span class="reading-tag"><abbr>KUN</abbr><span class="jp-text">${escapeHtml(kunText)}</span></span>` : ""}
                  </div>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  };

  const renderList = () => {
    const q = explorerFilters.query.trim().toLowerCase();
    const filtered = allCards.filter((c) => {
      if (!q) return true;
      const kanjiMetaHay = (c.kanji_chars || [])
        .map((ch) => {
          const info = kanjiDict[ch];
          return info ? `${info.meaning_id} ${(info.on || []).join(" ")} ${(info.kun || []).join(" ")}` : "";
        })
        .join(" ");
      const hay = `${c.kanji} ${(c.kanji_variants || []).join(" ")} ${c.reading} ${c.meaning_id} ${c.dictionary_form || ""} bab ${c.lesson} ${c.jlpt_level} ${kanjiMetaHay}`.toLowerCase();
      return hay.includes(q);
    });

    const capped = filtered.slice(0, 120);
    countEl.textContent = `Menampilkan ${capped.length} dari ${filtered.length} kosakata cocok.`;

    if (!capped.length) {
      listEl.innerHTML = `<div class="empty-card">Tidak ada kosakata yang cocok. Coba ubah kata kunci pencarian.</div>`;
      return;
    }

    listEl.innerHTML = capped
      .map((c) => {
        const st = statusLabel(getCardStatus(state.progress[c.id]));
        const isLeech = isLeechCard(state.progress[c.id]);
        return `
          <article class="vocab-row">
            <div class="vocab-head-row">
              <div class="vocab-left">
                <div class="vocab-word-line">
                  <span class="jp-text vocab-kanji">${escapeHtml(c.kanji)}</span>
                  <span class="jp-text vocab-reading">${escapeHtml(c.reading)}</span>
                </div>
                <div class="vocab-meaning">${escapeHtml(c.meaning_id)}</div>
                <div class="vocab-meta">
                  <span class="mono-tag">BAB ${String(c.lesson).padStart(2, "0")} · ${c.jlpt_level}</span>
                  <span class="meta-dot" aria-hidden="true">·</span>
                  <span>${WORD_TYPE_LABELS[c.word_type] || c.word_type}</span>
                  ${c.section !== "kotoba" ? `<span class="meta-dot" aria-hidden="true">·</span><span>${SECTION_LABELS[c.section]}</span>` : ""}
                  ${c.context_hint ? `<span class="jp-text context-inline">${escapeHtml(c.context_hint)}</span>` : ""}
                  ${c.dictionary_form ? `<span class="jp-text muted small-note">Kamus: ${escapeHtml(c.dictionary_form)}</span>` : ""}
                </div>
              </div>
              <div class="meta-inline vocab-status-col">
                <span class="status-tag ${st.cls}">${st.text}</span>
                ${isLeech ? `<span class="status-tag status-leech">Leech</span>` : ""}
              </div>
            </div>
            ${renderKanjiBreakdown(c.kanji_chars)}
          </article>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-kanji-char]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openKanjiModal(btn.dataset.kanjiChar, kanjiIndex, state.progress, kanjiDict);
      });
    });
  };

  container.querySelector("#exp-search").addEventListener("input", (e) => {
    explorerFilters.query = e.target.value;
    renderList();
  });

  renderList();
}
