import { fisherYatesShuffle } from "../../core/shuffle.js";
import { ICONS, showToast } from "../utils.js";
import { filterKotobaPool, formatLessonSummary, RANGE_PRESETS } from "./helpers.js";

export function renderKotoba(container, ctx) {
  const { kotobaCards = [], state, actions } = ctx;
  const kt = state.kotoba;
  const selectedSet = new Set(kt.selectedLessons || []);
  const kotobaDone = state.kotobaDone || {};

  const visibleLessons =
    kt.bookTab === 1
      ? Array.from({ length: 25 }, (_, i) => i + 1)
      : kt.bookTab === 2
        ? Array.from({ length: 25 }, (_, i) => i + 26)
        : Array.from({ length: 50 }, (_, i) => i + 1);

  const scopedAll = kotobaCards.filter((card) => {
    if (kt.scope === "kana" && !card.is_kana_only) return false;
    if (kt.scope === "kanji" && card.is_kana_only) return false;
    return true;
  });

  const matchedItems = filterKotobaPool(kotobaCards, kt);
  const sessionCount = kt.count > 0 ? Math.min(matchedItems.length, kt.count) : matchedItems.length;

  const presets = RANGE_PRESETS[kt.bookTab] || RANGE_PRESETS[1];
  const minLesson = visibleLessons[0];
  const maxLesson = visibleLessons[visibleLessons.length - 1];

  container.innerHTML = `
    <section class="picker-view">
      <div class="page-head">
        <div>
          <span class="mono-tag">KOSAKATA · BAB 01–50</span>
          <h1>Latihan Kotoba</h1>
          <p class="muted">Hafalan kosakata Jepang ↔ Indonesia (Hiragana, Katakana, &amp; kata ber-Kanji) untuk Bab 1–50.</p>
        </div>
      </div>

      <div class="picker-layout">
        <div class="picker-main paper-panel">
          <div class="tabs-bar" role="tablist">
            <button class="tab-btn ${kt.bookTab === 1 ? "active" : ""}" data-kt-tab="1" role="tab" aria-selected="${kt.bookTab === 1}">
              <span>JLPT N5</span>
              <span class="tab-sub">Bab 01–25</span>
            </button>
            <button class="tab-btn ${kt.bookTab === 2 ? "active" : ""}" data-kt-tab="2" role="tab" aria-selected="${kt.bookTab === 2}">
              <span>JLPT N4</span>
              <span class="tab-sub">Bab 26–50</span>
            </button>
            <button class="tab-btn ${kt.bookTab === 0 ? "active" : ""}" data-kt-tab="0" role="tab" aria-selected="${kt.bookTab === 0}">
              <span>Semua</span>
              <span class="tab-sub">Bab 01–50</span>
            </button>
          </div>

          <div class="range-toolbar">
            <div class="preset-pills">
              ${presets
                .map(
                  (p) =>
                    `<button class="chip-btn" data-kt-from="${p.from}" data-kt-to="${p.to}">${p.label}</button>`
                )
                .join("")}
            </div>
            <div class="range-custom">
              <label for="kt-range-from">Rentang</label>
              <input id="kt-range-from" type="number" min="1" max="50" value="${minLesson}" aria-label="Dari bab" />
              <span class="muted">–</span>
              <input id="kt-range-to" type="number" min="1" max="50" value="${Math.min(minLesson + 4, maxLesson)}" aria-label="Sampai bab" />
              <button id="kt-apply-range" class="btn btn-sm btn-outline">Terapkan</button>
              <button id="kt-select-all" class="btn btn-sm btn-ghost">Pilih Semua</button>
              <button id="kt-clear" class="btn btn-sm btn-ghost">Kosongkan</button>
            </div>
          </div>

          <div class="lesson-grid">
            ${visibleLessons
              .map((num) => {
                const lessonItems = scopedAll.filter((x) => x.lesson === num);
                const doneCount = lessonItems.filter((x) => kotobaDone[x.id]).length;
                const pct = lessonItems.length ? Math.round((doneCount / lessonItems.length) * 100) : 0;
                const isSelected = selectedSet.has(num);
                return `
                  <button class="lesson-tile ${isSelected ? "selected" : ""}" data-kt-lesson="${num}" aria-pressed="${isSelected}">
                    <div class="lesson-tile-top">
                      <span class="lesson-num">${String(num).padStart(2, "0")}</span>
                      <span class="lesson-mark" aria-hidden="true">${isSelected ? "●" : ""}</span>
                    </div>
                    <div class="lesson-tile-count">${lessonItems.length} kata</div>
                    <div class="mini-progress">
                      <span style="width:${pct}%"></span>
                    </div>
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>

        <aside class="picker-sidebar paper-panel">
          <div class="sidebar-head">
            <h2>Pengaturan Kotoba</h2>
            <span class="mono-tag">${selectedSet.size} BAB</span>
          </div>

          <div class="control-group">
            <label class="control-label">Cakupan Kosakata</label>
            <div class="segmented segmented-3">
              <button class="seg-btn ${kt.scope === "all" ? "active" : ""}" data-kt-scope="all">
                Semua
              </button>
              <button class="seg-btn ${kt.scope === "kana" ? "active" : ""}" data-kt-scope="kana">
                Kana / Katakana
              </button>
              <button class="seg-btn ${kt.scope === "kanji" ? "active" : ""}" data-kt-scope="kanji">
                Ber-Kanji
              </button>
            </div>
          </div>

          <div class="control-group">
            <label class="control-label">Mode Latihan</label>
            <div class="segmented segmented-3">
              <button class="seg-btn ${kt.mode === "mc" ? "active" : ""}" data-kt-mode="mc">
                Pilihan Ganda
              </button>
              <button class="seg-btn ${kt.mode === "flashcard" ? "active" : ""}" data-kt-mode="flashcard">
                Flashcard
              </button>
              <button class="seg-btn ${kt.mode === "type" ? "active" : ""}" data-kt-mode="type">
                Ketik
              </button>
            </div>
          </div>

          <div class="control-group">
            <label class="control-label">Arah Pertanyaan</label>
            <div class="segmented">
              <button class="seg-btn ${kt.direction === "jp_to_id" ? "active" : ""}" data-kt-dir="jp_to_id">
                Jepang → ID
              </button>
              <button class="seg-btn ${kt.direction === "id_to_jp" ? "active" : ""}" data-kt-dir="id_to_jp">
                ID → Jepang
              </button>
            </div>
          </div>

          <div class="control-group">
            <label class="control-label" for="kt-count">Jumlah Kata per Sesi</label>
            <select id="kt-count" class="select-input">
              <option value="10" ${kt.count === 10 ? "selected" : ""}>10 kata</option>
              <option value="15" ${kt.count === 15 ? "selected" : ""}>15 kata</option>
              <option value="25" ${kt.count === 25 ? "selected" : ""}>25 kata</option>
              <option value="0" ${kt.count === 0 ? "selected" : ""}>Semua kata di bab terpilih</option>
            </select>
          </div>

          <div class="control-group">
            <div class="inline-switch-row">
              <div>
                <strong>Tampilkan Bacaan Kana</strong>
                <p class="muted small-note">Bantuan cara baca untuk kata ber-Kanji.</p>
              </div>
              <label class="switch">
                <input type="checkbox" id="kt-show-furigana" ${kt.showFurigana ? "checked" : ""} />
                <span class="switch-track"></span>
              </label>
            </div>
          </div>

          <div class="session-summary-box">
            <div class="summary-line">
              <span>Bab dipilih</span>
              <strong>${formatLessonSummary([...selectedSet])}</strong>
            </div>
            <div class="summary-line">
              <span>Kosakata tersedia</span>
              <strong>${matchedItems.length} kata</strong>
            </div>
            <div class="summary-line">
              <span>Kata sesi ini</span>
              <strong>${sessionCount} kata acak</strong>
            </div>
          </div>

          <button id="kt-start-btn" class="btn btn-primary btn-lg btn-block" ${sessionCount === 0 ? "disabled" : ""}>
            Mulai Latihan Kotoba (${sessionCount} kata)
            ${ICONS.arrowRight}
          </button>
        </aside>
      </div>
    </section>
  `;

  const rerender = () => {
    actions.persistState();
    renderKotoba(container, ctx);
  };

  container.querySelectorAll("[data-kt-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      kt.bookTab = Number(btn.dataset.ktTab);
      rerender();
    });
  });

  container.querySelectorAll("[data-kt-lesson]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const num = Number(btn.dataset.ktLesson);
      if (selectedSet.has(num)) selectedSet.delete(num);
      else selectedSet.add(num);
      kt.selectedLessons = [...selectedSet].sort((a, b) => a - b);
      rerender();
    });
  });

  container.querySelectorAll("[data-kt-from]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const from = Number(btn.dataset.ktFrom);
      const to = Number(btn.dataset.ktTo);
      kt.selectedLessons = Array.from({ length: to - from + 1 }, (_, i) => from + i);
      rerender();
    });
  });

  container.querySelector("#kt-apply-range")?.addEventListener("click", () => {
    let from = Math.max(1, Math.min(50, Number(container.querySelector("#kt-range-from").value) || 1));
    let to = Math.max(1, Math.min(50, Number(container.querySelector("#kt-range-to").value) || from));
    if (from > to) [from, to] = [to, from];
    kt.selectedLessons = Array.from({ length: to - from + 1 }, (_, i) => from + i);
    rerender();
  });

  container.querySelector("#kt-select-all")?.addEventListener("click", () => {
    kt.selectedLessons = [...visibleLessons];
    rerender();
  });

  container.querySelector("#kt-clear")?.addEventListener("click", () => {
    kt.selectedLessons = [];
    rerender();
  });

  container.querySelectorAll("[data-kt-scope]").forEach((btn) => {
    btn.addEventListener("click", () => {
      kt.scope = btn.dataset.ktScope;
      rerender();
    });
  });

  container.querySelectorAll("[data-kt-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      kt.mode = btn.dataset.ktMode;
      rerender();
    });
  });

  container.querySelectorAll("[data-kt-dir]").forEach((btn) => {
    btn.addEventListener("click", () => {
      kt.direction = btn.dataset.ktDir;
      rerender();
    });
  });

  container.querySelector("#kt-count")?.addEventListener("change", (e) => {
    kt.count = Number(e.target.value);
    rerender();
  });

  container.querySelector("#kt-show-furigana")?.addEventListener("change", (e) => {
    kt.showFurigana = e.target.checked;
    actions.persistState();
  });

  container.querySelector("#kt-start-btn")?.addEventListener("click", () => {
    if (!matchedItems.length) {
      showToast("Pilih minimal 1 bab terlebih dahulu.", "warn");
      return;
    }
    const items = fisherYatesShuffle(matchedItems).slice(0, sessionCount);
    actions.startKotobaSession({
      items,
      allPool: scopedAll.length >= 4 ? scopedAll : kotobaCards,
      mode: kt.mode,
      direction: kt.direction,
      showFurigana: kt.showFurigana,
      title: formatLessonSummary([...selectedSet]),
    });
  });
}
