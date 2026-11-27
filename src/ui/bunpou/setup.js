import { fisherYatesShuffle } from "../../core/shuffle.js";
import { ICONS, showToast } from "../utils.js";
import { formatLessonSummary, RANGE_PRESETS } from "./helpers.js";

export function renderBunpou(container, ctx) {
  const { bunpouData, state, actions } = ctx;
  const bp = state.bunpou;
  const selectedSet = new Set(bp.selectedLessons || []);

  const visibleLessons =
    bp.bookTab === 1
      ? Array.from({ length: 25 }, (_, i) => i + 1)
      : bp.bookTab === 2
        ? Array.from({ length: 25 }, (_, i) => i + 26)
        : Array.from({ length: 50 }, (_, i) => i + 1);

  const poolAll = bp.exerciseType === "particle" ? bunpouData.particles || [] : bunpouData.sentences || [];
  const matchedItems = poolAll.filter((item) => selectedSet.has(item.lesson));
  const sessionCount = bp.count > 0 ? Math.min(matchedItems.length, bp.count) : matchedItems.length;

  const presets = RANGE_PRESETS[bp.bookTab] || RANGE_PRESETS[1];
  const minLesson = visibleLessons[0];
  const maxLesson = visibleLessons[visibleLessons.length - 1];

  container.innerHTML = `
    <section class="picker-view">
      <div class="page-head">
        <div>
          <span class="mono-tag">TATA BAHASA · BAB 01–50</span>
          <h1>Latihan Bunpou</h1>
          <p class="muted">Terjemahan kalimat ID ↔ JP dan isi partikel untuk Bab 1–50.</p>
        </div>
      </div>

      <div class="picker-layout">
        <div class="picker-main paper-panel">
          <div class="tabs-bar" role="tablist">
            <button class="tab-btn ${bp.bookTab === 1 ? "active" : ""}" data-bp-tab="1" role="tab" aria-selected="${bp.bookTab === 1}">
              <span>JLPT N5</span>
              <span class="tab-sub">Bab 01–25</span>
            </button>
            <button class="tab-btn ${bp.bookTab === 2 ? "active" : ""}" data-bp-tab="2" role="tab" aria-selected="${bp.bookTab === 2}">
              <span>JLPT N4</span>
              <span class="tab-sub">Bab 26–50</span>
            </button>
            <button class="tab-btn ${bp.bookTab === 0 ? "active" : ""}" data-bp-tab="0" role="tab" aria-selected="${bp.bookTab === 0}">
              <span>Semua</span>
              <span class="tab-sub">Bab 01–50</span>
            </button>
          </div>

          <div class="range-toolbar">
            <div class="preset-pills">
              ${presets
                .map(
                  (p) =>
                    `<button class="chip-btn" data-bp-from="${p.from}" data-bp-to="${p.to}">${p.label}</button>`
                )
                .join("")}
            </div>
            <div class="range-custom">
              <label for="bp-range-from">Rentang</label>
              <input id="bp-range-from" type="number" min="1" max="50" value="${minLesson}" aria-label="Dari bab" />
              <span class="muted">–</span>
              <input id="bp-range-to" type="number" min="1" max="50" value="${Math.min(minLesson + 4, maxLesson)}" aria-label="Sampai bab" />
              <button id="bp-apply-range" class="btn btn-sm btn-outline">Terapkan</button>
              <button id="bp-select-all" class="btn btn-sm btn-ghost">Pilih Semua</button>
              <button id="bp-clear" class="btn btn-sm btn-ghost">Kosongkan</button>
            </div>
          </div>

          <div class="lesson-grid">
            ${visibleLessons
              .map((num) => {
                const count = poolAll.filter((x) => x.lesson === num).length;
                const isSelected = selectedSet.has(num);
                return `
                  <button class="lesson-tile ${isSelected ? "selected" : ""}" data-bp-lesson="${num}" aria-pressed="${isSelected}">
                    <div class="lesson-tile-top">
                      <span class="lesson-num">${String(num).padStart(2, "0")}</span>
                      <span class="lesson-mark" aria-hidden="true">${isSelected ? "●" : ""}</span>
                    </div>
                    <div class="lesson-tile-count">${count} soal</div>
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>

        <aside class="picker-sidebar paper-panel">
          <div class="sidebar-head">
            <h2>Pengaturan Bunpou</h2>
            <span class="mono-tag">${selectedSet.size} BAB</span>
          </div>

          <div class="control-group">
            <label class="control-label">Jenis Latihan</label>
            <div class="mode-grid">
              <button class="mode-option ${bp.exerciseType === "translate" ? "active" : ""}" data-bp-type="translate">
                <strong>Terjemahan</strong>
                <span>Indonesia ↔ Jepang</span>
              </button>
              <button class="mode-option ${bp.exerciseType === "particle" ? "active" : ""}" data-bp-type="particle">
                <strong>Isi Partikel</strong>
                <span>Pilih partikel dalam kalimat</span>
              </button>
            </div>
          </div>

          ${
            bp.exerciseType === "translate"
              ? `
            <div class="control-group">
              <label class="control-label">Arah Terjemahan</label>
              <div class="segmented">
                <button class="seg-btn ${bp.direction === "id_to_jp" ? "active" : ""}" data-bp-dir="id_to_jp">
                  ID → Jepang
                </button>
                <button class="seg-btn ${bp.direction === "jp_to_id" ? "active" : ""}" data-bp-dir="jp_to_id">
                  Jepang → ID
                </button>
              </div>
            </div>

            <div class="control-group">
              <label class="control-label">Format Jawaban</label>
              <div class="segmented segmented-3">
                <button class="seg-btn ${bp.answerMode === "mc" ? "active" : ""}" data-bp-mode="mc">
                  Pilihan Ganda
                </button>
                <button class="seg-btn ${bp.answerMode === "arrange" ? "active" : ""}" data-bp-mode="arrange">
                  Susun Kata
                </button>
                <button class="seg-btn ${bp.answerMode === "type" ? "active" : ""}" data-bp-mode="type">
                  Ketik
                </button>
              </div>
            </div>
          `
              : ""
          }

          <div class="control-group">
            <label class="control-label" for="bp-count">Jumlah Soal</label>
            <select id="bp-count" class="select-input">
              <option value="5" ${bp.count === 5 ? "selected" : ""}>5 soal</option>
              <option value="10" ${bp.count === 10 ? "selected" : ""}>10 soal</option>
              <option value="20" ${bp.count === 20 ? "selected" : ""}>20 soal</option>
              <option value="0" ${bp.count === 0 ? "selected" : ""}>Semua soal di bab terpilih</option>
            </select>
          </div>

          <div class="control-group">
            <div class="inline-switch-row">
              <div>
                <strong>Tampilkan Bacaan Hiragana</strong>
                <p class="muted small-note">Bantuan bacaan di bawah kalimat Jepang.</p>
              </div>
              <label class="switch">
                <input type="checkbox" id="bp-show-kana" ${bp.showKana ? "checked" : ""} />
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
              <span>Soal tersedia</span>
              <strong>${matchedItems.length} soal</strong>
            </div>
            <div class="summary-line">
              <span>Soal sesi ini</span>
              <strong>${sessionCount} soal acak</strong>
            </div>
          </div>

          <button id="bp-start-btn" class="btn btn-primary btn-lg btn-block" ${sessionCount === 0 ? "disabled" : ""}>
            Mulai Latihan Bunpou (${sessionCount} soal)
            ${ICONS.arrowRight}
          </button>
        </aside>
      </div>
    </section>
  `;

  const rerender = () => {
    actions.persistState();
    renderBunpou(container, ctx);
  };

  container.querySelectorAll("[data-bp-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      bp.bookTab = Number(btn.dataset.bpTab);
      rerender();
    });
  });

  container.querySelectorAll("[data-bp-lesson]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const num = Number(btn.dataset.bpLesson);
      if (selectedSet.has(num)) selectedSet.delete(num);
      else selectedSet.add(num);
      bp.selectedLessons = [...selectedSet].sort((a, b) => a - b);
      rerender();
    });
  });

  container.querySelectorAll("[data-bp-from]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const from = Number(btn.dataset.bpFrom);
      const to = Number(btn.dataset.bpTo);
      bp.selectedLessons = Array.from({ length: to - from + 1 }, (_, i) => from + i);
      rerender();
    });
  });

  container.querySelector("#bp-apply-range")?.addEventListener("click", () => {
    let from = Math.max(1, Math.min(50, Number(container.querySelector("#bp-range-from").value) || 1));
    let to = Math.max(1, Math.min(50, Number(container.querySelector("#bp-range-to").value) || from));
    if (from > to) [from, to] = [to, from];
    bp.selectedLessons = Array.from({ length: to - from + 1 }, (_, i) => from + i);
    rerender();
  });

  container.querySelector("#bp-select-all")?.addEventListener("click", () => {
    bp.selectedLessons = [...visibleLessons];
    rerender();
  });

  container.querySelector("#bp-clear")?.addEventListener("click", () => {
    bp.selectedLessons = [];
    rerender();
  });

  container.querySelectorAll("[data-bp-type]").forEach((btn) => {
    btn.addEventListener("click", () => {
      bp.exerciseType = btn.dataset.bpType;
      rerender();
    });
  });

  container.querySelectorAll("[data-bp-dir]").forEach((btn) => {
    btn.addEventListener("click", () => {
      bp.direction = btn.dataset.bpDir;
      rerender();
    });
  });

  container.querySelectorAll("[data-bp-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      bp.answerMode = btn.dataset.bpMode;
      rerender();
    });
  });

  container.querySelector("#bp-count")?.addEventListener("change", (e) => {
    bp.count = Number(e.target.value);
    rerender();
  });

  container.querySelector("#bp-show-kana")?.addEventListener("change", (e) => {
    bp.showKana = e.target.checked;
    actions.persistState();
  });

  container.querySelector("#bp-start-btn")?.addEventListener("click", () => {
    if (!matchedItems.length) {
      showToast("Pilih minimal 1 bab terlebih dahulu.", "warn");
      return;
    }
    const items = fisherYatesShuffle(matchedItems).slice(0, sessionCount);
    actions.startBunpouSession({
      items,
      allPool: poolAll,
      exerciseType: bp.exerciseType,
      direction: bp.direction,
      answerMode: bp.exerciseType === "particle" ? "mc" : bp.answerMode,
      showKana: bp.showKana,
      title: formatLessonSummary([...selectedSet]),
    });
  });
}
