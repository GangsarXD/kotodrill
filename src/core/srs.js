const DAY_MS = 24 * 60 * 60 * 1000;
const TEN_MIN_MS = 10 * 60 * 1000;

export const RATING = {
  AGAIN: 1,
  HARD: 2,
  GOOD: 3,
  EASY: 4,
};

export function createInitialCardState() {
  return {
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    dueAt: 0,
    lapses: 0,
    totalReviews: 0,
    correctReviews: 0,
    lastReviewedAt: null,
  };
}

export function calculateNextState(prevState, rating, now = Date.now()) {
  const s = prevState ? { ...prevState } : createInitialCardState();
  s.totalReviews = (s.totalReviews || 0) + 1;
  s.lastReviewedAt = now;

  let ef = s.easeFactor || 2.5;
  let reps = s.repetitions || 0;
  let interval = s.intervalDays || 0;

  if (rating === RATING.AGAIN) {
    s.lapses = (s.lapses || 0) + 1;
    reps = 0;
    interval = 0;
    ef = Math.max(1.3, ef - 0.2);
    s.dueAt = now + TEN_MIN_MS;
  } else {
    s.correctReviews = (s.correctReviews || 0) + 1;
    if (rating === RATING.HARD) {
      if (reps === 0) {
        interval = 1;
      } else {
        interval = Math.max(1, Math.round(interval * 1.2));
      }
      reps = Math.max(1, reps);
      ef = Math.max(1.3, ef - 0.15);
    } else if (rating === RATING.GOOD) {
      if (reps === 0) {
        interval = 1;
      } else if (reps === 1) {
        interval = 4;
      } else {
        interval = Math.max(1, Math.round(interval * ef));
      }
      reps += 1;
    } else if (rating === RATING.EASY) {
      if (reps === 0) {
        interval = 4;
      } else if (reps === 1) {
        interval = 7;
      } else {
        interval = Math.max(2, Math.round(interval * ef * 1.3));
      }
      reps += 1;
      ef = Math.min(3.0, ef + 0.15);
    }
    s.dueAt = now + interval * DAY_MS;
  }

  s.repetitions = reps;
  s.intervalDays = interval;
  s.easeFactor = Number(ef.toFixed(2));
  return s;
}

export function formatIntervalLabel(days, rating) {
  if (rating === RATING.AGAIN || days <= 0) return "< 10 mnt";
  if (days === 1) return "1 hari";
  if (days < 30) return `${days} hari`;
  const months = Math.round((days / 30) * 10) / 10;
  return `${months} bln`;
}

export function previewRatings(prevState, now = Date.now()) {
  return [RATING.AGAIN, RATING.HARD, RATING.GOOD, RATING.EASY].map((rating) => {
    const next = calculateNextState(prevState, rating, now);
    return {
      rating,
      intervalText: formatIntervalLabel(next.intervalDays, rating),
    };
  });
}

export function getCardStatus(cardState) {
  if (!cardState || !cardState.totalReviews) return "new";
  if (cardState.intervalDays >= 21 && cardState.repetitions >= 3) return "mastered";
  return "learning";
}

export function isCardDue(cardState, now = Date.now()) {
  if (!cardState || !cardState.totalReviews) return false;
  return (cardState.dueAt || 0) <= now;
}

export function isLeechCard(cardState) {
  return Boolean(cardState && (cardState.lapses || 0) >= 4);
}

export function buildSrsQueue(cards, progressMap, { dailyNewLimit = 10, batchLimit = 20, newCardsDoneToday = 0 }, now = Date.now()) {
  const dueCards = [];
  const newCards = [];

  for (const card of cards) {
    const state = progressMap[card.id];
    if (!state || !state.totalReviews) {
      newCards.push(card);
    } else if (isCardDue(state, now)) {
      dueCards.push({ card, dueAt: state.dueAt || 0 });
    }
  }

  dueCards.sort((a, b) => a.dueAt - b.dueAt);
  const remainingNew = Math.max(0, dailyNewLimit - newCardsDoneToday);
  const selectedNew = newCards.slice(0, remainingNew);

  const combined = [...dueCards.map((d) => d.card), ...selectedNew];
  const capped = batchLimit > 0 ? combined.slice(0, batchLimit) : combined;

  return {
    queue: capped,
    dueCount: dueCards.length,
    newAvailableCount: newCards.length,
    newSelectedCount: selectedNew.length,
    totalUnbounded: combined.length,
  };
}

export function shiftProgressForVacation(progressMap, pausedSinceMs, now = Date.now()) {
  if (!pausedSinceMs || now <= pausedSinceMs) return progressMap;
  const delta = now - pausedSinceMs;
  const next = {};
  for (const [id, state] of Object.entries(progressMap)) {
    if (state && state.dueAt) {
      next[id] = { ...state, dueAt: state.dueAt + delta };
    } else {
      next[id] = state;
    }
  }
  return next;
}
