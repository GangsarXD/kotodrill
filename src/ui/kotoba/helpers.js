import { matchesKanjiKanaPair, normalizeArabicDigitsToKanji, normalizeReading } from "../../core/romaji.js";
import { fisherYatesShuffle } from "../../core/shuffle.js";

export const RANGE_PRESETS = {
  1: [
    { label: "01–05", from: 1, to: 5 },
    { label: "06–10", from: 6, to: 10 },
    { label: "11–15", from: 11, to: 15 },
    { label: "16–20", from: 16, to: 20 },
    { label: "21–25", from: 21, to: 25 },
  ],
  2: [
    { label: "26–30", from: 26, to: 30 },
    { label: "31–35", from: 31, to: 35 },
    { label: "36–40", from: 36, to: 40 },
    { label: "41–45", from: 41, to: 45 },
    { label: "46–50", from: 46, to: 50 },
  ],
  0: [
    { label: "JLPT N5 (1–25)", from: 1, to: 25 },
    { label: "JLPT N4 (26–50)", from: 26, to: 50 },
    { label: "Semua (1–50)", from: 1, to: 50 },
  ],
};

export function formatLessonSummary(lessons) {
  if (!lessons.length) return "Belum ada";
  const sorted = [...lessons].sort((a, b) => a - b);
  if (sorted.length === 1) return `Bab ${sorted[0]}`;
  const isContiguous = sorted[sorted.length - 1] - sorted[0] + 1 === sorted.length;
  if (isContiguous) return `Bab ${sorted[0]}–${sorted[sorted.length - 1]}`;
  if (sorted.length <= 4) return `Bab ${sorted.join(", ")}`;
  return `${sorted.length} Bab (${sorted[0]}..${sorted[sorted.length - 1]})`;
}

export function filterKotobaPool(kotobaCards, ktState) {
  const selectedSet = new Set(ktState.selectedLessons || []);
  return kotobaCards.filter((card) => {
    if (selectedSet.size > 0 && !selectedSet.has(card.lesson)) return false;
    if (ktState.scope === "kana" && !card.is_kana_only) return false;
    if (ktState.scope === "kanji" && card.is_kana_only) return false;
    return true;
  });
}

export function buildKotobaChoices(correct, allPool, count = 4) {
  const sameType = allPool.filter(
    (x) => x.id !== correct.id && x.word_type === correct.word_type && x.meaning_id !== correct.meaning_id
  );
  const others = allPool.filter(
    (x) => x.id !== correct.id && x.word_type !== correct.word_type && x.meaning_id !== correct.meaning_id
  );
  const distractors = [...fisherYatesShuffle(sameType), ...fisherYatesShuffle(others)].slice(0, count - 1);
  return fisherYatesShuffle([correct, ...distractors]);
}

export function isKotobaJpMatch(userRaw, item) {
  const u = normalizeArabicDigitsToKanji(normalizeReading(userRaw)).replace(/[\s　]/g, "");
  if (!u) return false;
  const targetReading = normalizeArabicDigitsToKanji(normalizeReading(item.reading)).replace(/[\s　]/g, "");
  const variants = item.kanji_variants?.length ? item.kanji_variants : [item.kanji];
  return variants.some((v) => {
    const targetWord = normalizeArabicDigitsToKanji(normalizeReading(v)).replace(/[\s　]/g, "");
    return matchesKanjiKanaPair(u, targetWord, targetReading);
  });
}

export function isKotobaIdMatch(userRaw, meaningId) {
  const clean = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/\([^)]*\)/g, " ")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const u = clean(userRaw);
  if (!u) return false;

  const fullTarget = clean(meaningId);
  if (u === fullTarget) return true;

  const parts = String(meaningId || "")
    .split(/[,;/]/)
    .map(clean)
    .filter(Boolean);

  return parts.some((p) => p === u || (u.length >= 4 && p.includes(u)));
}
