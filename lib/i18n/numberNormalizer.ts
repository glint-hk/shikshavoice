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

const ENGLISH_NUMBERS: Record<string, number> = {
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
};

/**
 * Hindi number names 0–99. Unlike English, Hindi has a distinct word for every
 * number, so all of them must be listed. Each row: value, Roman spellings
 * (common speech-to-text / Hinglish variants), Devanagari spellings.
 *
 * Deliberately omitted Roman forms that collide with everyday words:
 * "saath"/"sath" (60 vs "with"), "bara" (big), "tera" (your), "chah" (want),
 * "chauda" (wide), "bis", "tis".
 */
const HINDI_NUMBERS: Array<[number, string[], string[]]> = [
  [0, ["shunya", "shoonya"], ["शून्य"]],
  [1, ["ek"], ["एक"]],
  [2, ["do"], ["दो"]],
  [3, ["teen"], ["तीन"]],
  [4, ["char", "chaar"], ["चार"]],
  [5, ["panch", "paanch"], ["पांच"]],
  [6, ["chhah", "chhe", "chhai"], ["छह", "छः", "छे"]],
  [7, ["saat"], ["सात"]],
  [8, ["aath"], ["आठ"]],
  [9, ["nau"], ["नौ"]],
  [10, ["das"], ["दस"]],
  [11, ["gyarah", "gyaarah", "gyara"], ["ग्यारह"]],
  [12, ["barah", "baarah"], ["बारह"]],
  [13, ["terah"], ["तेरह"]],
  [14, ["chaudah"], ["चौदह"]],
  [15, ["pandrah", "pandra"], ["पंद्रह", "पन्द्रह"]],
  [16, ["solah"], ["सोलह"]],
  [17, ["satrah", "satra"], ["सत्रह"]],
  [18, ["atharah", "athaarah", "athara"], ["अठारह"]],
  [19, ["unnis", "unees", "unnees"], ["उन्नीस"]],
  [20, ["bees"], ["बीस"]],
  [21, ["ikkis", "ikkees"], ["इक्कीस"]],
  [22, ["bais", "baees", "baais", "baaees"], ["बाईस"]],
  [23, ["teis", "teees", "teyis"], ["तेईस"]],
  [24, ["chaubis", "chaubees", "chobis"], ["चौबीस"]],
  [25, ["pachis", "pachees", "pachchis", "pachchees"], ["पच्चीस"]],
  [26, ["chhabbis", "chhabbees", "chabbis"], ["छब्बीस"]],
  [27, ["sattais", "sattaees", "sattaais"], ["सत्ताईस"]],
  [28, ["atthais", "atthaees", "atthaais", "athais"], ["अट्ठाईस", "अठाईस"]],
  [29, ["untis", "untees", "unatees"], ["उनतीस"]],
  [30, ["tees"], ["तीस"]],
  [31, ["ikattis", "ikatees", "iktees", "ikatis"], ["इकतीस", "इकत्तीस"]],
  [32, ["battis", "battees"], ["बत्तीस"]],
  [33, ["taintis", "taintees", "tetis"], ["तैंतीस", "तेंतीस"]],
  [34, ["chautis", "chauntees", "chauntis"], ["चौंतीस", "चौतीस"]],
  [35, ["paintis", "paintees", "pentis"], ["पैंतीस"]],
  [36, ["chhattis", "chhattees", "chattis"], ["छत्तीस"]],
  [37, ["saintis", "saintees", "sentis"], ["सैंतीस"]],
  [38, ["artis", "adtees", "artees", "adtis"], ["अड़तीस"]],
  [39, ["untalis", "untaalees", "untalees"], ["उनतालीस"]],
  [40, ["chalis", "chaalis", "chalees", "chaalees"], ["चालीस"]],
  [41, ["iktalis", "iktaalees", "iktalees"], ["इकतालीस"]],
  [42, ["bayalis", "bayaalees", "bayalees", "byalis"], ["बयालीस"]],
  [43, ["taintalis", "taintaalees", "tentalis"], ["तैंतालीस", "तेंतालीस"]],
  [44, ["chavalis", "chauvalees", "chawalis", "chauvalis"], ["चवालीस", "चौवालीस"]],
  [45, ["paintalis", "paintaalees", "pentalis"], ["पैंतालीस"]],
  [46, ["chhiyalis", "chhiyaalees", "chiyalis"], ["छियालीस"]],
  [47, ["saintalis", "saintaalees", "sentalis"], ["सैंतालीस"]],
  [48, ["artalis", "adtaalees", "adtalis"], ["अड़तालीस"]],
  [49, ["unchas", "unchaas"], ["उनचास"]],
  [50, ["pachas", "pachaas"], ["पचास"]],
  [51, ["ikyavan", "ikyaavan", "ikyawan"], ["इक्यावन"]],
  [52, ["bavan", "baavan", "bawan"], ["बावन"]],
  [53, ["tirpan", "tirepan"], ["तिरपन", "तिरेपन"]],
  [54, ["chauvan", "chauwan", "chovan"], ["चौवन"]],
  [55, ["pachpan"], ["पचपन"]],
  [56, ["chhappan", "chappan"], ["छप्पन"]],
  [57, ["sattavan", "sattaavan", "sattawan"], ["सत्तावन"]],
  [58, ["atthavan", "atthaavan", "atthawan"], ["अट्ठावन"]],
  [59, ["unsath", "unsaath"], ["उनसठ"]],
  [60, [], ["साठ"]],
  [61, ["iksath", "iksaath"], ["इकसठ"]],
  [62, ["basath", "baasath"], ["बासठ"]],
  [63, ["tirsath", "tiresath"], ["तिरसठ", "तिरेसठ"]],
  [64, ["chaunsath", "chausath"], ["चौंसठ"]],
  [65, ["painsath", "pensath"], ["पैंसठ"]],
  [66, ["chhiyasath", "chhiyaasath"], ["छियासठ"]],
  [67, ["sadsath", "sarsath"], ["सड़सठ"]],
  [68, ["adsath", "arsath"], ["अड़सठ"]],
  [69, ["unhattar"], ["उनहत्तर"]],
  [70, ["sattar"], ["सत्तर"]],
  [71, ["ikhattar"], ["इकहत्तर"]],
  [72, ["bahattar"], ["बहत्तर"]],
  [73, ["tihattar"], ["तिहत्तर"]],
  [74, ["chauhattar"], ["चौहत्तर"]],
  [75, ["pachhattar", "pachattar"], ["पचहत्तर"]],
  [76, ["chhihattar"], ["छिहत्तर"]],
  [77, ["sathattar", "satattar"], ["सतहत्तर"]],
  [78, ["athhattar", "athattar"], ["अठहत्तर"]],
  [79, ["unasi", "unaasi", "unyasi"], ["उन्यासी", "उनासी"]],
  [80, ["assi"], ["अस्सी"]],
  [81, ["ikyasi", "ikyaasi"], ["इक्यासी"]],
  [82, ["bayasi", "bayaasi"], ["बयासी"]],
  [83, ["tirasi", "tiraasi"], ["तिरासी"]],
  [84, ["chaurasi", "chauraasi"], ["चौरासी"]],
  [85, ["pachasi", "pachaasi"], ["पचासी"]],
  [86, ["chhiyasi", "chhiyaasi"], ["छियासी"]],
  [87, ["sattasi", "sataasi", "sattaasi"], ["सत्तासी"]],
  [88, ["atthasi", "atthaasi"], ["अट्ठासी"]],
  [89, ["navasi", "nawasi"], ["नवासी"]],
  [90, ["nabbe", "nabe"], ["नब्बे"]],
  [91, ["ikyanve", "ikyaanave", "ikyanbe"], ["इक्यानबे", "इक्यानवे"]],
  [92, ["banve", "baanave", "baanbe"], ["बानबे", "बानवे"]],
  [93, ["tiranve", "tiraanave", "tiranbe"], ["तिरानबे", "तिरानवे"]],
  [94, ["chauranve", "chauraanave", "chauranbe"], ["चौरानबे", "चौरानवे"]],
  [95, ["pachanve", "pachaanave", "pachanbe"], ["पचानबे", "पचानवे"]],
  [96, ["chhiyanve", "chhiyaanave", "chhiyanbe"], ["छियानबे", "छियानवे"]],
  [97, ["sattanve", "sattaanave", "sattanbe"], ["सत्तानबे", "सत्तानवे"]],
  [98, ["atthanve", "atthaanave", "atthanbe"], ["अट्ठानबे", "अट्ठानवे"]],
  [99, ["ninyanve", "ninyaanave", "ninyanbe"], ["निन्यानबे", "निन्यानवे"]],
];

/** Hindi fractional numbers: dedh = 1.5, dhai = 2.5 (also usable before sau/hazaar). */
const HINDI_FRACTIONAL: Array<[number, string[]]> = [
  [1.5, ["dedh", "derh", "डेढ़", "डेढ"]],
  [2.5, ["dhai", "dhaai", "adhai", "ढाई", "अढ़ाई"]],
];

/** Prefixes that adjust the following number: saadhe teen = 3.5, sava do = 2.25, paune paanch = 4.75. */
const FRACTION_PREFIXES: Record<string, number> = {
  saadhe: 0.5,
  sadhe: 0.5,
  saade: 0.5,
  sade: 0.5,
  साढ़े: 0.5,
  sava: 0.25,
  savaa: 0.25,
  sawa: 0.25,
  सवा: 0.25,
  paune: -0.25,
  पौने: -0.25,
};

const MULTIPLIERS: Record<string, number> = {
  hundred: 100,
  sau: 100,
  सौ: 100,
  thousand: 1000,
  hazar: 1000,
  hazaar: 1000,
  हजार: 1000,
};

const POINT_WORDS = new Set(["point", "dashamlav", "दशमलव"]);
const NEGATIVE_WORDS = new Set(["minus", "negative", "rinatmak", "ऋणात्मक"]);

/**
 * Devanagari has several spellings for the same word: chandrabindu vs anusvara
 * (पाँच / पांच) and nukta forms (अड़तीस / अडतीस, हज़ार / हजार). Fold them so
 * one dictionary entry matches all of them.
 */
function foldKey(token: string): string {
  return token.normalize("NFC").replace(/ँ/g, "ं").replace(/़/g, "");
}

function buildTable<T>(entries: Array<[string, T]>): Map<string, T> {
  const m = new Map<string, T>();
  for (const [k, v] of entries) m.set(foldKey(k), v);
  return m;
}

const NUMBER_WORDS = buildTable<number>([
  ...Object.entries(ENGLISH_NUMBERS),
  ...HINDI_NUMBERS.flatMap(([n, roman, deva]) =>
    [...roman, ...deva].map((w) => [w, n] as [string, number])
  ),
  ...HINDI_FRACTIONAL.flatMap(([n, words]) => words.map((w) => [w, n] as [string, number])),
]);
const MULTIPLIER_WORDS = buildTable(Object.entries(MULTIPLIERS));
const PREFIX_WORDS = buildTable(Object.entries(FRACTION_PREFIXES));
const ENGLISH_WORDS = new Set(Object.keys(ENGLISH_NUMBERS));

const wordValue = (t: string) => NUMBER_WORDS.get(foldKey(t));
const multiplierValue = (t: string) => MULTIPLIER_WORDS.get(foldKey(t));
const prefixValue = (t: string) => PREFIX_WORDS.get(foldKey(t));

function isNumberWord(token: string): boolean {
  return wordValue(token) !== undefined || multiplierValue(token) !== undefined;
}

export function replaceDevanagariDigits(text: string): string {
  return text.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] ?? d);
}

/**
 * Parses a run of number words starting at `start` ("one hundred twenty",
 * "twenty four", "ek sau pachpan", "dhai sau"). Returns the value, the index
 * after the run, and the largest multiplier used (for saadhe/sava/paune).
 */
function parseWordRun(
  tokens: string[],
  start: number
): { value: number; end: number; scale: number } | null {
  let total = 0;
  let current = 0;
  let scale = 1;
  let consumed = false;
  let prevToken = "";
  let i = start;
  for (; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok === "and" && consumed && i + 1 < tokens.length && isNumberWord(tokens[i + 1])) {
      continue;
    }
    const mult = multiplierValue(tok);
    if (mult !== undefined) {
      current = (current || 1) * mult;
      scale = Math.max(scale, mult);
      if (mult >= 1000) {
        total += current;
        current = 0;
      }
      consumed = true;
      prevToken = tok;
      continue;
    }
    const v = wordValue(tok);
    if (v === undefined) break;
    if (consumed) {
      const rem = current % 100;
      // "twenty four" is English-only; in Hindi "bees do" means "give twenty"
      const englishTensUnits =
        rem >= 20 && rem % 10 === 0 && v < 10 &&
        ENGLISH_WORDS.has(prevToken) && ENGLISH_WORDS.has(tok);
      if (!(rem === 0 || englishTensUnits)) break;
    }
    current += v;
    consumed = true;
    prevToken = tok;
  }
  if (!consumed) return null;
  return { value: total + current, end: i, scale };
}

/**
 * Extracts a numeric value from English, Roman Hindi, or Devanagari text.
 * Supports negative prefixes ("minus", "negative", "rinatmak"), typed decimals
 * ("2.5"), spoken decimals ("three point zero five", "do dashamlav paanch"),
 * compound numbers ("twenty four", "one hundred twenty", "ek sau pachpan"),
 * and Hindi fractions ("dedh", "dhai", "saadhe teen", "sava do", "paune paanch").
 * Does not use eval().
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

  const tokens = cleaned
    .split(" ")
    .filter(Boolean)
    .map((t) => (POINT_WORDS.has(foldKey(t)) ? "point" : t));
  const isNegative = tokens.some((t) => NEGATIVE_WORDS.has(t));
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
      const digitValues = fracTokens.map(wordValue);
      const allSingleDigits = digitValues.every(
        (v) => v !== undefined && Number.isInteger(v) && v < 10
      );
      const fracDigits =
        allSingleDigits && fracTokens.length > 1
          ? digitValues.join("")
          : String(parseWordRun(fracTokens, 0)?.value ?? "");
      if (/^\d+$/.test(fracDigits) && Number.isInteger(whole)) {
        const val = Number(`${whole}.${fracDigits}`);
        if (Number.isFinite(val)) return sign(val);
      }
    }
  }

  // First run of number words in the sentence (with optional saadhe/sava/paune)
  for (let i = 0; i < tokens.length; i++) {
    const prefix = prefixValue(tokens[i]);
    if (prefix !== undefined && i + 1 < tokens.length && isNumberWord(tokens[i + 1])) {
      const run = parseWordRun(tokens, i + 1);
      if (run) return sign(run.value + prefix * run.scale);
    }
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
