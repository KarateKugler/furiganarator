/**
 * Furigana Tokenizer
 * Segments Japanese text using longest-match against FURIGANA_DICT (214K entries).
 * The dictionary is pre-sorted by key length descending, so we iterate by length.
 */

const FuriganaTokenizer = (() => {
  const KANJI_REGEX = /[\u4E00-\u9FFF\u3400-\u4DBF]/;

  function isKanji(ch) {
    return KANJI_REGEX.test(ch);
  }

  function containsKanji(str) {
    return KANJI_REGEX.test(str);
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

      for (let len = tryLen; len >= 1; len--) {
        const candidate = text.slice(i, i + len);
        const reading = dict[candidate];
        if (reading !== undefined) {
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
