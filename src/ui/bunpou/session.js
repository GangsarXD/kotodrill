import { romajiToHiragana } from "../../core/romaji.js";
import { fisherYatesShuffle } from "../../core/shuffle.js";
import { recordActivity } from "../../core/storage.js";
import { escapeHtml, ICONS } from "../utils.js";
import {
  buildSentenceChoices,
  isIndonesianAnswerMatch,
  normalizeIdSentence,
  normalizeJpSentence,
} from "./helpers.js";
import {
  renderArrangeCard,
  renderBunpouSummaryHtml,
  renderMcSentenceCard,
  renderParticleCard,
  renderTypeCard,
} from "./renderers.js";

export function createBunpouSessionController(container, ctx, config) {
  const { state, actions } = ctx;
  const { items, allPool, exerciseType, direction, answerMode, showKana, title } = config;

  const modeBadge =
    exerciseType === "particle"
      ? "Isi Partikel"
      : `${direction === "id_to_jp" ? "ID → JP" : "JP → ID"} · ${
          answerMode === "mc" ? "Pilihan Ganda" : answerMode === "arrange" ? "Susun Kata" : "Ketik"
        }`;

  const session = {
    queue: [...items],
    index: 0,
    startedAt: Date.now(),
    totalAttempts: 0,
    correctAttempts: 0,
    missedMap: new Map(),
    finished: false,
    mcChoices: [],
    mcAnswered: null,
    arrangeBank: [],
    arrangePicked: [],
    arrangeResult: null,
    typeResult: null,
    showPatternHint: false,
  };

  const prepareItem = () => {
    const item = session.queue[session.index];
    session.mcAnswered = null;
    session.arrangeResult = null;
    session.typeResult = null;
    session.showPatternHint = false;
    if (!item) return;

    if (exerciseType === "particle") {
      session.mcChoices = fisherYatesShuffle(item.choices);
    } else if (answerMode === "mc") {
      session.mcChoices = buildSentenceChoices(item, allPool, 4);
    } else if (answerMode === "arrange") {
      const sourceChunks = direction === "id_to_jp" ? item.chunks_jp : item.chunks_id;
      session.arrangeBank = fisherYatesShuffle(
        sourceChunks.map((text, idx) => ({ id: `${idx}-${text}`, text }))
      );
      session.arrangePicked = [];
    }
  };

  const recordOutcome = (item, isCorrect) => {
    session.totalAttempts += 1;
    if (isCorrect) {
      session.correctAttempts += 1;
      if (!state.bunpouDone) state.bunpouDone = {};
      state.bunpouDone[item.id] = true;
    } else {
      session.missedMap.set(item.id, item);
    }
    recordActivity(state, { isCorrect, isNewCard: false });
    actions.persistState();
    actions.refreshHeader();
  };

  const advance = () => {
    if (session.index + 1 >= session.queue.length) {
      session.finished = true;
      renderSummary();
    } else {
      session.index += 1;
      prepareItem();
      renderCurrent();
    }
  };

  const handleMcSelect = (idx) => {
    if (session.mcAnswered !== null) return;
    const item = session.queue[session.index];
    const chosen = session.mcChoices[idx];
    if (!item || chosen === undefined) return;

    session.mcAnswered = idx;
    const isCorrect =
      exerciseType === "particle" ? chosen === item.answer : chosen.id === item.id;
    recordOutcome(item, isCorrect);
    renderCurrent();
  };

  const handleArrangeSubmit = (gaveUp = false) => {
    if (session.arrangeResult !== null) {
      advance();
      return;
    }
    const item = session.queue[session.index];
    if (!item) return;

    const targetChunks = direction === "id_to_jp" ? item.chunks_jp : item.chunks_id;
    const userJoined = session.arrangePicked.map((c) => c.text).join(direction === "id_to_jp" ? "" : " ");
    const targetJoined = targetChunks.join(direction === "id_to_jp" ? "" : " ");

    const isCorrect =
      !gaveUp &&
      (direction === "id_to_jp"
        ? normalizeJpSentence(userJoined) === normalizeJpSentence(targetJoined)
        : normalizeIdSentence(userJoined) === normalizeIdSentence(targetJoined));

    session.arrangeResult = {
      correct: isCorrect,
      userAnswer: gaveUp ? "(Menyerah)" : userJoined || "(Kosong)",
    };
    recordOutcome(item, isCorrect);
    renderCurrent();
  };

  const handleTypeSubmit = (rawInput, gaveUp = false) => {
    if (session.typeResult !== null) {
      advance();
      return;
    }
    const item = session.queue[session.index];
    if (!item) return;

    let isCorrect = false;
    if (!gaveUp) {
      if (direction === "id_to_jp") {
        const u = normalizeJpSentence(rawInput);
        isCorrect =
          u.length > 0 &&
          (u === normalizeJpSentence(item.kana) || u === normalizeJpSentence(item.jp));
      } else {
        isCorrect = isIndonesianAnswerMatch(rawInput, item.id_text);
      }
    }

    session.typeResult = {
      correct: isCorrect,
      userInput: gaveUp ? "(Menyerah)" : rawInput.trim() || "(Kosong)",
      overridden: false,
    };
    recordOutcome(item, isCorrect);
    renderCurrent();
  };

  const handleOverrideCorrect = () => {
    const item = session.queue[session.index];
    if (!item || !session.typeResult || session.typeResult.correct || session.typeResult.overridden) return;
    session.typeResult.correct = true;
    session.typeResult.overridden = true;
    session.correctAttempts += 1;
    session.missedMap.delete(item.id);
    if (!state.bunpouDone) state.bunpouDone = {};
    state.bunpouDone[item.id] = true;
    actions.persistState();
    renderCurrent();
  };

  const renderCurrent = () => {
    const item = session.queue[session.index];
    if (!item) {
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
    if (exerciseType === "particle") {
      bodyHtml = renderParticleCard(item, session, showKana);
    } else if (answerMode === "mc") {
      bodyHtml = renderMcSentenceCard(item, session, direction, showKana);
    } else if (answerMode === "arrange") {
      bodyHtml = renderArrangeCard(item, session, direction, showKana);
    } else {
      bodyHtml = renderTypeCard(item, session, direction, showKana);
    }

    container.innerHTML = `
      <section class="study-view">
        <div class="study-header">
          <button type="button" id="bp-exit-btn" class="btn btn-sm btn-ghost">
            ${ICONS.arrowLeft} Keluar
          </button>
          <div class="study-title-group">
            <strong>${escapeHtml(title)}</strong>
            <span class="mono-tag">${escapeHtml(modeBadge)}</span>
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

    container.querySelector("#bp-exit-btn")?.addEventListener("click", () => {
      actions.exitSession("bunpou", "bunpou");
    });

    container.querySelector("#bp-hint-btn")?.addEventListener("click", () => {
      session.showPatternHint = !session.showPatternHint;
      renderCurrent();
    });

    container.querySelectorAll("[data-bp-mc]").forEach((btn) => {
      btn.addEventListener("click", () => handleMcSelect(Number(btn.dataset.bpMc)));
    });

    container.querySelectorAll("[data-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chunk = session.arrangeBank[Number(btn.dataset.pick)];
        if (chunk) {
          session.arrangePicked.push(chunk);
          renderCurrent();
        }
      });
    });

    container.querySelectorAll("[data-unpick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        session.arrangePicked.splice(Number(btn.dataset.unpick), 1);
        renderCurrent();
      });
    });

    container.querySelector("#bp-arrange-check")?.addEventListener("click", () => handleArrangeSubmit(false));
    container.querySelector("#bp-arrange-reset")?.addEventListener("click", () => {
      session.arrangePicked = [];
      renderCurrent();
    });
    container.querySelector("#bp-arrange-giveup")?.addEventListener("click", () => handleArrangeSubmit(true));

    const typeInput = container.querySelector("#bp-type-input");
    if (typeInput) {
      typeInput.focus();
      if (direction === "id_to_jp") {
        typeInput.addEventListener("input", () => {
          const converted = romajiToHiragana(typeInput.value, false);
          if (converted !== typeInput.value) {
            typeInput.value = converted;
          }
        });
      }
      container.querySelector("#bp-type-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        handleTypeSubmit(typeInput.value, false);
      });
      container.querySelector("#bp-type-giveup")?.addEventListener("click", () => {
        handleTypeSubmit("", true);
      });
    }

    container.querySelector("#bp-override-ok")?.addEventListener("click", handleOverrideCorrect);
    container.querySelector("#bp-next-btn")?.addEventListener("click", advance);
  };

  const renderSummary = () => {
    const missedList = [...session.missedMap.values()];
    container.innerHTML = renderBunpouSummaryHtml({
      session,
      state,
      exerciseType,
      title,
      modeBadge,
    });

    container.querySelector("#bp-retry-missed")?.addEventListener("click", () => {
      actions.startBunpouSession({
        items: fisherYatesShuffle(missedList),
        allPool,
        exerciseType,
        direction,
        answerMode,
        showKana,
        title: `Ulang Cepat (${missedList.length} soal)`,
      });
    });

    container.querySelector("#bp-back-setup")?.addEventListener("click", () => {
      actions.exitSession("bunpou", "bunpou");
    });

    container.querySelector("#bp-back-home")?.addEventListener("click", () => {
      actions.exitSession("bunpou", "dashboard");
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
      actions.exitSession("bunpou", "bunpou");
      return;
    }

    if (answerMode === "type") {
      if (e.key === "Enter" && session.typeResult !== null) {
        e.preventDefault();
        advance();
      }
      return;
    }

    if (isInput) return;

    if (answerMode === "mc" || exerciseType === "particle") {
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

    if (answerMode === "arrange") {
      if (session.arrangeResult !== null) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          advance();
        }
      } else if (e.key === "Backspace" && session.arrangePicked.length > 0) {
        e.preventDefault();
        session.arrangePicked.pop();
        renderCurrent();
      } else if (e.key === "Enter" && session.arrangePicked.length > 0) {
        e.preventDefault();
        handleArrangeSubmit(false);
      } else if (e.key.toLowerCase() === "h") {
        e.preventDefault();
        session.showPatternHint = !session.showPatternHint;
        renderCurrent();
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

  prepareItem();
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
