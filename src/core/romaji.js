const ROMAJI_TABLE = {
  kya: "きゃ", kyu: "きゅ", kyo: "きょ",
  gya: "ぎゃ", gyu: "ぎゅ", gyo: "ぎょ",
  sha: "しゃ", shu: "しゅ", sho: "しょ",
  sya: "しゃ", syu: "しゅ", syo: "しょ",
  ja: "じゃ", ju: "じゅ", jo: "じょ",
  jya: "じゃ", jyu: "じゅ", jyo: "じょ",
  zya: "じゃ", zyu: "じゅ", zyo: "じょ",
  cha: "ちゃ", chu: "ちゅ", cho: "ちょ",
  tya: "ちゃ", tyu: "ちゅ", tyo: "ちょ",
  cya: "ちゃ", cyu: "ちゅ", cyo: "ちょ",
  nya: "にゃ", nyu: "にゅ", nyo: "にょ",
  hya: "ひゃ", hyu: "ひゅ", hyo: "ひょ",
  bya: "びゃ", byu: "びゅ", byo: "びょ",
  pya: "ぴゃ", pyu: "ぴゅ", pyo: "ぴょ",
  mya: "みゃ", myu: "みゅ", myo: "みょ",
  rya: "りゃ", ryu: "りゅ", ryo: "りょ",
  shi: "し", chi: "ち", tsu: "つ",
  ltsu: "っ", xtsu: "っ",
  la: "ぁ", li: "ぃ", lu: "ぅ", le: "ぇ", lo: "ぉ",
  xa: "ぁ", xi: "ぃ", xu: "ぅ", xe: "ぇ", xo: "ぉ",
  lya: "ゃ", lyu: "ゅ", lyo: "ょ",
  xya: "ゃ", xyu: "ゅ", xyo: "ょ",
  ltu: "っ", xtu: "っ",
  ka: "か", ki: "き", ku: "く", ke: "け", ko: "こ",
  ga: "が", gi: "ぎ", gu: "ぐ", ge: "げ", go: "ご",
  sa: "さ", si: "し", su: "す", se: "せ", so: "そ",
  za: "ざ", zi: "じ", ji: "じ", zu: "ず", ze: "ぜ", zo: "ぞ",
  ta: "た", ti: "ち", tu: "つ", te: "て", to: "と",
  da: "だ", di: "ぢ", du: "づ", de: "で", do: "ど",
  na: "な", ni: "に", nu: "ぬ", ne: "ね", no: "の",
  ha: "は", hi: "ひ", hu: "ふ", fu: "ふ", he: "へ", ho: "ほ",
  ba: "ば", bi: "び", bu: "ぶ", be: "べ", bo: "ぼ",
  pa: "ぱ", pi: "ぴ", pu: "ぷ", pe: "ぺ", po: "ぽ",
  ma: "ま", mi: "み", mu: "む", me: "め", mo: "も",
  ya: "や", yu: "ゆ", yo: "よ",
  ra: "ら", ri: "り", ru: "る", re: "れ", ro: "ろ",
  wa: "わ", wi: "ゐ", we: "ゑ", wo: "を",
  fa: "ふぁ", fi: "ふぃ", fe: "ふぇ", fo: "ふぉ",
  va: "ゔぁ", vi: "ゔぃ", vu: "ゔ", ve: "ゔぇ", vo: "ゔぉ",
  nn: "ん", "n'": "ん",
  a: "あ", i: "い", u: "う", e: "え", o: "お",
  "-": "ー",
};

const VOWELS = new Set(["a", "i", "u", "e", "o", "y"]);
const DOUBLE_CONSONANTS = new Set([
  "k", "g", "s", "z", "j", "t", "d", "c", "h", "b", "p", "f", "m", "r", "w", "v",
]);

const DIGIT_TO_KANJI = {
  0: "〇", 1: "一", 2: "二", 3: "三", 4: "四",
  5: "五", 6: "六", 7: "七", 8: "八", 9: "九",
};

const KANJI_NUM_READINGS = {
  〇: ["ぜろ", "れい", "まる"],
  一: ["いち", "いっ", "ひと"],
  二: ["に", "ふた"],
  三: ["さん", "みっ"],
  四: ["よん", "し", "よっ", "よ"],
  五: ["ご", "いつ"],
  六: ["ろく", "ろっ", "むっ"],
  七: ["なな", "しち"],
  八: ["はち", "はっ", "やっ"],
  九: ["きゅう", "く", "ここの"],
  十: ["じゅう", "じゅっ", "じっ", "とお"],
  百: ["ひゃく", "びゃく", "ぴゃく"],
  千: ["せん", "ぜん"],
};

const KANJI_RUN_RE = /([\u4e00-\u9fff々〆ヵヶ〇]+)/g;
const KANJI_ONLY_RE = /^[\u4e00-\u9fff々〆ヵヶ〇]+$/;

export function romajiToHiragana(input, finalize = false) {
  const src = String(input || "").toLowerCase();
  let out = "";
  let i = 0;

  while (i < src.length) {
    const ch = src[i];

    if (
      i + 1 < src.length &&
      ch === src[i + 1] &&
      DOUBLE_CONSONANTS.has(ch)
    ) {
      out += "っ";
      i += 1;
      continue;
    }

    const s4 = src.slice(i, i + 4);
    if (s4.length === 4 && ROMAJI_TABLE[s4]) {
      out += ROMAJI_TABLE[s4];
      i += 4;
      continue;
    }

    const s3 = src.slice(i, i + 3);
    if (s3.length === 3 && ROMAJI_TABLE[s3]) {
      out += ROMAJI_TABLE[s3];
      i += 3;
      continue;
    }

    const s2 = src.slice(i, i + 2);
    if (s2.length === 2 && ROMAJI_TABLE[s2]) {
      out += ROMAJI_TABLE[s2];
      i += 2;
      continue;
    }

    if (ch === "n") {
      const next = src[i + 1];
      if (!next) {
        out += finalize ? "ん" : "n";
        i += 1;
        continue;
      }
      if (!VOWELS.has(next) && next !== "n" && next !== "'") {
        out += "ん";
        i += 1;
        continue;
      }
    }

    if (ROMAJI_TABLE[ch]) {
      out += ROMAJI_TABLE[ch];
      i += 1;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

export function normalizeReading(text) {
  return romajiToHiragana(String(text || "").trim(), true)
    .replace(/\s+/g, "")
    .replace(/[\u30a1-\u30f6]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60)
    );
}

function intToKanji(num) {
  if (num === 0) return "〇";
  if (num > 9999) {
    return String(num).replace(/[0-9]/g, (d) => DIGIT_TO_KANJI[d] || d);
  }
  const units = [
    [1000, "千"],
    [100, "百"],
    [10, "十"],
  ];
  let n = num;
  let res = "";
  for (const [val, sym] of units) {
    const q = Math.floor(n / val);
    if (q > 0) {
      res += (q === 1 ? "" : DIGIT_TO_KANJI[q]) + sym;
      n %= val;
    }
  }
  if (n > 0) res += DIGIT_TO_KANJI[n];
  return res;
}

export function normalizeArabicDigitsToKanji(text) {
  return String(text || "")
    .replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0))
    .replace(/\d+/g, (m) => intToKanji(parseInt(m, 10)));
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function expandKanjiChunkPattern(kanjiText, reading) {
  if (!reading) return escapeRegExp(kanjiText);
  if (kanjiText.length > 1) {
    for (let i = 0; i < kanjiText.length; i += 1) {
      const ch = kanjiText[i];
      const numReadings = KANJI_NUM_READINGS[ch];
      if (!numReadings) continue;
      const prefixK = kanjiText.slice(0, i);
      const suffixK = kanjiText.slice(i + 1);
      for (const r of numReadings) {
        let expanded = null;
        if (!prefixK) {
          if (reading.startsWith(r) && reading.length > r.length) {
            expanded = `(?:${escapeRegExp(ch)}|${escapeRegExp(r)})${expandKanjiChunkPattern(
              suffixK,
              reading.slice(r.length)
            )}`;
          }
        } else if (!suffixK) {
          if (reading.endsWith(r) && reading.length > r.length) {
            expanded = `${expandKanjiChunkPattern(
              prefixK,
              reading.slice(0, reading.length - r.length)
            )}(?:${escapeRegExp(ch)}|${escapeRegExp(r)})`;
          }
        } else {
          const pos = reading.indexOf(r);
          if (pos > 0 && pos + r.length < reading.length) {
            expanded = `${expandKanjiChunkPattern(
              prefixK,
              reading.slice(0, pos)
            )}(?:${escapeRegExp(ch)}|${escapeRegExp(r)})${expandKanjiChunkPattern(
              suffixK,
              reading.slice(pos + r.length)
            )}`;
          }
        }
        if (expanded) {
          return `(?:${escapeRegExp(kanjiText)}|${escapeRegExp(reading)}|${expanded})`;
        }
      }
    }
  }
  return `(?:${escapeRegExp(kanjiText)}|${escapeRegExp(reading)})`;
}

export function matchesKanjiKanaPair(userNorm, jpNorm, kanaNorm) {
  if (!userNorm) return false;
  if (userNorm === jpNorm || userNorm === kanaNorm) return true;
  if (!jpNorm || !kanaNorm || jpNorm === kanaNorm) return false;

  const parts = jpNorm.split(KANJI_RUN_RE).filter(Boolean);
  const alignPattern = parts
    .map((p) => (KANJI_ONLY_RE.test(p) ? "(.+?)" : escapeRegExp(p)))
    .join("");

  const match = new RegExp(`^${alignPattern}$`).exec(kanaNorm);
  if (!match) return false;

  let groupIdx = 1;
  const flexPattern = parts
    .map((p) => {
      if (KANJI_ONLY_RE.test(p)) {
        const reading = match[groupIdx++] || "";
        return expandKanjiChunkPattern(p, reading);
      }
      return escapeRegExp(p);
    })
    .join("");

  return new RegExp(`^${flexPattern}$`).test(userNorm);
}

export function attachRomajiInput(inputEl) {
  let composing = false;
  let lastCompositionEnd = 0;

  inputEl.addEventListener("compositionstart", () => {
    composing = true;
    inputEl.dataset.composing = "1";
  });

  inputEl.addEventListener("compositionend", () => {
    composing = false;
    lastCompositionEnd = Date.now();
    inputEl.dataset.composing = "0";
  });

  inputEl.addEventListener("input", (e) => {
    if (composing || e.isComposing) return;
    if (Date.now() - lastCompositionEnd < 80) return;
    if (e.inputType && e.inputType.toLowerCase().includes("composition")) return;
    if (e.data && /[^\x00-\x7f]/.test(e.data)) return;
    if (!/[a-zA-Z]/.test(inputEl.value)) return;

    const start = inputEl.selectionStart;
    const before = inputEl.value;
    const converted = romajiToHiragana(before, false);
    if (converted !== before) {
      inputEl.value = converted;
      if (typeof start === "number") {
        const diff = before.length - converted.length;
        const nextPos = Math.max(0, start - diff);
        inputEl.setSelectionRange(nextPos, nextPos);
      }
    }
  });
}
