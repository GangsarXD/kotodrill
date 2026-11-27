const ROMAJI_TABLE = {

  kya: "きゃ", kyu: "きゅ", kyo: "きょ",
  gya: "ぎゃ", gyu: "ぎゅ", gyo: "ぎょ",
  sha: "しゃ", shu: "しゅ", sho: "しょ",
  sya: "しゃ", syu: "しゅ", syo: "しょ",
  cha: "ちゃ", chu: "ちゅ", cho: "ちょ",
  tya: "ちゃ", tyu: "ちゅ", tyo: "ちょ",
  cya: "ちゃ", cyu: "ちゅ", cyo: "ちょ",
  jya: "じゃ", jyu: "じゅ", jyo: "じょ",
  zya: "じゃ", zyu: "じゅ", zyo: "じょ",
  dya: "ぢゃ", dyu: "ぢゅ", dyo: "ぢょ",
  nya: "にゃ", nyu: "にゅ", nyo: "にょ",
  hya: "ひゃ", hyu: "ひゅ", hyo: "ひょ",
  bya: "びゃ", byu: "びゅ", byo: "びょ",
  pya: "ぴゃ", pyu: "ぴゅ", pyo: "ぴょ",
  mya: "みゃ", myu: "みゅ", myo: "みょ",
  rya: "りゃ", ryu: "りゅ", ryo: "りょ",
  shi: "し", chi: "ち", tsu: "つ",
  xtu: "っ", ltu: "っ", xya: "ゃ", xyu: "ゅ", xyo: "ょ",

  ka: "か", ki: "き", ku: "く", ke: "け", ko: "こ",
  ga: "が", gi: "ぎ", gu: "ぐ", ge: "げ", go: "ご",
  sa: "さ", si: "し", su: "す", se: "せ", so: "そ",
  za: "ざ", zi: "じ", zu: "ず", ze: "ぜ", zo: "ぞ",
  ja: "じゃ", ji: "じ", ju: "じゅ", je: "じぇ", jo: "じょ",
  ta: "た", ti: "ち", tu: "つ", te: "て", to: "と",
  da: "だ", di: "ぢ", du: "づ", de: "で", do: "ど",
  na: "な", ni: "に", nu: "ぬ", ne: "ね", no: "の",
  ha: "は", hi: "ひ", hu: "ふ", he: "へ", ho: "ほ",
  fu: "ふ",
  ba: "ば", bi: "び", bu: "ぶ", be: "べ", bo: "ぼ",
  pa: "ぱ", pi: "ぴ", pu: "ぷ", pe: "ぺ", po: "ぽ",
  ma: "ま", mi: "み", mu: "む", me: "め", mo: "も",
  ya: "や", yu: "ゆ", yo: "よ",
  ra: "ら", ri: "り", ru: "る", re: "れ", ro: "ろ",
  wa: "わ", wi: "ゐ", we: "ゑ", wo: "を",
  nn: "ん", "n'": "ん",
  xa: "ぁ", xi: "ぃ", xu: "ぅ", xe: "ぇ", xo: "ぉ",
  la: "ぁ", li: "ぃ", lu: "ぅ", le: "ぇ", lo: "ぉ",

  a: "あ", i: "い", u: "う", e: "え", o: "お",
  "-": "ー",
};

const VOWELS = new Set(["a", "i", "u", "e", "o", "y"]);
const SOKUON_CONSONANTS = new Set([
  "k", "g", "s", "z", "t", "d", "h", "f", "b", "p", "m", "r", "w", "c", "j", "v",
]);

export function romajiToHiragana(input, finalize = false) {
  const src = input.toLowerCase();
  let out = "";
  let i = 0;

  while (i < src.length) {
    const ch = src[i];

    if (ch.charCodeAt(0) > 127 || ch === " ") {
      out += ch;
      i += 1;
      continue;
    }

    if (src.slice(i, i + 3) === "tch") {
      out += "っ";
      i += 1;
      continue;
    }

    if (
      i + 1 < src.length &&
      ch === src[i + 1] &&
      SOKUON_CONSONANTS.has(ch)
    ) {
      out += "っ";
      i += 1;
      continue;
    }

    const three = src.slice(i, i + 3);
    if (three.length === 3 && ROMAJI_TABLE[three]) {
      out += ROMAJI_TABLE[three];
      i += 3;
      continue;
    }

    const two = src.slice(i, i + 2);
    if (two.length === 2 && ROMAJI_TABLE[two]) {
      out += ROMAJI_TABLE[two];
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
