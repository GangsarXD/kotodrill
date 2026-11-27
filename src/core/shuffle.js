export function fisherYatesShuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateMultipleChoices(targetCard, poolCards, direction = "kanji_to_reading", count = 4) {
  const keyFn = (c) =>
    direction === "reading_to_kanji"
      ? c.kanji
      : `${c.reading}::${c.meaning_id}`;

  const usedKeys = new Set([keyFn(targetCard)]);

  const sameType = [];
  const sameBook = [];
  const others = [];

  for (const c of poolCards) {
    if (c.id === targetCard.id) continue;
    if (c.word_type === targetCard.word_type && c.book === targetCard.book) {
      sameType.push(c);
    } else if (c.book === targetCard.book) {
      sameBook.push(c);
    } else {
      others.push(c);
    }
  }

  const candidates = [
    ...fisherYatesShuffle(sameType),
    ...fisherYatesShuffle(sameBook),
    ...fisherYatesShuffle(others),
  ];

  const distractors = [];
  for (const c of candidates) {
    if (distractors.length >= count - 1) break;
    const k = keyFn(c);
    if (!usedKeys.has(k)) {
      usedKeys.add(k);
      distractors.push(c);
    }
  }

  return fisherYatesShuffle([targetCard, ...distractors]);
}
