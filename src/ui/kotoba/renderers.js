import { SECTION_LABELS, WORD_TYPE_LABELS } from "../../core/dataset.js";
import { calculateStreak } from "../../core/storage.js";
import { escapeHtml, ICONS } from "../utils.js";

function renderKotobaDetails(item) {
  const hasSeparateReading = item.kanji !== item.reading;
  return `
    <div class="card-details">
      <div class="detail-meta-strip">
        <span class="mono-tag">BAB ${String(item.lesson).padStart(2, "0")} · ${item.jlpt_level}</span>
        <span class="meta-dot" aria-hidden="true">·</span>
        <span>${WORD_TYPE_LABELS[item.word_type] || item.word_type}</span>
        ${item.section !== "kotoba" ? `<span class="meta-dot" aria-hidden="true">·</span><span>${SECTION_LABELS[item.section] || item.section}</span>` : ""}
      </div>
      <div class="detail-line">
        <span class="detail-key">Kata</span>
        <strong class="jp-text">${escapeHtml(item.kanji)}</strong>
      </div>
      ${
        hasSeparateReading
          ? `<div class="detail-line">
              <span class="detail-key">Bacaan</span>
              <span class="jp-text">${escapeHtml(item.reading)}</span>
            </div>`
          : ""
      }
      <div class="detail-line">
        <span class="detail-key">Arti</span>
        <span>${escapeHtml(item.meaning_id)}</span>
      </div>
      ${
        item.dictionary_form
          ? `<div class="detail-line">
              <span class="detail-key">Bentuk kamus</span>
              <span class="jp-text">${escapeHtml(item.dictionary_form)}</span>
            </div>`
          : ""
      }
    </div>
  `;
}

export function renderKotobaFlashcard(item, session, direction, showFurigana) {
  const isJpToId = direction === "jp_to_id";
  const hasSeparateReading = item.kanji !== item.reading;

  return `
    <div class="flashcard ${session.flipped ? "is-flipped" : ""}">
      <div class="flashcard-top-meta">
        <span class="mono-tag">BAB ${String(item.lesson).padStart(2, "0")} · ${item.jlpt_level}</span>
        <span class="mono-tag">${WORD_TYPE_LABELS[item.word_type] || item.word_type}</span>
      </div>

      <div class="flashcard-prompt muted">${
        isJpToId ? "Ingat arti bahasa Indonesianya" : "Ingat kosakata bahasa Jepangnya"
      }</div>

      ${
        isJpToId
          ? `
            <div class="flashcard-stage-word">
              <div class="flashcard-main jp-text">${escapeHtml(item.kanji)}</div>
            </div>
            ${
              showFurigana && hasSeparateReading
                ? `<div class="bunpou-kana jp-text">${escapeHtml(item.reading)}</div>`
                : ""
            }
          `
          : `<div class="bunpou-sentence bunpou-sentence-id">${escapeHtml(item.meaning_id)}</div>`
      }

      ${
        !session.flipped
          ? `
            <div class="flashcard-flip-wrap">
              <button type="button" id="kt-flip-btn" class="btn btn-primary btn-lg btn-block">
                Buka Jawaban
              </button>
            </div>
          `
          : `
            <div class="flashcard-answer">
              <div class="answer-divider"></div>
              ${
                isJpToId
                  ? `
                    ${hasSeparateReading ? `<div class="answer-reading jp-text">${escapeHtml(item.reading)}</div>` : ""}
                    <div class="answer-meaning">${escapeHtml(item.meaning_id)}</div>
                  `
                  : `
                    <div class="answer-kanji jp-text">${escapeHtml(item.kanji)}</div>
                    ${hasSeparateReading ? `<div class="answer-reading jp-text">${escapeHtml(item.reading)}</div>` : ""}
                  `
              }
              ${renderKotobaDetails(item)}
            </div>
          `
      }
    </div>

    ${
      session.flipped
        ? `
          <div class="rating-bar rating-2">
            <button type="button" class="rate-btn rate-again" data-kt-rate="0">
              <span class="rate-key">1</span>
              <strong>Belum Hafal</strong>
              <small>Ulang di akhir sesi</small>
            </button>
            <button type="button" class="rate-btn rate-good" data-kt-rate="1">
              <span class="rate-key">2</span>
              <strong>Sudah Hafal</strong>
              <small>Lanjut kata berikut</small>
            </button>
          </div>
        `
        : ""
    }
  `;
}

export function renderKotobaMcCard(item, session, direction, showFurigana) {
  const answered = session.mcAnswered !== null;
  const isCorrect = answered && session.mcChoices[session.mcAnswered]?.id === item.id;
  const isJpToId = direction === "jp_to_id";
  const hasSeparateReading = item.kanji !== item.reading;

  return `
    <div class="flashcard quiz-card">
      <div class="flashcard-top-meta">
        <span class="mono-tag">BAB ${String(item.lesson).padStart(2, "0")} · ${item.jlpt_level}</span>
        <span class="mono-tag">${WORD_TYPE_LABELS[item.word_type] || item.word_type}</span>
      </div>

      <div class="flashcard-prompt muted">${
        isJpToId ? "Pilih arti bahasa Indonesia yang tepat" : "Pilih kosakata bahasa Jepang yang tepat"
      }</div>

      ${
        isJpToId
          ? `
            <div class="flashcard-stage-word">
              <div class="flashcard-main jp-text">${escapeHtml(item.kanji)}</div>
            </div>
            ${
              showFurigana && hasSeparateReading
                ? `<div class="bunpou-kana jp-text">${escapeHtml(item.reading)}</div>`
                : ""
            }
          `
          : `<div class="bunpou-sentence bunpou-sentence-id">${escapeHtml(item.meaning_id)}</div>`
      }

      <div class="mc-grid">
        ${session.mcChoices
          .map((opt, idx) => {
            let stateCls = "";
            if (answered) {
              if (opt.id === item.id) stateCls = "is-correct";
              else if (idx === session.mcAnswered) stateCls = "is-wrong";
              else stateCls = "is-dim";
            }
            const optHasReading = opt.kanji !== opt.reading;
            return `
              <button type="button" class="mc-option ${stateCls}" data-kt-mc="${idx}" ${answered ? "disabled" : ""}>
                <span class="mc-key">${idx + 1}</span>
                <span class="mc-text">
                  ${
                    isJpToId
                      ? `<strong class="mc-primary">${escapeHtml(opt.meaning_id)}</strong>`
                      : `<strong class="jp-text mc-primary">${escapeHtml(opt.kanji)}</strong>
                         ${showFurigana && optHasReading ? `<span class="mc-secondary jp-text">${escapeHtml(opt.reading)}</span>` : ""}`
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
            <div class="quiz-feedback ${isCorrect ? "feedback-ok" : "feedback-bad"}">
              <strong class="feedback-headline">${isCorrect ? "Benar" : "Belum tepat"}</strong>
              ${renderKotobaDetails(item)}
              <button type="button" id="kt-next-btn" class="btn btn-primary btn-block">
                Lanjut
              </button>
            </div>
          `
          : ""
      }
    </div>
  `;
}

export function renderKotobaTypeCard(item, session, direction, showFurigana) {
  const answered = session.typeResult !== null;
  const isJpToId = direction === "jp_to_id";
  const hasSeparateReading = item.kanji !== item.reading;

  return `
    <div class="flashcard quiz-card">
      <div class="flashcard-top-meta">
        <span class="mono-tag">BAB ${String(item.lesson).padStart(2, "0")} · ${item.jlpt_level}</span>
        <span class="mono-tag">${WORD_TYPE_LABELS[item.word_type] || item.word_type}</span>
      </div>

      <div class="flashcard-prompt muted">${
        isJpToId
          ? "Ketik arti kata ini dalam bahasa Indonesia"
          : "Ketik kosakata Jepangnya (romaji otomatis berubah jadi ひらがな)"
      }</div>

      ${
        isJpToId
          ? `
            <div class="flashcard-stage-word">
              <div class="flashcard-main jp-text">${escapeHtml(item.kanji)}</div>
            </div>
            ${
              showFurigana && hasSeparateReading
                ? `<div class="bunpou-kana jp-text">${escapeHtml(item.reading)}</div>`
                : ""
            }
          `
          : `<div class="bunpou-sentence bunpou-sentence-id">${escapeHtml(item.meaning_id)}</div>`
      }

      ${
        !answered
          ? `
            <form id="kt-type-form" class="type-form" autocomplete="off">
              <input
                id="kt-type-input"
                type="text"
                class="type-input ${!isJpToId ? "jp-text" : ""}"
                placeholder="${isJpToId ? "Ketik arti bahasa Indonesia..." : "kaban → かばん"}"
                autocapitalize="none"
                autocorrect="off"
                spellcheck="false"
              />
              <div class="type-actions">
                <button type="submit" class="btn btn-primary btn-lg">Periksa</button>
                <button type="button" id="kt-type-giveup" class="btn btn-outline">Buka Jawaban</button>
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
              ${renderKotobaDetails(item)}
              <div class="feedback-action-row">
                ${
                  !session.typeResult.correct
                    ? `<button type="button" id="kt-override-ok" class="btn btn-outline btn-sm">${
                        isJpToId ? "Arti Saya Sama (Tandai Benar)" : "Jawaban Saya Benar (Tandai Benar)"
                      }</button>`
                    : ""
                }
                <button type="button" id="kt-next-btn" class="btn btn-primary btn-block">
                  Lanjut
                </button>
              </div>
            </div>
          `
      }
    </div>
  `;
}

export function renderKotobaSummaryHtml({ session, state, title, modeBadge }) {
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

  return `
    <section class="summary-view paper-panel">
      <div class="summary-hero">
        <div class="summary-hanko" aria-hidden="true">完</div>
        <h1>Latihan Kotoba Selesai</h1>
        <p class="muted">${escapeHtml(title)} · ${escapeHtml(modeBadge)}</p>
      </div>

      <dl class="ledger-strip summary-ledger">
        <div class="ledger-cell">
          <dt>Kata</dt>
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
                <button type="button" id="kt-retry-missed" class="btn btn-vermilion btn-sm">
                  Ulang Kata Salah
                </button>
              </div>
              <div class="missed-list">
                ${missedList
                  .map(
                    (m) => `
                      <div class="missed-item">
                        <div>
                          <span class="jp-text missed-kanji">${escapeHtml(m.kanji)}</span>
                          ${m.kanji !== m.reading ? `<span class="jp-text missed-reading">${escapeHtml(m.reading)}</span>` : ""}
                        </div>
                        <span class="missed-meaning">${escapeHtml(m.meaning_id)}</span>
                      </div>
                    `
                  )
                  .join("")}
              </div>
            </div>
          `
          : `<div class="perfect-banner">${ICONS.check}<span>Semua kosakata pada sesi ini dijawab tepat.</span></div>`
      }

      <div class="summary-actions">
        <button type="button" id="kt-back-setup" class="btn btn-primary btn-lg">Latihan Kotoba Lain</button>
        <button type="button" id="kt-back-home" class="btn btn-outline btn-lg">Kembali ke Beranda</button>
      </div>
    </section>
  `;
}
