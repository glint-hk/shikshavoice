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
  pachpan: 55,
  pachaas: 50,
  sattar: 70,
  assi: 80,
  nabbe: 90,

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
  पचपन: 55,
  साठ: 60,
  सत्तर: 70,
  अस्सी: 80,
  नब्बे: 90,
};

export function replaceDevanagariDigits(text: string): string {
  return text.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] ?? d);
}

const MULTIPLIERS: Record<string, number> = {
  hundred: 100,
  sau: 100,
  सौ: 100,
  thousand: 1000,
  hazar: 1000,
  hazaar: 1000,
  हजार: 1000,
  हज़ार: 1000,
};

const NEGATIVE_WORDS = ["minus", "negative", "rinatmak", "ऋणात्मक"];

function isNumberWord(token: string): boolean {
  return WORD_TO_NUM[token] !== undefined || MULTIPLIERS[token] !== undefined;
}

/**
 * Parses a run of number words starting at `start` ("one hundred twenty",
 * "twenty four", "ek sau bees"). Returns the value and the index after the run.
 */
function parseWordRun(
  tokens: string[],
  start: number
): { value: number; end: number } | null {
  let total = 0;
  let current = 0;
  let consumed = false;
  let i = start;
  for (; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok === "and" && consumed && i + 1 < tokens.length && isNumberWord(tokens[i + 1])) {
      continue;
    }
    const mult = MULTIPLIERS[tok];
    if (mult !== undefined) {
      current = (current || 1) * mult;
      if (mult >= 1000) {
        total += current;
        current = 0;
      }
      consumed = true;
      continue;
    }
    const v = WORD_TO_NUM[tok];
    if (v === undefined) break;
    if (consumed) {
      const rem = current % 100;
      const canAppend =
        rem === 0 || (rem >= 20 && rem % 10 === 0 && v < 10);
      if (!canAppend) break;
    }
    current += v;
    consumed = true;
  }
  if (!consumed) return null;
  return { value: total + current, end: i };
}

/**
 * Extracts a numeric value from English, Roman Hindi, or Devanagari text.
 * Supports negative prefixes ("minus", "negative", "rinatmak"), typed decimals
 * ("2.5"), spoken decimals ("three point zero five"), and compound numbers
 * ("twenty four", "one hundred twenty", "ek sau bees"). Does not use eval().
 */
export function parseSpokenNumber(raw: string): number | null {
  const cleaned = replaceDevanagariDigits(raw)
    .toLowerCase()
    .replace(/[-–—]/g, (m, offset, str) => {
      // Keep leading minus before digit, convert hyphen between words to space
      const nextChar = str[offset + 1];
      return nextChar && /\d/.test(nextChar) ? "-" : " ";
    })
    // Strip punctuation but keep a decimal point that sits between digits
    .replace(/(?<!\d)\.|\.(?!\d)|[,?!।]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return null;

  const tokens = cleaned.split(" ").filter(Boolean);
  const isNegative = tokens.some((t) => NEGATIVE_WORDS.includes(t));
  const sign = (n: number) => (isNegative && n > 0 ? -n : n);

  // Direct numeric match (e.g. "-3", "24", "4.5")
  for (const t of tokens) {
    if (/^-?\d+(?:\.\d+)?$/.test(t)) {
      const num = Number(t);
      if (Number.isFinite(num)) return sign(num);
    }
  }

  // Spoken decimal like "three point five", "two point twenty five", "point five"
  const pointIdx = tokens.indexOf("point");
  if (pointIdx !== -1 && pointIdx + 1 < tokens.length) {
    const fracTokens: string[] = [];
    for (let j = pointIdx + 1; j < tokens.length && isNumberWord(tokens[j]); j++) {
      fracTokens.push(tokens[j]);
    }
    if (fracTokens.length > 0) {
      let wholeStart = pointIdx;
      while (wholeStart > 0 && isNumberWord(tokens[wholeStart - 1])) wholeStart--;
      const whole =
        wholeStart < pointIdx ? parseWordRun(tokens, wholeStart)?.value ?? 0 : 0;
      const allSingleDigits = fracTokens.every(
        (t) => WORD_TO_NUM[t] !== undefined && WORD_TO_NUM[t] < 10
      );
      const fracDigits = allSingleDigits && fracTokens.length > 1
        ? fracTokens.map((t) => WORD_TO_NUM[t]).join("")
        : String(parseWordRun(fracTokens, 0)?.value ?? "");
      if (fracDigits) {
        const val = Number(`${whole}.${fracDigits}`);
        if (Number.isFinite(val)) return sign(val);
      }
    }
  }

  // First run of number words in the sentence
  for (let i = 0; i < tokens.length; i++) {
    if (isNumberWord(tokens[i])) {
      const run = parseWordRun(tokens, i);
      if (run) return sign(run.value);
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
