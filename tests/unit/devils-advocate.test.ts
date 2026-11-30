import { describe, expect, it } from "vitest";
import { parseCommandDeterministically } from "@/lib/conversation/commandParser";
import {
  createInitialSessionState,
  executeStructuredAction,
} from "@/lib/state/sessionReducer";
import type {
  PendingConfirmation,
  SessionState,
  StructuredAction,
} from "@/types/shikshavoice";
import { splitForSpeech, toSpeakable } from "@/hooks/useSpeechSynthesis";
import { hydrateSession, isValidSessionState } from "@/hooks/useSessionPersistence";
import { validateModelAction } from "@/lib/ai/geminiClient";

const UTTERANCES = [
  "Start triangles", "Mujhe triangles padhna hai", "Open linear graphs", "help", "repeat", "undo",
  "Take me to point B", "Point C par le chalo", "where am i", "what am i studying",
  "Point C tak distance kitna hai?", "What is the angle here?", "angle at A", "describe the triangle",
  "describe side ac", "what is the area", "perimeter", "pythagoras", "what is connected here",
  "Double the height", "halve the base", "Set base to 8", "set base to 0", "set height to -3",
  "set height to five hundred", "set base to 0.05", "set base to 2.5", "increase height by two",
  "decrease base by 10", "reset", "compare", "yes", "no", "no, I meant five", "cancel",
  "Change slope to minus three", "intercept ko two kar do", "set slope to 0", "set slope to 60",
  "set intercept to -50", "what is the slope", "y intercept", "x intercept", "what is y when x is 3",
  "solve for x when y is 7", "play the graph", "describe the graph", "explain differently",
  "Give me a question", "My answer is 24", "Mera answer chaubis hai", "give me a hint", "hint",
  "Give me the answer", "Give me the answer", "next question", "the answer is 5", "pachpan",
  "I multiplied base and height and halved it", "speak slowly", "speak faster", "normal speed",
  "hindi", "english", "pause", "double the height", "resume", "stop",
  "हाइट डबल करो", "पॉइंट बी पर ले चलो", "स्लोप माइनस तीन कर दो", "मेरा आंसर चौबीस है",
  "उत्तर बताओ", "अगला सवाल", "हेल्प", "हाँ", "नहीं", "", "   ", "asdfgh", "!!!",
  "set base to " + "9".repeat(400), "point", "angle", "set", "change the base", "end session",
];

function checkState(s: SessionState) {
  expect(Number.isFinite(s.triangle.base) && s.triangle.base > 0).toBe(true);
  expect(Number.isFinite(s.triangle.height) && s.triangle.height > 0).toBe(true);
  expect(Number.isFinite(s.graph.slope)).toBe(true);
  expect(Number.isFinite(s.graph.intercept)).toBe(true);
}

function runScript(start: SessionState, utterances: string[]) {
  let state = start;
  let pending: PendingConfirmation | null = null;
  for (const u of utterances) {
    const action = parseCommandDeterministically(u, {
      lesson: state.lesson,
      assessmentActive: state.assessmentProgress.active,
      awaitingReasoning: state.assessmentProgress.awaitingReasoning,
      pendingConfirmation: pending,
      alternatives: [u],
    });
    if (!action) continue;
    const res = executeStructuredAction(state, pending, action);
    // "stop" is intentionally silent; everything else must say something
    if (res.sessionControlEffect !== "stop") {
      expect(res.spokenResponse.trim().length, `empty response for "${u}"`).toBeGreaterThan(0);
    }
    expect(res.spokenResponse, `bad text for "${u}"`).not.toMatch(/NaN|undefined|Infinity|\[object/);
    checkState(res.nextState);
    state = res.nextState;
    pending = res.nextPending;
  }
  return state;
}

describe("Devil's advocate: no utterance sequence can break the session", () => {
  it("runs every utterance in order from a fresh session", () => {
    runScript(createInitialSessionState(), UTTERANCES);
  });

  it("runs every utterance from each lesson / language / quiz state", () => {
    const base = createInitialSessionState();
    const starts: SessionState[] = [
      { ...base, lesson: "geometry" },
      { ...base, lesson: "graph" },
      { ...base, lesson: "graph", responseLanguage: "hi" },
      { ...base, lesson: "geometry", graph: { slope: 0, intercept: 0 } },
      { ...base, lesson: "graph", graph: { slope: 0, intercept: 4 } },
      { ...base, triangle: { base: 0.1, height: 100 } },
    ];
    for (const start of starts) {
      // Forwards, backwards, and every single utterance in isolation
      runScript(start, UTTERANCES);
      runScript(start, [...UTTERANCES].reverse());
      for (const u of UTTERANCES) runScript(start, [u]);
    }
  });

  it("survives every action type with empty or extreme fields (e.g. from AI mode)", () => {
    const actions: StructuredAction["action"][] = [
      "SELECT_LESSON", "DESCRIBE_OBJECT", "MOVE_CURSOR", "EXPLORE_PROPERTY", "MODIFY_PARAMETER",
      "COMPARE_STATES", "START_ASSESSMENT", "SUBMIT_ANSWER", "REQUEST_HINT", "REVEAL_ANSWER",
      "CONFIRM_ACTION", "CANCEL_ACTION", "UNDO", "REPEAT", "SONIFY_GRAPH", "CHANGE_LANGUAGE",
      "CHANGE_SPEECH_RATE", "SESSION_CONTROL", "HELP",
    ];
    for (const lesson of [null, "geometry", "graph"] as const) {
      const state = { ...createInitialSessionState(), lesson };
      for (const a of actions) {
        for (const extra of [{}, { value: 1e9 }, { value: -1e9 }, { queryValue: 0 }, { value: 0 }]) {
          const res = executeStructuredAction(state, null, { action: a, ...extra } as StructuredAction);
          expect(res.spokenResponse).not.toMatch(/NaN|undefined|Infinity/);
          checkState(res.nextState);
        }
      }
    }
  });
});

describe("Hindi-mode speech recognition (Devanagari loanwords)", () => {
  const geo = { lesson: "geometry" as const, assessmentActive: false, pendingConfirmation: null };
  it.each([
    ["हाइट डबल करो", { action: "MODIFY_PARAMETER", parameter: "height", operation: "multiply", value: 2 }],
    ["पॉइंट बी पर ले चलो", { action: "MOVE_CURSOR", cursor: "VERTEX_B" }],
    ["बेस आठ कर दो", { action: "MODIFY_PARAMETER", parameter: "base", value: 8 }],
    ["ट्रायंगल शुरू करो", { action: "SELECT_LESSON", lesson: "geometry" }],
    ["एरिया कितना है", { action: "EXPLORE_PROPERTY", property: "area" }],
    ["उत्तर बताओ", { action: "REVEAL_ANSWER" }],
    ["हेल्प", { action: "HELP" }],
    ["अनडू", { action: "UNDO" }],
  ])("%s", (text, expected) => {
    expect(parseCommandDeterministically(text, geo)).toMatchObject(expected);
  });

  it("graph and quiz phrases", () => {
    const graph = { lesson: "graph" as const, assessmentActive: false, pendingConfirmation: null };
    expect(parseCommandDeterministically("स्लोप माइनस तीन कर दो", graph)).toMatchObject({
      parameter: "slope", value: -3,
    });
    const quiz = { lesson: "geometry" as const, assessmentActive: true, pendingConfirmation: null };
    expect(parseCommandDeterministically("मेरा आंसर चौबीस है", quiz)).toMatchObject({
      action: "SUBMIT_ANSWER", numericAnswer: 24,
    });
    expect(parseCommandDeterministically("अगला सवाल", quiz)).toMatchObject({
      action: "SESSION_CONTROL", control: "next_question",
    });
  });
});

describe("splitForSpeech", () => {
  it("keeps short text whole and splits long text at sentence boundaries", () => {
    expect(splitForSpeech("Hello there.")).toEqual(["Hello there."]);
    const long = Array.from({ length: 12 }, (_, i) => `This is sentence number ${i + 1}.`).join(" ");
    const chunks = splitForSpeech(long);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.length <= 270)).toBe(true);
    expect(chunks.join(" ")).toBe(long);
  });

  it("splits Hindi sentences on the danda and very long sentences on commas/spaces", () => {
    expect(splitForSpeech("पहला वाक्य। दूसरा वाक्य।").join(" ")).toBe("पहला वाक्य। दूसरा वाक्य।");
    const runOn = Array.from({ length: 80 }, (_, i) => `word${i}`).join(" ");
    const chunks = splitForSpeech(runOn);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.join(" ")).toBe(runOn);
  });
});

describe("Saved-session hydration", () => {
  const valid = () => JSON.parse(JSON.stringify(createInitialSessionState()));

  it("repairs missing / malformed quiz progress, history, cursors and settings", () => {
    const saved = valid();
    delete saved.assessmentProgress;
    saved.previousStates = [null, { triangle: {} }, { triangle: { base: 2, height: 2 }, graph: { slope: 1, intercept: 0 } }];
    saved.cursor = "SOMEWHERE";
    saved.accessibility.speechRate = 50;
    expect(isValidSessionState(saved)).toBe(true);

    const s = hydrateSession(saved);
    expect(s.assessmentProgress.active).toBe(false);
    expect(s.assessmentProgress.attemptedIds).toEqual([]);
    expect(s.previousStates).toHaveLength(1);
    expect(s.cursor).toBe("WHOLE_TRIANGLE");
    expect(s.accessibility.speechRate).toBe(1.5);

    // And the repaired session is fully usable
    const undo = executeStructuredAction(s, null, { action: "UNDO" });
    expect(undo.spokenResponse).not.toMatch(/NaN/);
    expect(executeStructuredAction(s, null, { action: "START_ASSESSMENT" }).spokenResponse).toBeTruthy();
  });

  it("keeps a healthy saved session unchanged", () => {
    const saved = valid();
    saved.triangle = { base: 6, height: 8 };
    saved.assessmentProgress.attemptedIds = ["geo-1"];
    const s = hydrateSession(saved);
    expect(s.triangle).toEqual({ base: 6, height: 8 });
    expect(s.assessmentProgress.attemptedIds).toEqual(["geo-1"]);
  });
});

describe("Gemini required-nullable output", () => {
  it("drops nulls and converts numeric strings", () => {
    const r = validateModelAction({
      action: "MODIFY_PARAMETER", lesson: null, target: null, cursor: null, property: null,
      queryPoint: null, queryValue: null, parameter: "height", operation: "multiply", value: "2",
      answer: null, numericAnswer: null, language: null, speechRateDelta: null, control: null,
    });
    expect(r).toEqual({
      ok: true,
      action: { action: "MODIFY_PARAMETER", parameter: "height", operation: "multiply", value: 2, target: "triangle" },
    });
  });

  it("rejects runaway or non-numeric number strings", () => {
    expect(validateModelAction({ action: "MODIFY_PARAMETER", parameter: "base", operation: "set", value: "3.0.0" }).ok).toBe(false);
    expect(validateModelAction({ action: "MODIFY_PARAMETER", parameter: "base", operation: "set", value: "lots" }).ok).toBe(false);
  });
});

describe("toSpeakable (maths symbols read aloud)", () => {
  it.each([
    ["y = -3x + 1", "y equals minus 3x plus 1"],
    ["The x-intercept is at -0.5 comma 0.", "The x-intercept is at minus 0.5 comma 0."],
    ["y = 2x - 3", "y equals 2x minus 3"],
    ["Hypotenuse AC is √34 units.", "Hypotenuse AC is square root of 34 units."],
    ["0.5 × 6 × 8 = 24 वर्ग यूनिट", "0.5 गुणा 6 गुणा 8 बराबर 24 वर्ग यूनिट"],
    ["3² + 4² = 25 का", "3 का वर्ग जमा 4 का वर्ग बराबर 25 का"],
    ["one-half of the x-intercept, Classes 9-10", "one-half of the x-intercept, Classes 9-10"],
  ])("%s", (input, spoken) => {
    expect(toSpeakable(input)).toBe(spoken);
  });
});
