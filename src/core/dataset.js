export const WORD_TYPE_LABELS = {
  noun: "Kata Benda",
  verb_1: "Kata Kerja I",
  verb_2: "Kata Kerja II",
  verb_3: "Kata Kerja III",
  adj_i: "Kata Sifat -i",
  adj_na: "Kata Sifat -na",
  adverb: "Kata Keterangan",
  expression: "Ungkapan",
};

export const SECTION_LABELS = {
  kotoba: "Kosakata Utama",
  kaiwa: "Percakapan",
  yomimono: "Bacaan",
};

export async function loadDatasets(customDeck = []) {
  const [resN5, resN4, resDict, resBunpou, resKotobaExtra] = await Promise.all([
    fetch("./data/vocab_n5.json"),
    fetch("./data/vocab_n4.json"),
    fetch("./data/kanji_dict.json").catch(() => null),
    fetch("./data/bunpou.json").catch(() => null),
    fetch("./data/kotoba_extra.json").catch(() => null),
  ]);

  if (!resN5.ok || !resN4.ok) {
    throw new Error("Gagal memuat file JSON dataset kosakata.");
  }

  const [n5, n4, kanjiDict, bunpouData, kotobaExtra] = await Promise.all([
    resN5.json(),
    resN4.json(),
    resDict && resDict.ok ? resDict.json() : Promise.resolve({}),
    resBunpou && resBunpou.ok ? resBunpou.json() : Promise.resolve({ sentences: [], particles: [] }),
    resKotobaExtra && resKotobaExtra.ok ? resKotobaExtra.json() : Promise.resolve([]),
  ]);
  const merged = [...n5, ...n4, ...(customDeck || [])];
  const kotobaCards = [...merged, ...(kotobaExtra || [])].sort(
    (a, b) => a.lesson - b.lesson || String(a.id).localeCompare(String(b.id))
  );
  return {
    allCards: merged,
    kotobaCards,
    kanjiIndex: buildKanjiIndex(merged),
    kanjiDict: kanjiDict || {},
    bunpouData: bunpouData || { sentences: [], particles: [] },
  };
}

export function buildKanjiIndex(cards) {
  const index = new Map();
  for (const card of cards) {
    const chars = card.kanji_chars || [];
    for (const ch of chars) {
      if (!index.has(ch)) index.set(ch, []);
      index.get(ch).push(card);
    }
  }
  return index;
}

export function filterCards(allCards, picker) {
  const lessonSet = new Set(picker.selectedLessons || []);
  const sections = picker.sections || { kotoba: true, kaiwa: true, yomimono: false };

  return allCards.filter((card) => {
    if (lessonSet.size > 0 && !lessonSet.has(card.lesson)) return false;
    if (!sections[card.section]) return false;
    if (!picker.includeProperNouns && card.is_proper_noun) return false;
    if (!picker.includeStarred && card.is_starred) return false;
    return true;
  });
}

export function getBookStats(allCards, progressMap, bookNum, getCardStatusFn) {
  const cards = allCards.filter((c) => c.book === bookNum);
  let mastered = 0;
  let learning = 0;
  let fresh = 0;

  for (const c of cards) {
    const st = getCardStatusFn(progressMap[c.id]);
    if (st === "mastered") mastered += 1;
    else if (st === "learning") learning += 1;
    else fresh += 1;
  }

  const total = cards.length;
  return {
    total,
    mastered,
    learning,
    fresh,
    masteredPct: total ? Math.round((mastered / total) * 100) : 0,
    startedPct: total ? Math.round(((mastered + learning) / total) * 100) : 0,
  };
}

export function getLessonStats(allCards, progressMap, lessonNum, getCardStatusFn) {
  const cards = allCards.filter((c) => c.lesson === lessonNum);
  let mastered = 0;
  let learning = 0;
  for (const c of cards) {
    const st = getCardStatusFn(progressMap[c.id]);
    if (st === "mastered") mastered += 1;
    else if (st === "learning") learning += 1;
  }
  const total = cards.length;
  return {
    lesson: lessonNum,
    total,
    mastered,
    learning,
    fresh: total - mastered - learning,
    masteredPct: total ? Math.round((mastered / total) * 100) : 0,
  };
}
