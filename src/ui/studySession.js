import { SECTION_LABELS, WORD_TYPE_LABELS } from "../core/dataset.js";
import { normalizeReading, romajiToHiragana } from "../core/romaji.js";
import { fisherYatesShuffle, generateMultipleChoices } from "../core/shuffle.js";
import { calculateNextState, previewRatings, RATING } from "../core/srs.js";
import { calculateStreak, recordActivity } from "../core/storage.js";
import { escapeHtml, ICONS, openKanjiModal } from "./utils.js";

const MODE_LABELS = {
  srs: "SRS Harian",
  cram: "Latihan Bebas",
  quiz_mc: "Pilihan Ganda",
  quiz_type: "Ketik Bacaan",
};

export function createStudySessionController(container, ctx, config) {
  const { allCards, kanjiIndex, kanjiDict, state, actions } = ctx;
  const { mode, direction, title } = config;

  let initialCards = fisherYatesShuffle(config.cards);
  if (mode !== "srs" && state.settings.batchLimit > 0) {
    initialCards = initialCards.slice(0, state.settings.batchLimit);
  }

  const session = {
    queue: [...initialCards],
    initialTotal: initialCards.length,
    index: 0,
    flipped: false,
    showHint: Boolean(state.settings.showContextFront),
    mcChoices: [],
    mcAnswered: null,
    typeResult: null,
    startedAt: Date.now(),
    totalAttempts: 0,
    correctAttempts: 0,
    missedMap: new Map(),
    requeuedIds: new Set(),
    finished: false,
  };

  const prepareCard = () => {
    session.flipped = false;
    session.showHint = Boolean(state.settings.showContextFront);
    session.mcAnswered = null;
    session.typeResult = null;
    const card = session.queue[session.index];
    if (card && mode === "quiz_mc") {
      session.mcChoices = generateMultipleChoices(card, allCards, direction, 4);
    }
  };

  const commitResult = (card, { isCorrect, srsRating = null, requeueOnMiss = false }) => {
    session.totalAttempts += 1;
    if (isCorrect) {
      session.correctAttempts += 1;
    } else {
      session.missedMap.set(card.id, card);
    }

    const prevState = state.progress[card.id];
    const isNewCard = !prevState || !prevState.totalReviews;

    if (mode === "srs" && srsRating !== null) {
      state.progress[card.id] = calculateNextState(prevState, srsRating);
    }

    recordActivity(state, { isCorrect, isNewCard: mode === "srs" && isNewCard });
    actions.persistState();
    actions.refreshHeader();

    if (!isCorrect && requeueOnMiss && !session.requeuedIds.has(card.id)) {
      session.requeuedIds.add(card.id);
      session.queue.push(card);
    }
  };

  const advance = () => {
    if (session.index + 1 >= session.queue.length) {
      session.finished = true;
      renderSummary();
    } else {
      session.index += 1;
      prepareCard();
      renderCurrent();
    }
  };

  const handleSrsRate = (rating) => {
    const card = session.queue[session.index];
    if (!card || !session.flipped) return;
    commitResult(card, {
      isCorrect: rating !== RATING.AGAIN,
      srsRating: rating,
      requeueOnMiss: true,
    });
    advance();
  };

  const handleCramRate = (remembered) => {
    const card = session.queue[session.index];
    if (!card || !session.flipped) return;
    commitResult(card, {
      isCorrect: remembered,
      requeueOnMiss: true,
    });
    advance();
  };

  const handleMcSelect = (choiceIndex) => {
    if (session.mcAnswered !== null) return;
    const card = session.queue[session.index];
    const chosen = session.mcChoices[choiceIndex];
    if (!card || !chosen) return;

    session.mcAnswered = choiceIndex;
    const isCorrect = chosen.id === card.id;
    commitResult(card, { isCorrect, requeueOnMiss: false });
    renderCurrent();
  };

  const handleTypeSubmit = (rawInput, gaveUp = false) => {
    if (session.typeResult !== null) {
      advance();
      return;
    }
    const card = session.queue[session.index];
    if (!card) return;
    const normalizedUser = normalizeReading(rawInput);
    const normalizedAnswer = normalizeReading(card.reading);
    const isCorrect = !gaveUp && normalizedUser.length > 0 && normalizedUser === normalizedAnswer;

    session.typeResult = {
      correct: isCorrect,
      userInput: gaveUp ? "(Menyerah)" : normalizedUser || "(Kosong)",
    };
    commitResult(card, { isCorrect, requeueOnMiss: false });
    renderCurrent();
  };

  const renderCardBackDetails = (card) => {
    const variantsHtml =
      card.kanji_variants && card.kanji_variants.length > 1
        ? `<div class="detail-line"><span class="detail-key">Varian</span><strong class="jp-text">${escapeHtml(
            card.kanji_variants.join("、 ")
          )}</strong></div>`
        : "";

    const dictHtml =
      state.settings.showDictForm && card.dictionary_form
        ? `<div class="detail-line"><span class="detail-key">Bentuk kamus</span><strong class="jp-text">${escapeHtml(
            card.dictionary_form
          )}</strong></div>`
        : "";

    const hintHtml = card.context_hint
      ? `<div class="detail-line"><span class="detail-key">Konteks</span><span class="jp-text context-inline">${escapeHtml(
          card.context_hint
        )}</span></div>`
      : "";

    const kanjiChips = (card.kanji_chars || [])
      .map(
        (ch) =>
          `<button type="button" class="kanji-chip jp-text" data-kanji-char="${escapeHtml(
            ch
          )}" title="Lihat kata lain dengan Kanji ${escapeHtml(ch)}">${escapeHtml(ch)}</button>`
      )
      .join("");

    return `
      <div class="card-details">
        <div class="detail-meta-strip">
          <span class="mono-tag">BAB ${String(card.lesson).padStart(2, "0")} · ${card.jlpt_level}</span>
          <span class="meta-dot" aria-hidden="true">·</span>
          <span>${WORD_TYPE_LABELS[card.word_type] || card.word_type}</span>
          ${card.section !== "kotoba" ? `<span class="meta-dot" aria-hidden="true">·</span><span>${SECTION_LABELS[card.section]}</span>` : ""}
        </div>
        ${variantsHtml}
        ${dictHtml}
        ${hintHtml}
        ${
          kanjiChips
            ? `<div class="detail-kanji-row">
                <span class="detail-key">Huruf Kanji</span>
                <div class="kanji-char-chips">${kanjiChips}</div>
              </div>`
            : ""
        }
      </div>
    `;
  };

  const bindKanjiChips = () => {
    container.querySelectorAll("[data-kanji-char]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        openKanjiModal(btn.dataset.kanjiChar, kanjiIndex, state.progress, kanjiDict);
      });
    });
  };

  const renderCurrent = () => {
    const card = session.queue[session.index];
    if (!card) {
      session.finished = true;
      renderSummary();
      return;
    }

    const pct = Math.round((session.index / session.queue.length) * 100);
    const accuracy =
      session.totalAttempts > 0
        ? Math.round((session.correctAttempts / session.totalAttempts) * 100)
        : 100;

    let bodyHtml = "";

    if (mode === "srs" || mode === "cram") {
      const frontMain = direction === "reading_to_kanji" ? card.reading : card.kanji;
      const frontPrompt =
        direction === "reading_to_kanji"
          ? "Ingat bentuk Kanjinya"
          : "Ingat bacaan & artinya";

      const previews = mode === "srs" ? previewRatings(state.progress[card.id]) : [];

      bodyHtml = `
        <div class="flashcard ${session.flipped ? "is-flipped" : ""}">
          <div class="flashcard-top-meta">
            <span class="mono-tag">BAB ${String(card.lesson).padStart(2, "0")} · ${card.jlpt_level}</span>
            ${
              card.context_hint
                ? `<button type="button" id="toggle-hint-btn" class="btn btn-xs btn-ghost">
                    ${session.showHint ? "Sembunyikan konteks" : "Tampilkan konteks"}
                  </button>`
                : ""
            }
          </div>

          <div class="flashcard-prompt muted">${frontPrompt}</div>
          <div class="flashcard-stage-word">
            <div class="flashcard-main jp-text">${escapeHtml(frontMain)}</div>
          </div>

          ${
            card.context_hint && session.showHint && !session.flipped
              ? `<div class="flashcard-hint jp-text">${escapeHtml(card.context_hint)}</div>`
              : ""
          }

          ${
            !session.flipped
              ? `
                <div class="flashcard-flip-wrap">
                  <button type="button" id="flip-card-btn" class="btn btn-primary btn-lg btn-block">
                    Buka Jawaban
                  </button>
                </div>
              `
              : `
                <div class="flashcard-answer">
                  <div class="answer-divider"></div>
                  ${
                    direction === "reading_to_kanji"
                      ? `<div class="answer-kanji jp-text">${escapeHtml(card.kanji)}</div>`
                      : `<div class="answer-reading jp-text">${escapeHtml(card.reading)}</div>`
                  }
                  <div class="answer-meaning">${escapeHtml(card.meaning_id)}</div>
                  ${renderCardBackDetails(card)}
                </div>
              `
          }
        </div>

        ${
          session.flipped
            ? mode === "srs"
              ? `
                <div class="rating-bar rating-4">
                  <button type="button" class="rate-btn rate-again" data-rate="1">
                    <span class="rate-key">1</span>
                    <strong>Lupa</strong>
                    <small>${previews[0].intervalText}</small>
                  </button>
                  <button type="button" class="rate-btn rate-hard" data-rate="2">
                    <span class="rate-key">2</span>
                    <strong>Sulit</strong>
                    <small>${previews[1].intervalText}</small>
                  </button>
                  <button type="button" class="rate-btn rate-good" data-rate="3">
                    <span class="rate-key">3</span>
                    <strong>Ingat</strong>
                    <small>${previews[2].intervalText}</small>
                  </button>
                  <button type="button" class="rate-btn rate-easy" data-rate="4">
                    <span class="rate-key">4</span>
                    <strong>Mudah</strong>
                    <small>${previews[3].intervalText}</small>
                  </button>
                </div>
              `
              : `
                <div class="rating-bar rating-2">
                  <button type="button" class="rate-btn rate-again" data-cram="0">
                    <span class="rate-key">1</span>
                    <strong>Belum Hafal</strong>
                    <small>Ulang di akhir sesi</small>
                  </button>
                  <button type="button" class="rate-btn rate-good" data-cram="1">
                    <span class="rate-key">2</span>
                    <strong>Sudah Hafal</strong>
                    <small>Lanjut kartu berikut</small>
                  </button>
                </div>
              `
            : ""
        }
      `;
    } else if (mode === "quiz_mc") {
      const questionMain = direction === "reading_to_kanji" ? card.reading : card.kanji;
      const questionSub =
        direction === "reading_to_kanji"
          ? `Arti: ${card.meaning_id}`
          : card.context_hint && session.showHint
            ? card.context_hint
            : "Pilih bacaan dan arti yang tepat";

      const answered = session.mcAnswered !== null;

      bodyHtml = `
        <div class="flashcard quiz-card">
          <div class="flashcard-top-meta">
            <span class="mono-tag">BAB ${String(card.lesson).padStart(2, "0")} · ${card.jlpt_level}</span>
            <span class="mono-tag">${WORD_TYPE_LABELS[card.word_type] || card.word_type}</span>
          </div>
          <div class="flashcard-stage-word">
            <div class="flashcard-main jp-text">${escapeHtml(questionMain)}</div>
          </div>
          <div class="flashcard-hint">${escapeHtml(questionSub)}</div>

          <div class="mc-grid">
            ${session.mcChoices
              .map((opt, idx) => {
                let stateCls = "";
                if (answered) {
                  if (opt.id === card.id) stateCls = "is-correct";
                  else if (idx === session.mcAnswered) stateCls = "is-wrong";
                  else stateCls = "is-dim";
                }
                return `
                  <button type="button" class="mc-option ${stateCls}" data-mc-idx="${idx}" ${answered ? "disabled" : ""}>
                    <span class="mc-key">${idx + 1}</span>
                    <span class="mc-text">
                      ${
                        direction === "reading_to_kanji"
                          ? `<strong class="jp-text mc-primary">${escapeHtml(opt.kanji)}</strong>`
                          : `<strong class="jp-text mc-primary">${escapeHtml(opt.reading)}</strong>
                             <span class="mc-secondary">${escapeHtml(opt.meaning_id)}</span>`
                      }
                    </span>
                  </button>
                `;
              })
              .join("")}
          </div>

          ${
            answered
              ? `
                <div class="quiz-feedback ${
                  session.mcChoices[session.mcAnswered]?.id === card.id ? "feedback-ok" : "feedback-bad"
                }">
                  <strong class="feedback-headline">${
                    session.mcChoices[session.mcAnswered]?.id === card.id
                      ? "Benar"
                      : `Belum tepat — jawaban: ${escapeHtml(card.kanji)} (${escapeHtml(card.reading)})`
                  }</strong>
                  ${renderCardBackDetails(card)}
                  <button type="button" id="next-card-btn" class="btn btn-primary btn-block">
                    Lanjut
                  </button>
                </div>
              `
              : ""
          }
        </div>
      `;
    } else if (mode === "quiz_type") {
      const answered = session.typeResult !== null;

      bodyHtml = `
        <div class="flashcard quiz-card">
          <div class="flashcard-top-meta">
            <span class="mono-tag">BAB ${String(card.lesson).padStart(2, "0")} · ${card.jlpt_level}</span>
            <span class="mono-tag">${WORD_TYPE_LABELS[card.word_type] || card.word_type}</span>
          </div>
          <div class="flashcard-prompt muted">Ketik bacaan Hiragana (romaji otomatis berubah jadi ひらがな)</div>
          <div class="flashcard-stage-word">
            <div class="flashcard-main jp-text">${escapeHtml(card.kanji)}</div>
          </div>
          ${
            card.context_hint
              ? `<div class="flashcard-hint jp-text">${escapeHtml(card.context_hint)}</div>`
              : ""
          }

          ${
            !answered
              ? `
                <form id="type-quiz-form" class="type-form" autocomplete="off">
                  <input
                    id="type-quiz-input"
                    type="text"
                    class="type-input jp-text"
                    placeholder="tabemasu → たべます"
                    autocapitalize="none"
                    autocorrect="off"
                    spellcheck="false"
                  />
                  <div class="type-actions">
                    <button type="submit" class="btn btn-primary btn-lg">Periksa</button>
                    <button type="button" id="type-giveup-btn" class="btn btn-outline">Buka Jawaban</button>
                  </div>
                </form>
              `
              : `
                <div class="quiz-feedback ${session.typeResult.correct ? "feedback-ok" : "feedback-bad"}">
                  <strong class="feedback-headline">${
                    session.typeResult.correct
                      ? "Tepat"
                      : `Jawaban Anda: ${escapeHtml(session.typeResult.userInput)}`
                  }</strong>
                  <div class="answer-reading jp-text">${escapeHtml(card.reading)}</div>
                  <div class="answer-meaning">${escapeHtml(card.meaning_id)}</div>
                  ${renderCardBackDetails(card)}
                  <button type="button" id="next-card-btn" class="btn btn-primary btn-block">
                    Lanjut
                  </button>
                </div>
              `
          }
        </div>
      `;
    }

    container.innerHTML = `
      <section class="study-view">
        <div class="study-header">
          <button type="button" id="exit-study-btn" class="btn btn-sm btn-ghost">
            ${ICONS.arrowLeft} Keluar
          </button>
          <div class="study-title-group">
            <strong>${escapeHtml(title)}</strong>
            <span class="mono-tag">${MODE_LABELS[mode]}</span>
          </div>
          <div class="study-counter">
            <span>${session.index + 1}/${session.queue.length}</span>
            <span class="muted">· ${accuracy}%</span>
          </div>
        </div>
        <div class="study-progress-track">
          <div class="study-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="study-stage">
          ${bodyHtml}
        </div>
      </section>
    `;

    container.querySelector("#exit-study-btn")?.addEventListener("click", () => {
      actions.exitSession("kanji", "decks");
    });

    container.querySelector("#flip-card-btn")?.addEventListener("click", () => {
      session.flipped = true;
      renderCurrent();
    });

    container.querySelector("#toggle-hint-btn")?.addEventListener("click", () => {
      session.showHint = !session.showHint;
      renderCurrent();
    });

    container.querySelectorAll("[data-rate]").forEach((btn) => {
      btn.addEventListener("click", () => handleSrsRate(Number(btn.dataset.rate)));
    });

    container.querySelectorAll("[data-cram]").forEach((btn) => {
      btn.addEventListener("click", () => handleCramRate(btn.dataset.cram === "1"));
    });

    container.querySelectorAll("[data-mc-idx]").forEach((btn) => {
      btn.addEventListener("click", () => handleMcSelect(Number(btn.dataset.mcIdx)));
    });

    container.querySelector("#next-card-btn")?.addEventListener("click", () => advance());

    const typeInput = container.querySelector("#type-quiz-input");
    if (typeInput) {
      typeInput.focus();
      typeInput.addEventListener("input", () => {
        const converted = romajiToHiragana(typeInput.value, false);
        if (converted !== typeInput.value) {
          typeInput.value = converted;
        }
      });
      container.querySelector("#type-quiz-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        handleTypeSubmit(typeInput.value, false);
      });
      container.querySelector("#type-giveup-btn")?.addEventListener("click", () => {
        handleTypeSubmit("", true);
      });
    }

    bindKanjiChips();
  };

  const renderSummary = () => {
    const elapsedSec = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));
    const mins = Math.floor(elapsedSec / 60);
    const secs = elapsedSec % 60;
    const durationText = mins > 0 ? `${mins}m ${secs}d` : `${secs} detik`;
    const accuracy =
      session.totalAttempts > 0
        ? Math.round((session.correctAttempts / session.totalAttempts) * 100)
        : 100;
    const missedList = [...session.missedMap.values()];
    const streak = calculateStreak(state.dailyLog);

    container.innerHTML = `
      <section class="summary-view paper-panel">
        <div class="summary-hero">
          <div class="summary-hanko" aria-hidden="true">完</div>
          <h1>Sesi Selesai</h1>
          <p class="muted">${escapeHtml(title)} · ${MODE_LABELS[mode]}</p>
        </div>

        <dl class="ledger-strip summary-ledger">
          <div class="ledger-cell">
            <dt>Kartu</dt>
            <dd>${session.initialTotal}</dd>
          </div>
          <div class="ledger-cell">
            <dt>Akurasi</dt>
            <dd class="${accuracy >= 75 ? "accent-matcha" : "accent-vermilion"}">${accuracy}%</dd>
          </div>
          <div class="ledger-cell">
            <dt>Durasi</dt>
            <dd>${durationText}</dd>
          </div>
          <div class="ledger-cell">
            <dt>Streak</dt>
            <dd class="accent-vermilion">${streak} hari</dd>
          </div>
        </dl>

        ${
          missedList.length > 0
            ? `
              <div class="missed-section">
                <div class="missed-head">
                  <h2>Perlu Diulang (${missedList.length})</h2>
                  <button type="button" id="retry-missed-btn" class="btn btn-vermilion btn-sm">
                    Ulang Kartu Salah
                  </button>
                </div>
                <div class="missed-list">
                  ${missedList
                    .map(
                      (c) => `
                    <div class="missed-item">
                      <div>
                        <span class="jp-text missed-kanji">${escapeHtml(c.kanji)}</span>
                        <span class="jp-text missed-reading">${escapeHtml(c.reading)}</span>
                      </div>
                      <span class="missed-meaning">${escapeHtml(c.meaning_id)}</span>
                    </div>
                  `
                    )
                    .join("")}
                </div>
              </div>
            `
            : `<div class="perfect-banner">${ICONS.check}<span>Semua kartu pada sesi ini dijawab tepat.</span></div>`
        }

        <div class="summary-actions">
          <button type="button" id="sum-decks-btn" class="btn btn-primary btn-lg">Pilih Bab Lain</button>
          <button type="button" id="sum-home-btn" class="btn btn-outline btn-lg">Kembali ke Beranda</button>
        </div>
      </section>
    `;

    container.querySelector("#retry-missed-btn")?.addEventListener("click", () => {
      actions.startSession({
        cards: missedList,
        mode: mode === "srs" ? "cram" : mode,
        direction,
        title: `Ulang Cepat (${missedList.length} kata)`,
      });
    });

    container.querySelector("#sum-decks-btn")?.addEventListener("click", () => {
      actions.exitSession("kanji", "decks");
    });

    container.querySelector("#sum-home-btn")?.addEventListener("click", () => {
      actions.exitSession("kanji", "dashboard");
    });
  };

  const onKeyDown = (e) => {
    const modal = document.getElementById("modal-backdrop");
    if (modal && !modal.classList.contains("hidden")) return;
    if (session.finished) return;

    const tag = (e.target?.tagName || "").toLowerCase();
    const isInput = tag === "input" || tag === "textarea";

    if (e.key === "Escape") {
      e.preventDefault();
      actions.exitSession("kanji", "decks");
      return;
    }

    if (mode === "quiz_type") {
      if (e.key === "Enter" && session.typeResult !== null) {
        e.preventDefault();
        advance();
      }
      return;
    }

    if (isInput) return;

    if (mode === "quiz_mc") {
      if (session.mcAnswered === null) {
        const num = Number(e.key);
        if (num >= 1 && num <= session.mcChoices.length) {
          e.preventDefault();
          handleMcSelect(num - 1);
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        advance();
      }
      return;
    }

    if (e.key === " " || e.key === "Enter") {
      if (!session.flipped) {
        e.preventDefault();
        session.flipped = true;
        renderCurrent();
      }
    } else if (e.key.toLowerCase() === "h") {
      const card = session.queue[session.index];
      if (card?.context_hint) {
        e.preventDefault();
        session.showHint = !session.showHint;
        renderCurrent();
      }
    } else if (session.flipped) {
      if (mode === "srs" && ["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        handleSrsRate(Number(e.key));
      } else if (mode === "cram" && ["1", "2"].includes(e.key)) {
        e.preventDefault();
        handleCramRate(e.key === "2");
      }
    }
  };

  let mounted = false;

  const mount = (nextContainer = container) => {
    container = nextContainer;
    if (session.finished) renderSummary();
    else renderCurrent();
    if (!mounted) {
      window.addEventListener("keydown", onKeyDown);
      mounted = true;
    }
  };

  const unmount = () => {
    if (mounted) {
      window.removeEventListener("keydown", onKeyDown);
      mounted = false;
    }
  };

  prepareCard();
  mount(container);

  return {
    mount,
    unmount,
    isFinished() {
      return session.finished;
    },
    destroy() {
      unmount();
    },
  };
}
