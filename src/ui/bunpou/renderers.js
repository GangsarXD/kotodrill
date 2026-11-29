import { calculateStreak } from "../../core/storage.js";
import { escapeHtml, ICONS } from "../utils.js";

function renderSentenceDetails(item) {
  return `
    <div class="card-details">
      <div class="detail-meta-strip">
        <span class="mono-tag">BAB ${String(item.lesson).padStart(2, "0")} · ${item.jlpt_level}</span>
        <span class="meta-dot" aria-hidden="true">·</span>
        <span class="jp-text">${escapeHtml(item.pattern)}</span>
      </div>
      <div class="detail-line">
        <span class="detail-key">Jepang</span>
        <strong class="jp-text">${escapeHtml(item.jp)}</strong>
      </div>
      <div class="detail-line">
        <span class="detail-key">Bacaan</span>
        <span class="jp-text">${escapeHtml(item.kana)}</span>
      </div>
      <div class="detail-line">
        <span class="detail-key">Indonesia</span>
        <span>${escapeHtml(item.id_text)}</span>
      </div>
      <div class="detail-line">
        <span class="detail-key">Catatan</span>
        <span class="muted">${escapeHtml(item.note)}</span>
      </div>
    </div>
  `;
}

export function renderParticleCard(item, session, showKana) {
  const answered = session.mcAnswered !== null;
  const isCorrect = answered && session.mcChoices[session.mcAnswered] === item.answer;
  const slotHtml = answered
    ? `<span class="particle-slot ${isCorrect ? "slot-ok" : "slot-bad"}">${escapeHtml(item.answer)}</span>`
    : `<span class="particle-slot slot-empty" aria-label="bagian kosong">？</span>`;

  const maskedKana = item.kana ? item.kana.replace(/（[^）]+）/, "（　）") : "";

  return `
    <div class="flashcard quiz-card">
      <div class="flashcard-top-meta">
        <span class="mono-tag">BAB ${String(item.lesson).padStart(2, "0")} · ${item.jlpt_level}</span>
        <span class="mono-tag">PARTIKEL</span>
      </div>

      <div class="flashcard-prompt muted">Pilih partikel yang tepat untuk melengkapi kalimat</div>
      <div class="bunpou-sentence jp-text">
        ${escapeHtml(item.before)}${slotHtml}${escapeHtml(item.after)}
      </div>
      ${showKana ? `<div class="bunpou-kana jp-text">${escapeHtml(answered ? item.kana : maskedKana)}</div>` : ""}
      <div class="bunpou-sub-meaning">${escapeHtml(item.meaning_id)}</div>

      <div class="mc-grid mc-particles">
        ${session.mcChoices
          .map((opt, idx) => {
            let stateCls = "";
            if (answered) {
              if (opt === item.answer) stateCls = "is-correct";
              else if (idx === session.mcAnswered) stateCls = "is-wrong";
              else stateCls = "is-dim";
            }
            return `
              <button type="button" class="mc-option mc-particle-btn ${stateCls}" data-bp-mc="${idx}" ${answered ? "disabled" : ""}>
                <span class="mc-key">${idx + 1}</span>
                <strong class="jp-text mc-primary">${escapeHtml(opt)}</strong>
              </button>
            `;
          })
          .join("")}
      </div>

      ${
        answered
          ? `
            <div class="quiz-feedback ${isCorrect ? "feedback-ok" : "feedback-bad"}">
              <strong class="feedback-headline">${
                isCorrect
                  ? `Benar — partikel 「${escapeHtml(item.answer)}」`
                  : `Belum tepat — partikel yang benar: 「${escapeHtml(item.answer)}」`
              }</strong>
              <div class="card-details">
                <div class="detail-line">
                  <span class="detail-key">Kalimat</span>
                  <strong class="jp-text">${escapeHtml(item.before + item.answer + item.after)}</strong>
                </div>
                <div class="detail-line">
                  <span class="detail-key">Bacaan</span>
                  <span class="jp-text">${escapeHtml(item.kana)}</span>
                </div>
                <div class="detail-line">
                  <span class="detail-key">Alasan</span>
                  <span class="muted">${escapeHtml(item.note)}</span>
                </div>
              </div>
              <button type="button" id="bp-next-btn" class="btn btn-primary btn-block">
                Lanjut
              </button>
            </div>
          `
          : ""
      }
    </div>
  `;
}

export function renderMcSentenceCard(item, session, direction, showKana) {
  const answered = session.mcAnswered !== null;
  const isCorrect = answered && session.mcChoices[session.mcAnswered]?.id === item.id;
  const isIdToJp = direction === "id_to_jp";

  return `
    <div class="flashcard quiz-card">
      <div class="flashcard-top-meta">
        <span class="mono-tag">BAB ${String(item.lesson).padStart(2, "0")} · ${item.jlpt_level}</span>
        <span class="mono-tag">${isIdToJp ? "ID → JEPANG" : "JEPANG → ID"}</span>
      </div>

      <div class="flashcard-prompt muted">${
        isIdToJp ? "Pilih terjemahan bahasa Jepang yang tepat" : "Pilih arti bahasa Indonesia yang tepat"
      }</div>
      <div class="bunpou-sentence ${isIdToJp ? "bunpou-sentence-id" : "jp-text"}">
        ${escapeHtml(isIdToJp ? item.id_text : item.jp)}
      </div>
      ${!isIdToJp && showKana ? `<div class="bunpou-kana jp-text">${escapeHtml(item.kana)}</div>` : ""}

      <div class="mc-grid mc-sentences">
        ${session.mcChoices
          .map((opt, idx) => {
            let stateCls = "";
            if (answered) {
              if (opt.id === item.id) stateCls = "is-correct";
              else if (idx === session.mcAnswered) stateCls = "is-wrong";
              else stateCls = "is-dim";
            }
            return `
              <button type="button" class="mc-option ${stateCls}" data-bp-mc="${idx}" ${answered ? "disabled" : ""}>
                <span class="mc-key">${idx + 1}</span>
                <span class="mc-text">
                  ${
                    isIdToJp
                      ? `<strong class="jp-text mc-primary">${escapeHtml(opt.jp)}</strong>
                         ${showKana ? `<span class="mc-secondary jp-text">${escapeHtml(opt.kana)}</span>` : ""}`
                      : `<strong class="mc-primary">${escapeHtml(opt.id_text)}</strong>`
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
              ${renderSentenceDetails(item)}
              <button type="button" id="bp-next-btn" class="btn btn-primary btn-block">
                Lanjut
              </button>
            </div>
          `
          : ""
      }
    </div>
  `;
}

export function renderArrangeCard(item, session, direction, showKana) {
  const answered = session.arrangeResult !== null;
  const isIdToJp = direction === "id_to_jp";
  const pickedIds = new Set(session.arrangePicked.map((c) => c.id));

  return `
    <div class="flashcard quiz-card">
      <div class="flashcard-top-meta">
        <span class="mono-tag">BAB ${String(item.lesson).padStart(2, "0")} · ${item.jlpt_level}</span>
        <button type="button" id="bp-hint-btn" class="btn btn-xs btn-ghost">
          ${session.showPatternHint ? "Sembunyikan pola" : "Petunjuk pola"}
        </button>
      </div>

      <div class="flashcard-prompt muted">${
        isIdToJp ? "Susun potongan kalimat bahasa Jepang di bawah ini" : "Susun terjemahan bahasa Indonesia yang tepat"
      }</div>
      <div class="bunpou-sentence ${isIdToJp ? "bunpou-sentence-id" : "jp-text"}">
        ${escapeHtml(isIdToJp ? item.id_text : item.jp)}
      </div>
      ${!isIdToJp && showKana ? `<div class="bunpou-kana jp-text">${escapeHtml(item.kana)}</div>` : ""}
      ${session.showPatternHint ? `<div class="flashcard-hint jp-text">Pola: ${escapeHtml(item.pattern)}</div>` : ""}

      <div class="arrange-tray ${session.arrangePicked.length === 0 ? "is-empty" : ""}" aria-label="Susunan jawaban">
        ${
          session.arrangePicked.length === 0
            ? `<span class="muted small-note">Klik potongan kata di bawah untuk menyusun kalimat...</span>`
            : session.arrangePicked
                .map(
                  (c, idx) =>
                    `<button type="button" class="chunk-btn is-picked ${isIdToJp ? "jp-text" : ""}" data-unpick="${idx}" ${
                      answered ? "disabled" : ""
                    }>${escapeHtml(c.text)}</button>`
                )
                .join("")
        }
      </div>

      ${
        !answered
          ? `
            <div class="arrange-bank">
              ${session.arrangeBank
                .map((c, idx) => {
                  const used = pickedIds.has(c.id);
                  return `<button type="button" class="chunk-btn ${isIdToJp ? "jp-text" : ""} ${
                    used ? "is-used" : ""
                  }" data-pick="${idx}" ${used ? "disabled" : ""}>${escapeHtml(c.text)}</button>`;
                })
                .join("")}
            </div>
            <div class="type-actions">
              <button type="button" id="bp-arrange-check" class="btn btn-primary btn-lg" ${
                session.arrangePicked.length === 0 ? "disabled" : ""
              }>Periksa</button>
              <button type="button" id="bp-arrange-reset" class="btn btn-outline" ${
                session.arrangePicked.length === 0 ? "disabled" : ""
              }>Reset</button>
              <button type="button" id="bp-arrange-giveup" class="btn btn-ghost">Buka Jawaban</button>
            </div>
          `
          : `
            <div class="quiz-feedback ${session.arrangeResult.correct ? "feedback-ok" : "feedback-bad"}">
              <strong class="feedback-headline">${
                session.arrangeResult.correct
                  ? "Susunan tepat"
                  : `Belum tepat — susunan Anda: ${escapeHtml(session.arrangeResult.userAnswer)}`
              }</strong>
              ${renderSentenceDetails(item)}
              <button type="button" id="bp-next-btn" class="btn btn-primary btn-block">
                Lanjut
              </button>
            </div>
          `
      }
    </div>
  `;
}

export function renderTypeCard(item, session, direction, showKana) {
  const answered = session.typeResult !== null;
  const isIdToJp = direction === "id_to_jp";

  return `
    <div class="flashcard quiz-card">
      <div class="flashcard-top-meta">
        <span class="mono-tag">BAB ${String(item.lesson).padStart(2, "0")} · ${item.jlpt_level}</span>
        <button type="button" id="bp-hint-btn" class="btn btn-xs btn-ghost">
          ${session.showPatternHint ? "Sembunyikan pola" : "Petunjuk pola"}
        </button>
      </div>

      <div class="flashcard-prompt muted">${
        isIdToJp
          ? "Ketik terjemahan Jepang (romaji otomatis menjadi ひらがな, atau ketik Kanji langsung)"
          : "Ketik terjemahan dalam bahasa Indonesia"
      }</div>
      <div class="bunpou-sentence ${isIdToJp ? "bunpou-sentence-id" : "jp-text"}">
        ${escapeHtml(isIdToJp ? item.id_text : item.jp)}
      </div>
      ${!isIdToJp && showKana ? `<div class="bunpou-kana jp-text">${escapeHtml(item.kana)}</div>` : ""}
      ${session.showPatternHint ? `<div class="flashcard-hint jp-text">Pola: ${escapeHtml(item.pattern)}</div>` : ""}

      ${
        !answered
          ? `
            <form id="bp-type-form" class="type-form" autocomplete="off">
              <input
                id="bp-type-input"
                type="text"
                class="type-input ${isIdToJp ? "jp-text" : ""}"
                placeholder="${isIdToJp ? "watashiha kaishaindesu" : "Tulis arti kalimat dalam bahasa Indonesia..."}"
                autocapitalize="none"
                autocorrect="off"
                spellcheck="false"
              />
              <div class="type-actions">
                <button type="submit" class="btn btn-primary btn-lg">Periksa</button>
                <button type="button" id="bp-type-giveup" class="btn btn-outline">Buka Jawaban</button>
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
              ${renderSentenceDetails(item)}
              <div class="feedback-action-row">
                ${
                  !session.typeResult.correct
                    ? `<button type="button" id="bp-override-ok" class="btn btn-outline btn-sm">${
                        isIdToJp ? "Jawaban Saya Benar (Tandai Benar)" : "Arti Saya Sama (Tandai Benar)"
                      }</button>`
                    : ""
                }
                <button type="button" id="bp-next-btn" class="btn btn-primary btn-block">
                  Lanjut
                </button>
              </div>
            </div>
          `
      }
    </div>
  `;
}

export function renderBunpouSummaryHtml({ session, state, exerciseType, title, modeBadge }) {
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
        <h1>Latihan Bunpou Selesai</h1>
        <p class="muted">${escapeHtml(title)} · ${escapeHtml(modeBadge)}</p>
      </div>

      <dl class="ledger-strip summary-ledger">
        <div class="ledger-cell">
          <dt>Soal</dt>
          <dd>${session.queue.length}</dd>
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
                <button type="button" id="bp-retry-missed" class="btn btn-vermilion btn-sm">
                  Ulang Soal Salah
                </button>
              </div>
              <div class="missed-list">
                ${missedList
                  .map((m) =>
                    exerciseType === "particle"
                      ? `
                        <div class="missed-item">
                          <div>
                            <span class="jp-text missed-kanji">${escapeHtml(m.before)}<span class="accent-vermilion">【${escapeHtml(m.answer)}】</span>${escapeHtml(m.after)}</span>
                          </div>
                          <span class="missed-meaning">${escapeHtml(m.meaning_id)}</span>
                        </div>
                      `
                      : `
                        <div class="missed-item">
                          <div>
                            <span class="jp-text missed-kanji">${escapeHtml(m.jp)}</span>
                          </div>
                          <span class="missed-meaning">${escapeHtml(m.id_text)}</span>
                        </div>
                      `
                  )
                  .join("")}
              </div>
            </div>
          `
          : `<div class="perfect-banner">${ICONS.check}<span>Semua soal Bunpou pada sesi ini dijawab tepat.</span></div>`
      }

      <div class="summary-actions">
        <button type="button" id="bp-back-setup" class="btn btn-primary btn-lg">Latihan Bunpou Lain</button>
        <button type="button" id="bp-back-home" class="btn btn-outline btn-lg">Kembali ke Beranda</button>
      </div>
    </section>
  `;
}
