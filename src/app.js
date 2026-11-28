import { loadDatasets } from "./core/dataset.js";
import {
  calculateStreak,
  loadState,
  saveState,
  toggleVacationMode,
} from "./core/storage.js";
import { createBunpouSessionController } from "./ui/bunpou/session.js";
import { renderBunpou } from "./ui/bunpou/setup.js";
import { renderDashboard } from "./ui/dashboard.js";
import { renderDeckPicker } from "./ui/deckPicker.js";
import { renderExplorer } from "./ui/explorer.js";
import { createKotobaSessionController } from "./ui/kotoba/session.js";
import { renderKotoba } from "./ui/kotoba/setup.js";
import { renderSettings } from "./ui/settings.js";
import { createStudySessionController } from "./ui/studySession.js";
import { closeModal, ICONS, showToast } from "./ui/utils.js";

const appState = {
  state: loadState(),
  allCards: [],
  kotobaCards: [],
  kanjiIndex: new Map(),
  kanjiDict: {},
  bunpouData: { sentences: [], particles: [] },
  currentRoute: "dashboard",
  kanjiSession: null,
  kotobaSession: null,
  bunpouSession: null,
};

const mainEl = document.getElementById("main-content");
const streakCountEl = document.getElementById("streak-count");
const streakPillEl = document.getElementById("streak-pill");
const themeIconEl = document.getElementById("theme-icon");
const vacationBannerEl = document.getElementById("vacation-banner");

function applyAppearance() {
  const { theme, fontStyle } = appState.state.settings;
  const isDark = theme === "dark";
  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  document.documentElement.setAttribute("data-jp-font", fontStyle === "serif" ? "serif" : "sans");

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", isDark ? "#131210" : "#F4EFE6");
  }

  if (themeIconEl) {
    themeIconEl.innerHTML = isDark ? ICONS.sun : ICONS.moon;
  }
}

function refreshHeader() {
  const streak = calculateStreak(appState.state.dailyLog);
  if (streakCountEl) {
    streakCountEl.textContent = `${streak} hari`;
  }
  if (streakPillEl) {
    streakPillEl.classList.toggle("has-streak", streak > 0);
  }
  if (vacationBannerEl) {
    vacationBannerEl.classList.toggle("hidden", !appState.state.settings.vacationMode);
  }
}

function updateNavPausedIndicators() {
  const kanjiPaused = Boolean(
    appState.kanjiSession && !appState.kanjiSession.isFinished() && appState.currentRoute !== "study"
  );
  const kotobaPaused = Boolean(
    appState.kotobaSession && !appState.kotobaSession.isFinished() && appState.currentRoute !== "kotoba_study"
  );
  const bunpouPaused = Boolean(
    appState.bunpouSession && !appState.bunpouSession.isFinished() && appState.currentRoute !== "bunpou_study"
  );

  document.querySelectorAll('[data-nav="decks"]').forEach((el) => {
    el.classList.toggle("has-paused-session", kanjiPaused);
  });
  document.querySelectorAll('[data-nav="kotoba"]').forEach((el) => {
    el.classList.toggle("has-paused-session", kotobaPaused);
  });
  document.querySelectorAll('[data-nav="bunpou"]').forEach((el) => {
    el.classList.toggle("has-paused-session", bunpouPaused);
  });
}

function updateNavActive(route) {
  document.querySelectorAll("[data-nav]").forEach((el) => {
    const target = el.dataset.nav;
    const active = target === route;
    el.classList.toggle("active", active);
    if (el.classList.contains("nav-btn") || el.classList.contains("mobile-nav-btn")) {
      if (active) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    }
  });
  updateNavPausedIndicators();
}

function pauseActiveSessions() {
  if (appState.kanjiSession) appState.kanjiSession.unmount();
  if (appState.kotobaSession) appState.kotobaSession.unmount();
  if (appState.bunpouSession) appState.bunpouSession.unmount();
}

function buildCtx() {
  return {
    allCards: appState.allCards,
    kotobaCards: appState.kotobaCards,
    kanjiIndex: appState.kanjiIndex,
    kanjiDict: appState.kanjiDict,
    bunpouData: appState.bunpouData,
    state: appState.state,
    actions,
  };
}

const actions = {
  persistState() {
    saveState(appState.state);
  },
  applyAppearance,
  refreshHeader,
  async replaceState(nextState) {
    if (appState.kanjiSession) {
      appState.kanjiSession.destroy();
      appState.kanjiSession = null;
    }
    if (appState.kotobaSession) {
      appState.kotobaSession.destroy();
      appState.kotobaSession = null;
    }
    if (appState.bunpouSession) {
      appState.bunpouSession.destroy();
      appState.bunpouSession = null;
    }
    appState.state = nextState;
    saveState(appState.state);
    const loaded = await loadDatasets(appState.state.customDeck);
    appState.allCards = loaded.allCards;
    appState.kotobaCards = loaded.kotobaCards;
    appState.kanjiIndex = loaded.kanjiIndex;
    appState.kanjiDict = loaded.kanjiDict;
    appState.bunpouData = loaded.bunpouData;
    applyAppearance();
    refreshHeader();
    updateNavPausedIndicators();
  },
  navigate(route, opts = {}) {
    pauseActiveSessions();
    window.scrollTo({ top: 0, behavior: "instant" });

    if (route === "decks" && !opts.forceSetup && appState.kanjiSession) {
      if (appState.kanjiSession.isFinished()) {
        appState.kanjiSession.destroy();
        appState.kanjiSession = null;
      } else {
        appState.currentRoute = "study";
        updateNavActive("decks");
        appState.kanjiSession.mount(mainEl);
        return;
      }
    }

    if (route === "kotoba" && !opts.forceSetup && appState.kotobaSession) {
      if (appState.kotobaSession.isFinished()) {
        appState.kotobaSession.destroy();
        appState.kotobaSession = null;
      } else {
        appState.currentRoute = "kotoba_study";
        updateNavActive("kotoba");
        appState.kotobaSession.mount(mainEl);
        return;
      }
    }

    if (route === "bunpou" && !opts.forceSetup && appState.bunpouSession) {
      if (appState.bunpouSession.isFinished()) {
        appState.bunpouSession.destroy();
        appState.bunpouSession = null;
      } else {
        appState.currentRoute = "bunpou_study";
        updateNavActive("bunpou");
        appState.bunpouSession.mount(mainEl);
        return;
      }
    }

    appState.currentRoute = route;
    updateNavActive(route);

    const ctx = buildCtx();
    if (route === "dashboard") renderDashboard(mainEl, ctx);
    else if (route === "decks") renderDeckPicker(mainEl, ctx);
    else if (route === "kotoba") renderKotoba(mainEl, ctx);
    else if (route === "bunpou") renderBunpou(mainEl, ctx);
    else if (route === "explorer") renderExplorer(mainEl, ctx);
    else if (route === "settings") renderSettings(mainEl, ctx);
  },
  exitSession(kind, targetRoute) {
    if (kind === "kanji" && appState.kanjiSession) {
      appState.kanjiSession.destroy();
      appState.kanjiSession = null;
    } else if (kind === "kotoba" && appState.kotobaSession) {
      appState.kotobaSession.destroy();
      appState.kotobaSession = null;
    } else if (kind === "bunpou" && appState.bunpouSession) {
      appState.bunpouSession.destroy();
      appState.bunpouSession = null;
    }
    const fallbackRoute = kind === "bunpou" ? "bunpou" : kind === "kotoba" ? "kotoba" : "decks";
    actions.navigate(targetRoute || fallbackRoute, { forceSetup: true });
  },
  startSession(config) {
    pauseActiveSessions();
    if (appState.kanjiSession) {
      appState.kanjiSession.destroy();
      appState.kanjiSession = null;
    }
    appState.currentRoute = "study";
    updateNavActive("decks");
    window.scrollTo({ top: 0, behavior: "instant" });

    appState.kanjiSession = createStudySessionController(mainEl, buildCtx(), config);
    updateNavPausedIndicators();
  },
  startKotobaSession(config) {
    pauseActiveSessions();
    if (appState.kotobaSession) {
      appState.kotobaSession.destroy();
      appState.kotobaSession = null;
    }
    appState.currentRoute = "kotoba_study";
    updateNavActive("kotoba");
    window.scrollTo({ top: 0, behavior: "instant" });

    appState.kotobaSession = createKotobaSessionController(mainEl, buildCtx(), config);
    updateNavPausedIndicators();
  },
  startBunpouSession(config) {
    pauseActiveSessions();
    if (appState.bunpouSession) {
      appState.bunpouSession.destroy();
      appState.bunpouSession = null;
    }
    appState.currentRoute = "bunpou_study";
    updateNavActive("bunpou");
    window.scrollTo({ top: 0, behavior: "instant" });

    appState.bunpouSession = createBunpouSessionController(mainEl, buildCtx(), config);
    updateNavPausedIndicators();
  },
};

function bindGlobalEvents() {
  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      actions.navigate(btn.dataset.nav);
    });
  });

  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    appState.state.settings.theme =
      appState.state.settings.theme === "dark" ? "light" : "dark";
    applyAppearance();
    saveState(appState.state);
  });

  document.getElementById("resume-vacation-btn")?.addEventListener("click", () => {
    toggleVacationMode(appState.state, false);
    refreshHeader();
    showToast("Mode Liburan dimatikan. Jadwal SRS kembali aktif.", "success");
    if (
      appState.currentRoute !== "study" &&
      appState.currentRoute !== "kotoba_study" &&
      appState.currentRoute !== "bunpou_study"
    ) {
      actions.navigate(appState.currentRoute);
    }
  });

  document.getElementById("modal-close")?.addEventListener("click", closeModal);
  document.getElementById("modal-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "modal-backdrop") closeModal();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
}

async function init() {
  applyAppearance();
  refreshHeader();
  bindGlobalEvents();

  try {
    const loaded = await loadDatasets(appState.state.customDeck);
    appState.allCards = loaded.allCards;
    appState.kotobaCards = loaded.kotobaCards;
    appState.kanjiIndex = loaded.kanjiIndex;
    appState.kanjiDict = loaded.kanjiDict;
    appState.bunpouData = loaded.bunpouData;
    actions.navigate("dashboard");
  } catch (err) {
    console.error(err);
    mainEl.innerHTML = `
      <div class="empty-card">
        <h2>Gagal Memuat Dataset</h2>
        <p class="muted">Periksa koneksi internet lalu muat ulang halaman.</p>
      </div>
    `;
  }
}

init();
