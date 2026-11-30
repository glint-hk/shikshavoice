import { describe, expect, it } from "vitest";
import {
  parseCommandDeterministically,
  type ParseContext,
} from "@/lib/conversation/commandParser";
import { parseSpokenNumber } from "@/lib/i18n/numberNormalizer";
import {
  createInitialSessionState,
  executeStructuredAction,
} from "@/lib/state/sessionReducer";
import { ASSESSMENT_QUESTIONS } from "@/lessons/assessments";
import { StructuredActionSchema } from "@/lib/validation/actionSchema";

describe("Hindi numbers 0–99", () => {
  it.each([
    ["ikkis", 21], ["teis", 23], ["chhattis", 36], ["bayalis", 42], ["unchas", 49],
    ["ikyavan", 51], ["pachpan", 55], ["unsath", 59], ["chaunsath", 64], ["unhattar", 69],
    ["pachhattar", 75], ["unasi", 79], ["chaurasi", 84], ["navasi", 89], ["ninyanve", 99],
  ])("Roman %s = %i", (word, n) => {
    expect(parseSpokenNumber(`mera answer ${word} hai`)).toBe(n);
  });

  it.each([
    ["इक्कीस", 21], ["छत्तीस", 36], ["पचपन", 55], ["साठ", 60], ["चौंसठ", 64],
    ["अट्ठासी", 88], ["निन्यानवे", 99], ["निन्यानबे", 99],
  ])("Devanagari %s = %i", (word, n) => {
    expect(parseSpokenNumber(`मेरा उत्तर ${word} है`)).toBe(n);
  });

  it("folds Devanagari spelling variants (chandrabindu, nukta)", () => {
    expect(parseSpokenNumber("पाँच")).toBe(5);
    expect(parseSpokenNumber("पांच")).toBe(5);
    expect(parseSpokenNumber("अडतीस")).toBe(38);
    expect(parseSpokenNumber("अड़तीस")).toBe(38);
    expect(parseSpokenNumber("दो हज़ार")).toBe(2000);
  });

  it("parses every assessment answer when spoken in Hindi", () => {
    const hindi: Record<number, string> = {
      0: "shunya", 3: "teen", 4: "chaar", 5: "paanch", 7: "saat",
      24: "chaubis", 30: "tees", 55: "pachpan",
    };
    for (const q of ASSESSMENT_QUESTIONS) {
      expect(parseSpokenNumber(`mera answer ${hindi[q.expectedAnswer]} hai`)).toBe(q.expectedAnswer);
    }
  });

  it("handles hundreds in Hindi", () => {
    expect(parseSpokenNumber("ek sau pachpan")).toBe(155);
    expect(parseSpokenNumber("do sau")).toBe(200);
    expect(parseSpokenNumber("दो सौ पचास")).toBe(250);
  });

  it("handles Hindi fractions", () => {
    expect(parseSpokenNumber("dedh")).toBe(1.5);
    expect(parseSpokenNumber("dhai")).toBe(2.5);
    expect(parseSpokenNumber("ढाई")).toBe(2.5);
    expect(parseSpokenNumber("saadhe teen")).toBe(3.5);
    expect(parseSpokenNumber("साढ़े चार")).toBe(4.5);
    expect(parseSpokenNumber("sava do")).toBe(2.25);
    expect(parseSpokenNumber("paune paanch")).toBe(4.75);
    expect(parseSpokenNumber("dedh sau")).toBe(150);
    expect(parseSpokenNumber("saadhe teen sau")).toBe(350);
    expect(parseSpokenNumber("do dashamlav paanch")).toBe(2.5);
  });

  it("does not glue Hindi tens and units like English", () => {
    // "bees do" = "give twenty", not 22
    expect(parseSpokenNumber("bees do")).toBe(20);
    expect(parseSpokenNumber("twenty two")).toBe(22);
  });

  it("does not read common Hinglish words as numbers", () => {
    for (const w of ["bara karo", "tera answer", "main chah raha", "chauda", "base ke saath"]) {
      expect(parseSpokenNumber(w)).toBeNull();
    }
  });

  it("Hindi height change flows through the parser", () => {
    const ctx: ParseContext = { lesson: "geometry", assessmentActive: false, pendingConfirmation: null };
    const a = parseCommandDeterministically("height saadhe teen kar do", ctx)!;
    expect(a).toMatchObject({ action: "MODIFY_PARAMETER", parameter: "height", value: 3.5 });
  });
});

describe('"Give me the answer"', () => {
  const ctx: ParseContext = { lesson: "geometry", assessmentActive: true, pendingConfirmation: null };

  it.each([
    "Give me the answer", "tell me the answer", "What is the answer?", "what's the correct answer",
    "show me the answer", "I give up", "answer batao", "jawab bata do", "sahi uttar kya hai",
    "main haar gaya", "उत्तर बताओ", "सही जवाब क्या है",
  ])("%s -> REVEAL_ANSWER", (t) => {
    expect(parseCommandDeterministically(t, ctx)?.action).toBe("REVEAL_ANSWER");
  });

  it("still submits real answers", () => {
    expect(parseCommandDeterministically("my answer is 24", ctx)).toMatchObject({
      action: "SUBMIT_ANSWER", numericAnswer: 24,
    });
    expect(parseCommandDeterministically("the answer is twenty four", ctx)).toMatchObject({
      action: "SUBMIT_ANSWER", numericAnswer: 24,
    });
  });

  it("is a valid schema action", () => {
    expect(StructuredActionSchema.safeParse({ action: "REVEAL_ANSWER" }).success).toBe(true);
  });

  it("hints first if untried, then reveals, then won't score the question", () => {
    let state = createInitialSessionState();
    state = executeStructuredAction(state, null, { action: "SELECT_LESSON", lesson: "geometry" }).nextState;
    state = executeStructuredAction(state, null, { action: "START_ASSESSMENT" }).nextState;
    const qid = state.assessmentProgress.currentQuestionId!;

    // 1st ask: hint, no answer leaked
    let res = executeStructuredAction(state, null, { action: "REVEAL_ANSWER" });
    expect(res.spokenResponse).toContain("hint");
    expect(res.spokenResponse).not.toContain("24");
    state = res.nextState;
    expect(state.assessmentProgress.hintIndex).toBe(1);

    // 2nd ask: reveal with explanation, marked for review
    res = executeStructuredAction(state, null, { action: "REVEAL_ANSWER" });
    expect(res.spokenResponse).toContain("The answer is 24 square units");
    state = res.nextState;
    expect(state.assessmentProgress.revealedIds).toContain(qid);
    expect(state.assessmentProgress.conceptsToReview).toContain(qid);
    expect(state.assessmentProgress.attemptedIds).toContain(qid);

    // Answering now isn't scored
    res = executeStructuredAction(state, null, { action: "SUBMIT_ANSWER", answer: "24", numericAnswer: 24 });
    expect(res.spokenResponse).toContain("won't be scored");
    expect(res.nextState.assessmentProgress.correctFirstAttemptIds).not.toContain(qid);
  });

  it("reveals immediately after a wrong attempt", () => {
    let state = createInitialSessionState();
    state = executeStructuredAction(state, null, { action: "START_ASSESSMENT" }).nextState;
    state = executeStructuredAction(state, null, { action: "SUBMIT_ANSWER", answer: "10", numericAnswer: 10 }).nextState;
    const res = executeStructuredAction(state, null, { action: "REVEAL_ANSWER" });
    expect(res.spokenResponse).toContain("The answer is 24");
  });

  it("speaks Hindi when the session language is Hindi", () => {
    let state: ReturnType<typeof createInitialSessionState> = {
      ...createInitialSessionState(),
      responseLanguage: "hi",
    };
    state = executeStructuredAction(state, null, { action: "START_ASSESSMENT" }).nextState;
    state = executeStructuredAction(state, null, { action: "REVEAL_ANSWER" }).nextState;
    const res = executeStructuredAction(state, null, { action: "REVEAL_ANSWER" });
    expect(res.spokenResponse).toContain("उत्तर 24 है");
  });

  it("works when no question is active", () => {
    const res = executeStructuredAction(createInitialSessionState(), null, { action: "REVEAL_ANSWER" });
    expect(res.spokenResponse).toContain("Give me a question");
  });

  it("loads older saved sessions without revealedIds", () => {
    let state = createInitialSessionState();
    state = executeStructuredAction(state, null, { action: "START_ASSESSMENT" }).nextState;
    const { revealedIds: _drop, ...legacy } = state.assessmentProgress;
    state = { ...state, assessmentProgress: { ...legacy, hintIndex: 2 } };
    const res = executeStructuredAction(state, null, { action: "REVEAL_ANSWER" });
    expect(res.nextState.assessmentProgress.revealedIds).toHaveLength(1);
  });
});
