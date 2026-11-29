import {
  matchesKanjiKanaPair,
  normalizeArabicDigitsToKanji,
  normalizeReading,
} from "../../core/romaji.js";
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

export function normalizeJpSentence(str) {
  return normalizeArabicDigitsToKanji(normalizeReading(str))
    .replace(/[。、.,!?！？「」『』()（）\s　]/g, "")
    .trim();
}

export function isBunpouJpMatch(rawInput, item) {
  const userNorm = normalizeJpSentence(rawInput);
  if (!userNorm) return false;

  const candidates = [{ jp: item.jp, kana: item.kana }, ...(item.alt_jp || [])];

  for (const cand of candidates) {
    const jpNorm = normalizeJpSentence(cand.jp);
    const kanaNorm = normalizeJpSentence(cand.kana);
    if (matchesKanjiKanaPair(userNorm, jpNorm, kanaNorm)) return true;

    if (jpNorm.startsWith("私は") && kanaNorm.startsWith("わたしは")) {
      const jpNoSubj = jpNorm.slice(2);
      const kanaNoSubj = kanaNorm.slice(4);
      if (matchesKanjiKanaPair(userNorm, jpNoSubj, kanaNoSubj)) return true;
    }
  }
  return false;
}

export function normalizeIdSentence(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isIndonesianAnswerMatch(userRaw, targetRaw) {
  const u = normalizeIdSentence(userRaw);
  const t = normalizeIdSentence(targetRaw);
  if (!u) return false;
  if (u === t) return true;

  const stop = new Set(["yang", "adalah", "di", "ke", "dari", "dan", "itu", "ini", "saya", "aku"]);
  const tokenize = (s) => s.split(" ").filter((w) => w.length > 1 && !stop.has(w));
  const targetTokens = tokenize(t);
  const userSet = new Set(tokenize(u));
  if (!targetTokens.length) return u === t;
  const matched = targetTokens.filter((w) => userSet.has(w)).length;
  return matched / targetTokens.length >= 0.72;
}

export function buildSentenceChoices(correct, allPool, count = 4) {
  const sameBook = allPool.filter((x) => x.id !== correct.id && x.book === correct.book);
  const others = allPool.filter((x) => x.id !== correct.id && x.book !== correct.book);
  const distractors = [...fisherYatesShuffle(sameBook), ...fisherYatesShuffle(others)].slice(0, count - 1);
  return fisherYatesShuffle([correct, ...distractors]);
}
