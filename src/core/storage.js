import { shiftProgressForVacation } from "./srs.js";

const STORAGE_KEY = "kotodrill_state_v1";

export const DEFAULT_SETTINGS = {
  theme: "light",
  dailyNewLimit: 10,
  batchLimit: 20,
  showDictForm: true,
  showContextFront: true,
  fontStyle: "sans",
  vacationMode: false,
  vacationStartedAt: null,
};

export const DEFAULT_PICKER = {
  bookTab: 1,
  selectedLessons: [1],
  sections: {
    kotoba: true,
    kaiwa: true,
    yomimono: false,
  },
  includeProperNouns: true,
  includeStarred: true,
  wordType: "all",
  direction: "kanji_to_reading",
  mode: "srs",
};

export const DEFAULT_BUNPOU = {
  bookTab: 1,
  selectedLessons: [1, 2, 3, 4, 5],
  exerciseType: "translate",
  direction: "id_to_jp",
  answerMode: "mc",
  showKana: true,
  count: 10,
};

export const DEFAULT_KOTOBA = {
  bookTab: 1,
  selectedLessons: [1, 2, 3, 4, 5],
  scope: "all",
  mode: "mc",
  direction: "jp_to_id",
  showFurigana: true,
  count: 15,
};

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    return {
      progress: parsed.progress || {},
      bunpouDone: parsed.bunpouDone || {},
      kotobaDone: parsed.kotobaDone || {},
      dailyLog: parsed.dailyLog || {},
      customDeck: Array.isArray(parsed.customDeck) ? parsed.customDeck : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      picker: {
        ...DEFAULT_PICKER,
        ...(parsed.picker || {}),
        wordType: "all",
        sections: {
          ...DEFAULT_PICKER.sections,
          ...(parsed.picker?.sections || {}),
        },
      },
      bunpou: {
        ...DEFAULT_BUNPOU,
        ...(parsed.bunpou || {}),
      },
      kotoba: {
        ...DEFAULT_KOTOBA,
        ...(parsed.kotoba || {}),
      },
    };
  } catch {
    return createDefaultState();
  }
}

export function createDefaultState() {
  return {
    progress: {},
    bunpouDone: {},
    kotobaDone: {},
    dailyLog: {},
    customDeck: [],
    settings: { ...DEFAULT_SETTINGS },
    picker: {
      ...DEFAULT_PICKER,
      sections: { ...DEFAULT_PICKER.sections },
    },
    bunpou: { ...DEFAULT_BUNPOU },
    kotoba: { ...DEFAULT_KOTOBA },
  };
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error("Gagal menyimpan ke LocalStorage:", err);
  }
}

export function recordActivity(state, { isCorrect, isNewCard }) {
  const key = getTodayKey();
  const prev = state.dailyLog[key] || { reviews: 0, correct: 0, newCards: 0 };
  state.dailyLog[key] = {
    reviews: prev.reviews + 1,
    correct: prev.correct + (isCorrect ? 1 : 0),
    newCards: prev.newCards + (isNewCard ? 1 : 0),
  };
}

export function getNewCardsDoneToday(state) {
  const key = getTodayKey();
  return state.dailyLog[key]?.newCards || 0;
}

export function getTodayReviews(state) {
  const key = getTodayKey();
  return state.dailyLog[key]?.reviews || 0;
}

export function calculateStreak(dailyLog) {
  const today = new Date();
  let streak = 0;

  const todayKey = getTodayKey(today);
  const startOffset = (dailyLog[todayKey]?.reviews || 0) > 0 ? 0 : 1;

  for (let i = startOffset; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getTodayKey(d);
    if ((dailyLog[key]?.reviews || 0) > 0) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function getHeatmap30Days(dailyLog) {
  const today = new Date();
  const days = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getTodayKey(d);
    const reviews = dailyLog[key]?.reviews || 0;
    let level = 0;
    if (reviews >= 40) level = 4;
    else if (reviews >= 20) level = 3;
    else if (reviews >= 10) level = 2;
    else if (reviews >= 1) level = 1;
    days.push({
      key,
      label: d.toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
      reviews,
      level,
    });
  }
  return days;
}

export function toggleVacationMode(state, enable) {
  if (enable && !state.settings.vacationMode) {
    state.settings.vacationMode = true;
    state.settings.vacationStartedAt = Date.now();
  } else if (!enable && state.settings.vacationMode) {
    if (state.settings.vacationStartedAt) {
      state.progress = shiftProgressForVacation(
        state.progress,
        state.settings.vacationStartedAt,
        Date.now()
      );
    }
    state.settings.vacationMode = false;
    state.settings.vacationStartedAt = null;
  }
  saveState(state);
}
