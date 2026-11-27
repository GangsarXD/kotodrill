import { filterCards, getLessonStats } from "../core/dataset.js";
import { buildSrsQueue, getCardStatus } from "../core/srs.js";
import { getNewCardsDoneToday } from "../core/storage.js";
import { ICONS, showToast } from "./utils.js";

const RANGE_PRESETS = {
  1: [
    { label: "01–05", from: 1, to: 5 },
    { label: "06–10", from: 6, to: 10 },
    { label: "11–15", from: 11, to: 15 },
    { label: "16–20", from: 16, to: 20 },
    { label: "21–25", from: 21, to: 25 },
  ],
  2: [
    { label: "26–30", from: 26, to: 30 },
    { label: "31–35", from: 31, to: 35 },
    { label: "36–40", from: 36, to: 40 },
    { label: "41–45", from: 41, to: 45 },
    { label: "46–50", from: 46, to: 50 },
  ],
  0: [
    { label: "JLPT N5 (1–25)", from: 1, to: 25 },
    { label: "JLPT N4 (26–50)", from: 26, to: 50 },
    { label: "Semua (1–50)", from: 1, to: 50 },
  ],
};

export function renderDeckPicker(container, ctx) {
  const { allCards, state, actions } = ctx;
  const picker = state.picker;
  const selectedSet = new Set(picker.selectedLessons || []);

  const visibleLessons =
    picker.bookTab === 1
      ? Array.from({ length: 25 }, (_, i) => i + 1)
      : picker.bookTab === 2
        ? Array.from({ length: 25 }, (_, i) => i + 26)
        : Array.from({ length: 50 }, (_, i) => i + 1);

  const matchedCards = filterCards(allCards, picker);
  const srsPreview = buildSrsQueue(matchedCards, state.progress, {
    dailyNewLimit: state.settings.dailyNewLimit,
    batchLimit: state.settings.batchLimit,
    newCardsDoneToday: getNewCardsDoneToday(state),
  });

  const sessionCount =
    picker.mode === "srs"
      ? srsPreview.queue.length
      : state.settings.batchLimit > 0
        ? Math.min(matchedCards.length, state.settings.batchLimit)
        : matchedCards.length;

  const presets = RANGE_PRESETS[picker.bookTab] || RANGE_PRESETS[1];
  const minLesson = visibleLessons[0];
  const maxLesson = visibleLessons[visibleLessons.length - 1];

  container.innerHTML = `
    <section class="picker-view">
      <div class="page-head">
        <div>
          <span class="mono-tag">DAFTAR BAB · 01–50</span>
          <h1>Latihan Kanji</h1>
          <p class="muted">Flashcard SRS, latihan bebas, pilihan ganda, atau ketik bacaan.</p>
        </div>
      </div>

      <div class="picker-layout">

        <div class="picker-main paper-panel">
          <div class="tabs-bar" role="tablist">
            <button class="tab-btn ${picker.bookTab === 1 ? "active" : ""}" data-book-tab="1" role="tab" aria-selected="${picker.bookTab === 1}">
              <span>JLPT N5</span>
              <span class="tab-sub">Bab 01–25</span>
            </button>
            <button class="tab-btn ${picker.bookTab === 2 ? "active" : ""}" data-book-tab="2" role="tab" aria-selected="${picker.bookTab === 2}">
              <span>JLPT N4</span>
              <span class="tab-sub">Bab 26–50</span>
            </button>
            <button class="tab-btn ${picker.bookTab === 0 ? "active" : ""}" data-book-tab="0" role="tab" aria-selected="${picker.bookTab === 0}">
              <span>Semua</span>
              <span class="tab-sub">Bab 01–50</span>
            </button>
          </div>

          <div class="range-toolbar">
            <div class="preset-pills">
              ${presets
                .map(
                  (p) =>
                    `<button class="chip-btn" data-range-from="${p.from}" data-range-to="${p.to}">${p.label}</button>`
                )
                .join("")}
            </div>
            <div class="range-custom">
              <label for="range-from">Rentang</label>
              <input id="range-from" type="number" min="1" max="50" value="${minLesson}" aria-label="Dari bab" />
              <span class="muted">–</span>
              <input id="range-to" type="number" min="1" max="50" value="${Math.min(minLesson + 4, maxLesson)}" aria-label="Sampai bab" />
              <button id="apply-range-btn" class="btn btn-sm btn-outline">Terapkan</button>
              <button id="select-all-visible" class="btn btn-sm btn-ghost">Pilih Semua</button>
              <button id="clear-lessons" class="btn btn-sm btn-ghost">Kosongkan</button>
            </div>
          </div>

          <div class="lesson-grid">
            ${visibleLessons
              .map((num) => {
                const st = getLessonStats(allCards, state.progress, num, getCardStatus);
                const isSelected = selectedSet.has(num);
                return `
                  <button class="lesson-tile ${isSelected ? "selected" : ""}" data-lesson="${num}" aria-pressed="${isSelected}">
                    <div class="lesson-tile-top">
                      <span class="lesson-num">${String(num).padStart(2, "0")}</span>
                      <span class="lesson-mark" aria-hidden="true">${isSelected ? "●" : ""}</span>
                    </div>
                    <div class="lesson-tile-count">${st.total} kata</div>
                    <div class="mini-progress">
                      <span style="width:${st.masteredPct}%"></span>
                    </div>
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>

        <aside class="picker-sidebar paper-panel">
          <div class="sidebar-head">
            <h2>Pengaturan Sesi</h2>
            <span class="mono-tag">${selectedSet.size} BAB</span>
          </div>

          <div class="control-group">
            <label class="control-label">Mode Latihan</label>
            <div class="mode-grid">
              <button class="mode-option ${picker.mode === "srs" ? "active" : ""}" data-mode="srs">
                <strong>SRS Harian</strong>
                <span>Jadwal pengulangan SM-2</span>
              </button>
              <button class="mode-option ${picker.mode === "cram" ? "active" : ""}" data-mode="cram">
                <strong>Latihan Bebas</strong>
                <span>Tanpa ubah jadwal SRS</span>
              </button>
              <button class="mode-option ${picker.mode === "quiz_mc" ? "active" : ""}" data-mode="quiz_mc">
                <strong>Pilihan Ganda</strong>
                <span>4 opsi acak per kartu</span>
              </button>
              <button class="mode-option ${picker.mode === "quiz_type" ? "active" : ""}" data-mode="quiz_type">
                <strong>Ketik Bacaan</strong>
                <span>Romaji otomatis Hiragana</span>
              </button>
            </div>
          </div>

          <div class="control-group ${picker.mode === "quiz_type" ? "hidden" : ""}">
            <label class="control-label">Arah Kartu</label>
            <div class="segmented">
              <button class="seg-btn ${picker.direction === "kanji_to_reading" ? "active" : ""}" data-dir="kanji_to_reading">
                Kanji → Bacaan
              </button>
              <button class="seg-btn ${picker.direction === "reading_to_kanji" ? "active" : ""}" data-dir="reading_to_kanji">
                Hiragana → Kanji
              </button>
            </div>
          </div>

          <div class="control-group">
            <label class="control-label">Cakupan Materi</label>
            <label class="check-row">
              <input type="checkbox" id="flt-kotoba" ${picker.sections.kotoba ? "checked" : ""} />
              <span><strong>Kosakata Utama</strong> — inti bab 1–50</span>
            </label>
            <label class="check-row">
              <input type="checkbox" id="flt-kaiwa" ${picker.sections.kaiwa ? "checked" : ""} />
              <span><strong>Percakapan</strong> — ungkapan &amp; dialog</span>
            </label>
            <label class="check-row">
              <input type="checkbox" id="flt-yomimono" ${picker.sections.yomimono ? "checked" : ""} />
              <span><strong>Bacaan</strong> — kosakata teks N4</span>
            </label>
            <label class="check-row">
              <input type="checkbox" id="flt-proper" ${picker.includeProperNouns ? "checked" : ""} />
              <span>Sertakan nama diri &amp; istilah khusus</span>
            </label>
            <label class="check-row">
              <input type="checkbox" id="flt-starred" ${picker.includeStarred ? "checked" : ""} />
              <span>Sertakan kosakata terkait tambahan</span>
            </label>
          </div>

          <div class="session-summary-box">
            <div class="summary-line">
              <span>Bab dipilih</span>
              <strong>${selectedSet.size === 0 ? "Belum ada" : formatLessonSummary([...selectedSet])}</strong>
            </div>
            <div class="summary-line">
              <span>Kosakata cocok</span>
              <strong>${matchedCards.length} kata</strong>
            </div>
            ${
              picker.mode === "srs"
                ? `<div class="summary-line">
                    <span>Antrean SRS siap</span>
                    <strong>${srsPreview.queue.length} (${srsPreview.dueCount} jatuh tempo + ${srsPreview.newSelectedCount} baru)</strong>
                  </div>`
                : `<div class="summary-line">
                    <span>Kartu sesi ini</span>
                    <strong>${sessionCount} kartu acak</strong>
                  </div>`
            }
          </div>

          <button id="start-session-btn" class="btn btn-primary btn-lg btn-block" ${
            selectedSet.size === 0 || (picker.mode === "srs" && state.settings.vacationMode)
              ? "disabled"
              : ""
          }>
            Mulai Belajar (${sessionCount} kartu)
            ${ICONS.arrowRight}
          </button>
          ${
            picker.mode === "srs" && state.settings.vacationMode
              ? `<p class="muted small-note" style="margin-top:0.6rem;">Mode Liburan aktif — pilih "Latihan Bebas" atau matikan jeda SRS.</p>`
              : ""
          }
        </aside>
      </div>
    </section>
  `;

  const rerender = () => {
    actions.persistState();
    renderDeckPicker(container, ctx);
  };

  container.querySelectorAll("[data-book-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      picker.bookTab = Number(btn.dataset.bookTab);
      rerender();
    });
  });

  container.querySelectorAll("[data-lesson]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const num = Number(btn.dataset.lesson);
      if (selectedSet.has(num)) selectedSet.delete(num);
      else selectedSet.add(num);
      picker.selectedLessons = [...selectedSet].sort((a, b) => a - b);
      rerender();
    });
  });

  container.querySelectorAll("[data-range-from]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const from = Number(btn.dataset.rangeFrom);
      const to = Number(btn.dataset.rangeTo);
      picker.selectedLessons = Array.from({ length: to - from + 1 }, (_, i) => from + i);
      rerender();
    });
  });

  container.querySelector("#apply-range-btn")?.addEventListener("click", () => {
    let from = Math.max(1, Math.min(50, Number(container.querySelector("#range-from").value) || 1));
    let to = Math.max(1, Math.min(50, Number(container.querySelector("#range-to").value) || from));
    if (from > to) [from, to] = [to, from];
    picker.selectedLessons = Array.from({ length: to - from + 1 }, (_, i) => from + i);
    rerender();
  });

  container.querySelector("#select-all-visible")?.addEventListener("click", () => {
    picker.selectedLessons = [...visibleLessons];
    rerender();
  });

  container.querySelector("#clear-lessons")?.addEventListener("click", () => {
    picker.selectedLessons = [];
    rerender();
  });

  container.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      picker.mode = btn.dataset.mode;
      rerender();
    });
  });

  container.querySelectorAll("[data-dir]").forEach((btn) => {
    btn.addEventListener("click", () => {
      picker.direction = btn.dataset.dir;
      rerender();
    });
  });

  container.querySelector("#flt-kotoba")?.addEventListener("change", (e) => {
    picker.sections.kotoba = e.target.checked;
    rerender();
  });
  container.querySelector("#flt-kaiwa")?.addEventListener("change", (e) => {
    picker.sections.kaiwa = e.target.checked;
    rerender();
  });
  container.querySelector("#flt-yomimono")?.addEventListener("change", (e) => {
    picker.sections.yomimono = e.target.checked;
    rerender();
  });
  container.querySelector("#flt-proper")?.addEventListener("change", (e) => {
    picker.includeProperNouns = e.target.checked;
    rerender();
  });
  container.querySelector("#flt-starred")?.addEventListener("change", (e) => {
    picker.includeStarred = e.target.checked;
    rerender();
  });

  container.querySelector("#start-session-btn")?.addEventListener("click", () => {
    if (selectedSet.size === 0) {
      showToast("Pilih minimal 1 bab terlebih dahulu.", "warn");
      return;
    }
    if (matchedCards.length === 0) {
      showToast("Tidak ada kosakata yang cocok dengan filter saat ini.", "warn");
      return;
    }

    let cardsToStudy = matchedCards;
    if (picker.mode === "srs") {
      cardsToStudy = srsPreview.queue;
      if (cardsToStudy.length === 0) {
        showToast(
          "Antrean SRS di bab ini sudah selesai untuk hari ini. Coba Latihan Bebas.",
          "info"
        );
        return;
      }
    }

    actions.startSession({
      cards: cardsToStudy,
      mode: picker.mode,
      direction: picker.mode === "quiz_type" ? "kanji_to_reading" : picker.direction,
      title: `${formatLessonSummary([...selectedSet])}`,
    });
  });
}

function formatLessonSummary(lessons) {
  if (!lessons.length) return "Tidak ada";
  const sorted = [...lessons].sort((a, b) => a - b);
  if (sorted.length === 1) return `Bab ${sorted[0]}`;
  const isContiguous = sorted[sorted.length - 1] - sorted[0] + 1 === sorted.length;
  if (isContiguous) return `Bab ${sorted[0]}–${sorted[sorted.length - 1]}`;
  if (sorted.length <= 4) return `Bab ${sorted.join(", ")}`;
  return `${sorted.length} Bab (${sorted[0]}..${sorted[sorted.length - 1]})`;
}
