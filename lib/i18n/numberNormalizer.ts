const DEVANAGARI_DIGITS: Record<string, string> = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

const WORD_TO_NUM: Record<string, number> = {
  // English 0-20
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,

  // Roman Hindi
  shunya: 0,
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  chaar: 4,
  panch: 5,
  paanch: 5,
  chhah: 6,
  chhe: 6,
  saat: 7,
  aath: 8,
  nau: 9,
  das: 10,
  gyarah: 11,
  barah: 12,
  terah: 13,
  chaudah: 14,
  pandrah: 15,
  solah: 16,
  satrah: 17,
  atharah: 18,
  unnis: 19,
  bees: 20,
  ikkees: 21,
  baees: 22,
  teees: 23,
  chaubis: 24,
  pachees: 25,
  chhabbees: 26,
  sattaees: 27,
  atthaees: 28,
  untees: 29,
  tees: 30,
  chalis: 40,
  chaalis: 40,
  pachas: 50,
  pachaas: 50,
  saath: 60,
  sattar: 70,
  assi: 80,
  nabbe: 90,
  sau: 100,

  // Devanagari Hindi words
  शून्य: 0,
  एक: 1,
  दो: 2,
  तीन: 3,
  चार: 4,
  पांच: 5,
  पाँच: 5,
  छह: 6,
  सात: 7,
  आठ: 8,
  नौ: 9,
  दस: 10,
  ग्यारह: 11,
  बारह: 12,
  तेरह: 13,
  चौदह: 14,
  पंद्रह: 15,
  सोलह: 16,
  सत्रह: 17,
  अठारह: 18,
  उन्नीस: 19,
  बीस: 20,
  चौबीस: 24,
  पच्चीस: 25,
  तीस: 30,
  चालीस: 40,
  पचास: 50,
  साठ: 60,
  सत्तर: 70,
  अस्सी: 80,
  नब्बे: 90,
  सौ: 100,
};

const TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

const UNITS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
};

export function replaceDevanagariDigits(text: string): string {
  return text.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] ?? d);
}

/**
 * Extracts a numeric value from English, Roman Hindi, or Devanagari text.
 * Supports negative prefixes ("minus", "negative", "rinatmak") and compound
 * English numbers ("twenty four", "twenty-four"). Does not use eval().
 */
export function parseSpokenNumber(raw: string): number | null {
  const cleaned = replaceDevanagariDigits(raw)
    .toLowerCase()
    .replace(/[-–—]/g, (m, offset, str) => {
      // Keep leading minus before digit, convert hyphen between words to space
      const nextChar = str[offset + 1];
      return nextChar && /\d/.test(nextChar) ? "-" : " ";
    })
    .replace(/[.,?!।]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return null;

  // Direct numeric match (e.g. "-3", "24", "4.5")
  const directMatch = cleaned.match(/(?:^|\s)(-?\d+(?:\.\d+)?)(?:\s|$)/);
  if (directMatch) {
    const num = Number(directMatch[1]);
    if (Number.isFinite(num)) return num;
  }

  // Check negative prefix
  const isNegative = /\b(minus|negative|rinatmak|ऋणात्मक)\b/.test(cleaned);

  // Spoken decimal like "three point five" or "two point twenty five"
  const pointMatch = cleaned.match(
    /\b([a-z]+|\d+)\s+point\s+([a-z]+(?:\s+[a-z]+)?|\d+)\b/
  );
  if (pointMatch) {
    const whole = parseSpokenNumber(pointMatch[1]);
    const frac = parseSpokenNumber(pointMatch[2]);
    if (whole !== null && frac !== null && frac >= 0) {
      const val = Number(`${Math.abs(whole)}.${frac}`);
      if (Number.isFinite(val)) return isNegative ? -val : val;
    }
  }

  const tokens = cleaned
    .split(" ")
    .filter(
      (t) =>
        t &&
        !["minus", "negative", "rinatmak", "ऋणात्मक", "and"].includes(t)
    );

  // "one hundred"
  for (let i = 0; i < tokens.length - 1; i++) {
    if (tokens[i] === "one" && tokens[i + 1] === "hundred") {
      return isNegative ? -100 : 100;
    }
  }

  // Compound English tens + units (e.g. "twenty four")
  for (let i = 0; i < tokens.length - 1; i++) {
    const tensVal = TENS[tokens[i]];
    const unitVal = UNITS[tokens[i + 1]];
    if (tensVal !== undefined && unitVal !== undefined) {
      const val = tensVal + unitVal;
      return isNegative ? -val : val;
    }
  }

  // Single word match
  for (const token of tokens) {
    if (WORD_TO_NUM[token] !== undefined) {
      const val = WORD_TO_NUM[token];
      return isNegative ? -val : val;
    }
  }

  return null;
}

const CONFUSABLE_NUMBER_PAIRS: Array<[number, number]> = [
  [13, 30],
  [14, 40],
  [15, 50],
  [16, 60],
  [17, 70],
  [18, 80],
  [19, 90],
];

/**
 * Checks whether speech recognition alternatives contain a classic confusable
 * number pair (e.g., 15 vs 50) so we can clarify before mutating state.
 */
export function detectAmbiguousNumbers(
  alternatives: string[]
): [number, number] | null {
  if (alternatives.length < 2) return null;
  const nums = new Set<number>();
  for (const alt of alternatives) {
    const n = parseSpokenNumber(alt);
    if (n !== null) nums.add(n);
  }
  for (const [a, b] of CONFUSABLE_NUMBER_PAIRS) {
    if (nums.has(a) && nums.has(b)) {
      return [a, b];
    }
  }
  return null;
}
