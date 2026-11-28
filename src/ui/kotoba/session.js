import { romajiToHiragana } from "../../core/romaji.js";
import { fisherYatesShuffle } from "../../core/shuffle.js";
import { recordActivity } from "../../core/storage.js";
import { escapeHtml, ICONS } from "../utils.js";
import { buildKotobaChoices, isKotobaIdMatch, isKotobaJpMatch } from "./helpers.js";
import {
  renderKotobaFlashcard,
  renderKotobaMcCard,
  renderKotobaSummaryHtml,
  renderKotobaTypeCard,
} from "./renderers.js";

const MODE_NAMES = {
  mc: "Pilihan Ganda",
  flashcard: "Flashcard",
  type: "Ketik",
};

export function createKotobaSessionController(container, ctx, config) {
  const { state, actions } = ctx;
  const { items, allPool, mode, direction, showFurigana, title } = config;

  const modeBadge = `${direction === "jp_to_id" ? "JP → ID" : "ID → JP"} · ${MODE_NAMES[mode] || mode}`;

  const session = {
    queue: [...items],
    initialTotal: items.length,
    index: 0,
    startedAt: Date.now(),
    totalAttempts: 0,
    correctAttempts: 0,
    missedMap: new Map(),
    requeuedIds: new Set(),
    finished: false,
    flipped: false,
    mcChoices: [],
    mcAnswered: null,
    typeResult: null,
  };

  const prepareItem = () => {
    const item = session.queue[session.index];
    session.flipped = false;
    session.mcAnswered = null;
    session.typeResult = null;
    if (!item) return;

    if (mode === "mc") {
      session.mcChoices = buildKotobaChoices(item, allPool, 4);
    }
  };

  const recordOutcome = (item, isCorrect, requeueOnMiss = false) => {
    session.totalAttempts += 1;
    if (isCorrect) {
      session.correctAttempts += 1;
      if (!state.kotobaDone) state.kotobaDone = {};
      state.kotobaDone[item.id] = true;
    } else {
      session.missedMap.set(item.id, item);
      if (requeueOnMiss && !session.requeuedIds.has(item.id)) {
        session.requeuedIds.add(item.id);
        session.queue.push(item);
      }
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

  const handleFlashcardRate = (remembered) => {
    const item = session.queue[session.index];
    if (!item || !session.flipped) return;
    recordOutcome(item, remembered, true);
    advance();
  };

  const handleMcSelect = (idx) => {
    if (session.mcAnswered !== null) return;
    const item = session.queue[session.index];
    const chosen = session.mcChoices[idx];
    if (!item || !chosen) return;

    session.mcAnswered = idx;
    const isCorrect = chosen.id === item.id;
    recordOutcome(item, isCorrect, false);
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
      isCorrect =
        direction === "jp_to_id"
          ? isKotobaIdMatch(rawInput, item.meaning_id)
          : isKotobaJpMatch(rawInput, item);
    }

    session.typeResult = {
      correct: isCorrect,
      userInput: gaveUp ? "(Menyerah)" : rawInput.trim() || "(Kosong)",
      overridden: false,
    };
    recordOutcome(item, isCorrect, false);
    renderCurrent();
  };

  const handleOverrideCorrect = () => {
    const item = session.queue[session.index];
    if (!item || !session.typeResult || session.typeResult.correct || session.typeResult.overridden) return;
    session.typeResult.correct = true;
    session.typeResult.overridden = true;
    session.correctAttempts += 1;
    session.missedMap.delete(item.id);
    if (!state.kotobaDone) state.kotobaDone = {};
    state.kotobaDone[item.id] = true;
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
    if (mode === "flashcard") {
      bodyHtml = renderKotobaFlashcard(item, session, direction, showFurigana);
    } else if (mode === "mc") {
      bodyHtml = renderKotobaMcCard(item, session, direction, showFurigana);
    } else {
      bodyHtml = renderKotobaTypeCard(item, session, direction, showFurigana);
    }

    container.innerHTML = `
      <section class="study-view">
        <div class="study-header">
          <button type="button" id="kt-exit-btn" class="btn btn-sm btn-ghost">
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

    container.querySelector("#kt-exit-btn")?.addEventListener("click", () => {
      actions.exitSession("kotoba", "kotoba");
    });

    container.querySelector("#kt-flip-btn")?.addEventListener("click", () => {
      session.flipped = true;
      renderCurrent();
    });

    container.querySelectorAll("[data-kt-rate]").forEach((btn) => {
      btn.addEventListener("click", () => handleFlashcardRate(btn.dataset.ktRate === "1"));
    });

    container.querySelectorAll("[data-kt-mc]").forEach((btn) => {
      btn.addEventListener("click", () => handleMcSelect(Number(btn.dataset.ktMc)));
    });

    const typeInput = container.querySelector("#kt-type-input");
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
      container.querySelector("#kt-type-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        handleTypeSubmit(typeInput.value, false);
      });
      container.querySelector("#kt-type-giveup")?.addEventListener("click", () => {
        handleTypeSubmit("", true);
      });
    }

    container.querySelector("#kt-override-ok")?.addEventListener("click", handleOverrideCorrect);
    container.querySelector("#kt-next-btn")?.addEventListener("click", advance);
  };

  const renderSummary = () => {
    const missedList = [...session.missedMap.values()];
    container.innerHTML = renderKotobaSummaryHtml({
      session,
      state,
      title,
      modeBadge,
    });

    container.querySelector("#kt-retry-missed")?.addEventListener("click", () => {
      actions.startKotobaSession({
        items: fisherYatesShuffle(missedList),
        allPool,
        mode,
        direction,
        showFurigana,
        title: `Ulang Cepat (${missedList.length} kata)`,
      });
    });

    container.querySelector("#kt-back-setup")?.addEventListener("click", () => {
      actions.exitSession("kotoba", "kotoba");
    });

    container.querySelector("#kt-back-home")?.addEventListener("click", () => {
      actions.exitSession("kotoba", "dashboard");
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
      actions.exitSession("kotoba", "kotoba");
      return;
    }

    if (mode === "type") {
      if (e.key === "Enter" && session.typeResult !== null) {
        e.preventDefault();
        advance();
      }
      return;
    }

    if (isInput) return;

    if (mode === "mc") {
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

    if (mode === "flashcard") {
      if (!session.flipped && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        session.flipped = true;
        renderCurrent();
      } else if (session.flipped && ["1", "2"].includes(e.key)) {
        e.preventDefault();
        handleFlashcardRate(e.key === "2");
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
