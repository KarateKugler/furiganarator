/**
 * Furigana Tokenizer
 * Segments Japanese text using longest-match against FURIGANA_DICT (214K entries).
 * The dictionary is pre-sorted by key length descending, so we iterate by length.
 */

const FuriganaTokenizer = (() => {
  const KANJI_REGEX = /[\u4E00-\u9FFF\u3400-\u4DBF]/;
  const NUMERIC_KANJI = new Set(["〇", "零", "一", "二", "三", "四", "五", "六", "七", "八", "九"]);
  const DIGIT_READINGS = {
    "〇": "れい",
    "零": "れい",
    "一": "いち",
    "二": "に",
    "三": "さん",
    "四": "よん",
    "五": "ご",
    "六": "ろく",
    "七": "なな",
    "八": "はち",
    "九": "きゅう"
  };
  const COUNTER_READINGS = {
    "年": "ねん",
    "月": "がつ",
    "日": "にち",
    "時": "じ",
    "分": "ふん",
    "号": "ごう"
  };

  function isKanji(ch) {
    return KANJI_REGEX.test(ch);
  }

  function containsKanji(str) {
    return KANJI_REGEX.test(str);
  }

  function isNumericKanji(ch) {
    return NUMERIC_KANJI.has(ch);
  }

  function getSpecialToken(text, index) {
    let end = index;
    while (end < text.length && isNumericKanji(text[end])) end++;

    const numericPart = text.slice(index, end);
    if (numericPart.length >= 2) {
      const reading = numericPart
        .split("")
        .map((char) => DIGIT_READINGS[char])
        .join("");
      const suffix = COUNTER_READINGS[text[end]];

      if (suffix) {
        return {
          text: text.slice(index, end + 1),
          reading: reading + suffix,
          length: numericPart.length + 1
        };
      }

      return {
        text: numericPart,
        reading,
        length: numericPart.length
      };
    }

    if (text[index] === "方" && index > 0 && text[index - 1] === "の") {
      return { text: "方", reading: "ほう", length: 1 };
    }

    return null;
  }

  // Build a length-indexed lookup for fast longest-match
  let lengthIndex = null; // { maxLen, dict }

  function ensureIndex() {
    if (lengthIndex) return lengthIndex;
    const dict = window.FURIGANA_DICT || {};
    let maxLen = 0;
    for (const key in dict) {
      if (key.length > maxLen) maxLen = key.length;
    }
    lengthIndex = { maxLen, dict };
    return lengthIndex;
  }

  /**
   * Tokenize text into [{text, reading}] segments.
   * reading = null means non-kanji (pass through as-is).
   */
  function tokenize(text) {
    if (!text || !containsKanji(text)) return [{ text, reading: null }];

    const { maxLen, dict } = ensureIndex();
    const tokens = [];
    let i = 0;

    while (i < text.length) {
      // If not kanji, consume all non-kanji chars
      if (!isKanji(text[i])) {
        let j = i;
        while (j < text.length && !isKanji(text[j])) j++;
        tokens.push({ text: text.slice(i, j), reading: null });
        i = j;
        continue;
      }

      // Try longest match first
      let matched = false;
      const remaining = text.length - i;
      const tryLen = Math.min(maxLen, remaining);
      const specialToken = getSpecialToken(text, i);

      if (specialToken) {
        tokens.push({ text: specialToken.text, reading: specialToken.reading });
        i += specialToken.length;
        continue;
      }

      for (let len = tryLen; len >= 1; len--) {
        const candidate = text.slice(i, i + len);
        const reading = dict[candidate];
        if (reading !== undefined) {
          if (candidate === "方" && i > 0 && text[i - 1] === "の") {
            tokens.push({ text: candidate, reading: "ほう" });
            i += len;
            matched = true;
            break;
          }

          if (candidate === "年" && i > 0 && isNumericKanji(text[i - 1])) {
            tokens.push({ text: candidate, reading: "ねん" });
            i += len;
            matched = true;
            break;
          }

          tokens.push({ text: candidate, reading });
          i += len;
          matched = true;
          break;
        }
      }

      if (!matched) {
        // Single kanji with no reading — emit as-is
        tokens.push({ text: text[i], reading: null });
        i++;
      }
    }

    return tokens;
  }

  return { tokenize, isKanji, containsKanji };
})();

if (typeof window !== 'undefined') {
  window.FuriganaTokenizer = FuriganaTokenizer;
}
