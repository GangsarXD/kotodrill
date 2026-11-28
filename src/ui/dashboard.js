import { getBookStats, WORD_TYPE_LABELS } from "../core/dataset.js";
import { fisherYatesShuffle } from "../core/shuffle.js";
import { buildSrsQueue, getCardStatus, isLeechCard } from "../core/srs.js";
import {
  getHeatmap30Days,
  getNewCardsDoneToday,
  getTodayReviews,
} from "../core/storage.js";
import { escapeHtml, ICONS, openKanjiModal } from "./utils.js";

let specimenTab = "kanji";

export function renderDashboard(container, ctx) {
  const {
    allCards,
    kotobaCards = [],
    kanjiIndex,
    kanjiDict,
    bunpouData = { sentences: [], particles: [] },
    state,
    actions,
  } = ctx;
  const { progress, dailyLog, settings } = state;
  const bunpouDone = state.bunpouDone || {};
  const kotobaDone = state.kotobaDone || {};

  const book1 = getBookStats(allCards, progress, 1, getCardStatus);
  const book2 = getBookStats(allCards, progress, 2, getCardStatus);
  const totalMastered = book1.mastered + book2.mastered;
  const totalLearning = book1.learning + book2.learning;

  const totalKotoba = kotobaCards.length;
  const kotobaMastered = kotobaCards.filter((x) => kotobaDone[x.id]).length;

  const sentences = bunpouData.sentences || [];
  const particles = bunpouData.particles || [];
  const totalBunpou = sentences.length + particles.length;
  const bunpouMastered = [...sentences, ...particles].filter((x) => bunpouDone[x.id]).length;

  const newCardsDoneToday = getNewCardsDoneToday(state);
  const todayReviews = getTodayReviews(state);
  const heatmap = getHeatmap30Days(dailyLog);

  const srsSummary = buildSrsQueue(allCards, progress, {
    dailyNewLimit: settings.dailyNewLimit,
    batchLimit: settings.batchLimit,
    newCardsDoneToday,
  });

  const leechCards = allCards.filter((c) => isLeechCard(progress[c.id]));

  const specimenCard =
    srsSummary.queue.find((c) => (c.kanji_chars || []).length > 0) ||
    allCards.find((c) => (c.kanji_chars || []).length > 0) ||
    allCards[0];
  const specimenChar = specimenCard?.kanji_chars?.[0] || "練";

  const activeKtLessons = state.kotoba?.selectedLessons?.length
    ? state.kotoba.selectedLessons
    : [1, 2, 3, 4, 5];
  const activeKtSet = new Set(activeKtLessons);
  const specimenKotoba =
    kotobaCards.find((k) => activeKtSet.has(k.lesson) && k.is_kana_only && !kotobaDone[k.id]) ||
    kotobaCards.find((k) => activeKtSet.has(k.lesson) && !kotobaDone[k.id]) ||
    kotobaCards.find((k) => activeKtSet.has(k.lesson)) ||
    kotobaCards[0];

  const activeBpLessons = state.bunpou?.selectedLessons?.length
    ? state.bunpou.selectedLessons
    : [1, 2, 3, 4, 5];
  const activeBpSet = new Set(activeBpLessons);
  const specimenBunpou =
    sentences.find((s) => activeBpSet.has(s.lesson) && !bunpouDone[s.id]) ||
    sentences.find((s) => activeBpSet.has(s.lesson)) ||
    sentences[0];

  const findNextLesson = (start, end) => {
    for (let l = start; l <= end; l++) {
      const cards = allCards.filter((c) => c.lesson === l);
      if (cards.some((c) => getCardStatus(progress[c.id]) !== "mastered")) {
        return l;
      }
    }
    return start;
  };
  const nextN5Lesson = findNextLesson(1, 25);
  const nextN4Lesson = findNextLesson(26, 50);

  const reviewDaysCount = heatmap.filter((d) => d.reviews > 0).length;

  const specimenLesson =
    specimenTab === "bunpou" && specimenBunpou
      ? specimenBunpou.lesson
      : specimenTab === "kotoba" && specimenKotoba
        ? specimenKotoba.lesson
        : specimenCard?.lesson || 1;
  const specimenLevel =
    specimenTab === "bunpou" && specimenBunpou
      ? specimenBunpou.jlpt_level
      : specimenTab === "kotoba" && specimenKotoba
        ? specimenKotoba.jlpt_level
        : specimenCard?.jlpt_level || "N5";

  const renderSpecimenContent = () => {
    if (specimenTab === "bunpou" && specimenBunpou) {
      return `
        <div class="specimen-bunpou">
          <div class="specimen-pattern jp-text">${escapeHtml(specimenBunpou.pattern)}</div>
          <div class="specimen-bp-jp jp-text">${escapeHtml(specimenBunpou.jp)}</div>
          <div class="specimen-reading jp-text">${escapeHtml(specimenBunpou.kana)}</div>
          <div class="specimen-bp-foot">
            <span class="specimen-meaning">${escapeHtml(specimenBunpou.id_text)}</span>
            <button type="button" id="specimen-bp-go" class="btn-link">
              Latih Bab ${specimenBunpou.lesson} ${ICONS.arrowRight}
            </button>
          </div>
        </div>
      `;
    }
    if (specimenTab === "kotoba" && specimenKotoba) {
      const hasDiffReading = specimenKotoba.kanji !== specimenKotoba.reading;
      return `
        <div class="specimen-bunpou">
          <div class="specimen-pattern">${escapeHtml(WORD_TYPE_LABELS[specimenKotoba.word_type] || specimenKotoba.word_type)}</div>
          <div class="specimen-bp-jp jp-text">${escapeHtml(specimenKotoba.kanji)}</div>
          ${hasDiffReading ? `<div class="specimen-reading jp-text">${escapeHtml(specimenKotoba.reading)}</div>` : ""}
          <div class="specimen-bp-foot">
            <span class="specimen-meaning">${escapeHtml(specimenKotoba.meaning_id)}</span>
            <button type="button" id="specimen-kt-go" class="btn-link">
              Latih Bab ${specimenKotoba.lesson} ${ICONS.arrowRight}
            </button>
          </div>
        </div>
      `;
    }
    if (!specimenCard) return "";
    return `
      <div class="specimen-body">
        <button type="button" class="masume-box specimen-trigger" data-specimen-char="${escapeHtml(specimenChar)}" title="Lihat kata lain dengan Kanji ${escapeHtml(specimenChar)}">
          <span class="jp-display specimen-char">${escapeHtml(specimenChar)}</span>
        </button>
        <div class="specimen-meta">
          <div class="jp-text specimen-word">${escapeHtml(specimenCard.kanji)}</div>
          <div class="jp-text specimen-reading">${escapeHtml(specimenCard.reading)}</div>
          <div class="specimen-meaning">${escapeHtml(specimenCard.meaning_id)}</div>
        </div>
        <div class="specimen-vertical jp-display" aria-hidden="true">第${specimenCard.lesson}課</div>
      </div>
    `;
  };

  container.innerHTML = `
    <section class="dashboard-view">
      <div class="editorial-lead">
        <div class="lead-copy">
          <h1>Latihan Hari Ini</h1>
          <p class="lead-desc">JLPT N5 &amp; N4 · Kanji, Kotoba &amp; Bunpou</p>

          <div class="lead-actions">
            <button id="dash-start-srs" class="btn btn-primary btn-lg" ${settings.vacationMode ? "disabled" : ""}>
              ${
                srsSummary.queue.length > 0
                  ? `Mulai Kanji (${srsSummary.queue.length})`
                  : "Kanji Hari Ini Selesai"
              }
              ${srsSummary.queue.length > 0 ? ICONS.arrowRight : ICONS.check}
            </button>
            <button id="dash-go-kotoba" class="btn btn-outline btn-lg">
              Latih Kotoba
            </button>
            <button id="dash-go-bunpou" class="btn btn-outline btn-lg">
              Latih Bunpou
            </button>
          </div>

          <p class="lead-footnote">
            ${
              settings.vacationMode
                ? `Mode Liburan aktif — matikan jeda untuk SRS, atau pakai Latihan Bebas.`
                : `Jatuh tempo <strong>${srsSummary.dueCount}</strong> · Baru <strong>${newCardsDoneToday}/${settings.dailyNewLimit}</strong>`
            }
          </p>
        </div>

        <div class="specimen-panel">
          <div class="specimen-top">
            <div class="specimen-tabs" role="tablist" aria-label="Cuplikan latihan">
              <button type="button" class="specimen-tab ${specimenTab === "kanji" ? "active" : ""}" data-specimen-tab="kanji" role="tab" aria-selected="${specimenTab === "kanji"}">KANJI</button>
              <button type="button" class="specimen-tab ${specimenTab === "kotoba" ? "active" : ""}" data-specimen-tab="kotoba" role="tab" aria-selected="${specimenTab === "kotoba"}">KOTOBA</button>
              <button type="button" class="specimen-tab ${specimenTab === "bunpou" ? "active" : ""}" data-specimen-tab="bunpou" role="tab" aria-selected="${specimenTab === "bunpou"}">BUNPOU</button>
            </div>
            <span class="mono-tag">BAB ${String(specimenLesson).padStart(2, "0")} · ${specimenLevel}</span>
          </div>
          ${renderSpecimenContent()}
        </div>
      </div>

      <dl class="ledger-strip" aria-label="Ringkasan progres hari ini">
        <div class="ledger-cell">
          <dt>Jatuh Tempo</dt>
          <dd class="accent-indigo">${srsSummary.dueCount}</dd>
          <span class="ledger-sub">${todayReviews} ulasan hari ini</span>
        </div>
        <div class="ledger-cell">
          <dt>Kanji Dikuasai</dt>
          <dd class="accent-matcha">${totalMastered}</dd>
          <span class="ledger-sub">${totalLearning} sedang belajar</span>
        </div>
        <div class="ledger-cell">
          <dt>Kotoba Selesai</dt>
          <dd class="accent-indigo">${kotobaMastered}</dd>
          <span class="ledger-sub">dari ${totalKotoba} kata</span>
        </div>
        <div class="ledger-cell">
          <dt>Bunpou Selesai</dt>
          <dd class="accent-vermilion">${bunpouMastered}</dd>
          <span class="ledger-sub">dari ${totalBunpou} soal</span>
        </div>
      </dl>

      ${
        leechCards.length > 0
          ? `
        <div class="leech-strip">
          <div class="leech-copy">
            <span class="leech-icon">${ICONS.alert}</span>
            <div>
              <strong>${leechCards.length} kartu sering lupa (Leech)</strong>
              <p class="muted">Sudah keliru 4 kali atau lebih.</p>
            </div>
          </div>
          <button id="dash-drill-leech" class="btn btn-vermilion btn-sm">Latih Sekarang</button>
        </div>
      `
          : ""
      }

      <div class="section-block">
        <div class="section-head">
          <h2>Latihan Cepat Kotoba &amp; Bunpou</h2>
          <div class="book-links">
            <button type="button" id="dash-open-kotoba-all" class="btn-link">Atur Kotoba ${ICONS.arrowRight}</button>
            <button type="button" id="dash-open-bunpou-all" class="btn-link">Atur Bunpou ${ICONS.arrowRight}</button>
          </div>
        </div>

        <div class="bunpou-quick-grid">
          <article class="quick-card">
            <div>
              <span class="mono-tag">KOTOBA · ${totalKotoba} KATA</span>
              <h3>Kuis Kosakata Cepat</h3>
              <p class="muted small-note">Hiragana, Katakana, &amp; kata ber-Kanji Bab 1–50.</p>
            </div>
            <button type="button" id="dash-quick-kotoba" class="btn btn-outline btn-sm">
              Mulai Kotoba ${ICONS.arrowRight}
            </button>
          </article>

          <article class="quick-card">
            <div>
              <span class="mono-tag">BUNPOU · ${totalBunpou} SOAL</span>
              <h3>Terjemahan &amp; Partikel</h3>
              <p class="muted small-note">Latihan pola kalimat &amp; partikelは・が・を・に・で.</p>
            </div>
            <div class="book-links">
              <button type="button" id="dash-quick-translate" class="btn btn-outline btn-sm">
                Terjemahan ${ICONS.arrowRight}
              </button>
              <button type="button" id="dash-quick-particle" class="btn btn-outline btn-sm">
                Partikel ${ICONS.arrowRight}
              </button>
            </div>
          </article>
        </div>
      </div>

      <div class="section-block">
        <div class="section-head">
          <h2>Progres Level</h2>
          <span class="mono-tag">${totalMastered} / ${allCards.length} KANJI</span>
        </div>

        <div class="books-grid">
          <article class="book-volume book-n5">
            <div class="book-head">
              <div>
                <span class="volume-label">DASAR · JLPT N5</span>
                <h3>Tingkat N5</h3>
                <p class="muted">Bab 01–25 · ${book1.total} kata ber-Kanji</p>
              </div>
              <div class="book-pct-wrap">
                <strong class="book-pct">${book1.masteredPct}<small>%</small></strong>
                <span class="book-pct-caption">selesai</span>
              </div>
            </div>

            <div class="progress-rail" aria-label="Progres JLPT N5 ${book1.masteredPct}%">
              <div class="progress-fill-learning" style="width:${book1.startedPct}%"></div>
              <div class="progress-fill-mastered" style="width:${book1.masteredPct}%"></div>
            </div>

            <div class="book-footer">
              <div class="book-stats-row">
                <span><i class="dot dot-mastered"></i>Dikuasai <b>${book1.mastered}</b></span>
                <span><i class="dot dot-learning"></i>Belajar <b>${book1.learning}</b></span>
                <span><i class="dot dot-new"></i>Baru <b>${book1.fresh}</b></span>
              </div>
              <div class="book-links">
                <button class="btn-link" data-quick-lesson="${nextN5Lesson}" data-quick-book="1">
                  Kanji Bab ${nextN5Lesson} ${ICONS.arrowRight}
                </button>
                <button class="btn-link" data-quick-kt-lesson="${nextN5Lesson}" data-quick-kt-book="1">
                  Kotoba Bab ${nextN5Lesson} ${ICONS.arrowRight}
                </button>
                <button class="btn-link" data-quick-bp-lesson="${nextN5Lesson}" data-quick-bp-book="1">
                  Bunpou Bab ${nextN5Lesson} ${ICONS.arrowRight}
                </button>
              </div>
            </div>
          </article>

          <article class="book-volume book-n4">
            <div class="book-head">
              <div>
                <span class="volume-label">LANJUTAN · JLPT N4</span>
                <h3>Tingkat N4</h3>
                <p class="muted">Bab 26–50 · ${book2.total} kata ber-Kanji</p>
              </div>
              <div class="book-pct-wrap">
                <strong class="book-pct">${book2.masteredPct}<small>%</small></strong>
                <span class="book-pct-caption">selesai</span>
              </div>
            </div>

            <div class="progress-rail" aria-label="Progres JLPT N4 ${book2.masteredPct}%">
              <div class="progress-fill-learning" style="width:${book2.startedPct}%"></div>
              <div class="progress-fill-mastered" style="width:${book2.masteredPct}%"></div>
            </div>

            <div class="book-footer">
              <div class="book-stats-row">
                <span><i class="dot dot-mastered"></i>Dikuasai <b>${book2.mastered}</b></span>
                <span><i class="dot dot-learning"></i>Belajar <b>${book2.learning}</b></span>
                <span><i class="dot dot-new"></i>Baru <b>${book2.fresh}</b></span>
              </div>
              <div class="book-links">
                <button class="btn-link" data-quick-lesson="${nextN4Lesson}" data-quick-book="2">
                  Kanji Bab ${nextN4Lesson} ${ICONS.arrowRight}
                </button>
                <button class="btn-link" data-quick-kt-lesson="${nextN4Lesson}" data-quick-kt-book="2">
                  Kotoba Bab ${nextN4Lesson} ${ICONS.arrowRight}
                </button>
                <button class="btn-link" data-quick-bp-lesson="${nextN4Lesson}" data-quick-bp-book="2">
                  Bunpou Bab ${nextN4Lesson} ${ICONS.arrowRight}
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>

      <div class="section-block">
        <div class="section-head">
          <div>
            <h2>Catatan 30 Hari</h2>
            <p class="muted small-note">Aktif ${reviewDaysCount} dari 30 hari terakhir.</p>
          </div>
          <div class="heatmap-legend" aria-label="Skala intensitas ulasan">
            <span>Sedikit</span>
            <span class="heat-swatch level-0"></span>
            <span class="heat-swatch level-1"></span>
            <span class="heat-swatch level-2"></span>
            <span class="heat-swatch level-3"></span>
            <span class="heat-swatch level-4"></span>
            <span>Banyak</span>
          </div>
        </div>

        <div class="heatmap-sheet">
          <div class="heatmap-grid" role="list">
            ${heatmap
              .map(
                (d, idx) => `
              <div class="heat-cell level-${d.level} ${idx === heatmap.length - 1 ? "is-today" : ""}" role="listitem" title="${escapeHtml(d.label)}: ${d.reviews} ulasan">
                <span class="heat-day-num">${d.key.slice(-2)}</span>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      </div>
    </section>
  `;

  container.querySelector("#dash-start-srs")?.addEventListener("click", () => {
    if (srsSummary.queue.length === 0) {
      actions.navigate("decks");
      return;
    }
    actions.startSession({
      cards: srsSummary.queue,
      mode: "srs",
      direction: state.picker.direction || "kanji_to_reading",
      title: "Review SRS Harian",
    });
  });

  container.querySelector("#dash-go-kotoba")?.addEventListener("click", () => {
    actions.navigate("kotoba");
  });

  container.querySelector("#dash-go-bunpou")?.addEventListener("click", () => {
    actions.navigate("bunpou");
  });

  container.querySelector("#dash-open-kotoba-all")?.addEventListener("click", () => {
    actions.navigate("kotoba", { forceSetup: true });
  });

  container.querySelector("#dash-open-bunpou-all")?.addEventListener("click", () => {
    actions.navigate("bunpou", { forceSetup: true });
  });

  container.querySelector("#dash-drill-leech")?.addEventListener("click", () => {
    actions.startSession({
      cards: leechCards,
      mode: "cram",
      direction: state.picker.direction || "kanji_to_reading",
      title: "Latihan Kartu Sulit (Leech)",
    });
  });

  container.querySelectorAll("[data-specimen-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      specimenTab = btn.dataset.specimenTab;
      renderDashboard(container, ctx);
    });
  });

  container.querySelector("[data-specimen-char]")?.addEventListener("click", (e) => {
    const ch = e.currentTarget.dataset.specimenChar;
    if (ch) openKanjiModal(ch, kanjiIndex, progress, kanjiDict);
  });

  container.querySelector("#specimen-kt-go")?.addEventListener("click", () => {
    if (!specimenKotoba) return;
    state.kotoba.bookTab = specimenKotoba.book;
    state.kotoba.selectedLessons = [specimenKotoba.lesson];
    actions.persistState();
    actions.navigate("kotoba", { forceSetup: true });
  });

  container.querySelector("#specimen-bp-go")?.addEventListener("click", () => {
    if (!specimenBunpou) return;
    state.bunpou.bookTab = specimenBunpou.book;
    state.bunpou.selectedLessons = [specimenBunpou.lesson];
    actions.persistState();
    actions.navigate("bunpou", { forceSetup: true });
  });

  container.querySelector("#dash-quick-kotoba")?.addEventListener("click", () => {
    const filtered = kotobaCards.filter((x) => activeKtSet.has(x.lesson));
    const source = filtered.length ? filtered : kotobaCards;
    const picked = fisherYatesShuffle(source).slice(0, Math.min(15, source.length));
    actions.startKotobaSession({
      items: picked,
      allPool: kotobaCards,
      mode: state.kotoba?.mode || "mc",
      direction: state.kotoba?.direction || "jp_to_id",
      showFurigana: state.kotoba?.showFurigana !== false,
      title: "Kotoba Cepat",
    });
  });

  const launchQuickBunpou = (type) => {
    const pool = type === "particle" ? particles : sentences;
    const filtered = pool.filter((x) => activeBpSet.has(x.lesson));
    const source = filtered.length ? filtered : pool;
    const picked = fisherYatesShuffle(source).slice(0, Math.min(10, source.length));
    actions.startBunpouSession({
      items: picked,
      allPool: pool,
      exerciseType: type,
      direction: state.bunpou?.direction || "id_to_jp",
      answerMode: type === "particle" ? "mc" : state.bunpou?.answerMode || "mc",
      showKana: state.bunpou?.showKana !== false,
      title: type === "particle" ? "Isi Partikel Cepat" : "Terjemahan Cepat",
    });
  };

  container.querySelector("#dash-quick-translate")?.addEventListener("click", () => {
    launchQuickBunpou("translate");
  });

  container.querySelector("#dash-quick-particle")?.addEventListener("click", () => {
    launchQuickBunpou("particle");
  });

  container.querySelectorAll("[data-quick-lesson]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lesson = Number(btn.dataset.quickLesson);
      const book = Number(btn.dataset.quickBook);
      state.picker.bookTab = book;
      state.picker.selectedLessons = [lesson];
      actions.persistState();
      actions.navigate("decks", { forceSetup: true });
    });
  });

  container.querySelectorAll("[data-quick-kt-lesson]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lesson = Number(btn.dataset.quickKtLesson);
      const book = Number(btn.dataset.quickKtBook);
      state.kotoba.bookTab = book;
      state.kotoba.selectedLessons = [lesson];
      actions.persistState();
      actions.navigate("kotoba", { forceSetup: true });
    });
  });

  container.querySelectorAll("[data-quick-bp-lesson]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lesson = Number(btn.dataset.quickBpLesson);
      const book = Number(btn.dataset.quickBpBook);
      state.bunpou.bookTab = book;
      state.bunpou.selectedLessons = [lesson];
      actions.persistState();
      actions.navigate("bunpou", { forceSetup: true });
    });
  });
}
