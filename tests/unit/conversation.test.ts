import { describe, expect, it } from "vitest";
import { parseCommandDeterministically } from "@/lib/conversation/commandParser";
import {
  createInitialSessionState,
  executeStructuredAction,
} from "@/lib/state/sessionReducer";
import { StructuredActionSchema } from "@/lib/validation/actionSchema";

describe("Multilingual Command Parser & Session Reducer", () => {
  it("supports English, Hindi, and Hinglish lesson selection", () => {
    const s = createInitialSessionState();
    const ctx = { lesson: s.lesson, assessmentActive: false, pendingConfirmation: null };

    expect(parseCommandDeterministically("Start triangles", ctx)?.lesson).toBe("geometry");
    expect(parseCommandDeterministically("Mujhe triangles padhna hai", ctx)?.lesson).toBe("geometry");
    expect(parseCommandDeterministically("Graph wala lesson shuru karo", ctx)?.lesson).toBe("graph");
  });

  it("executes the end-to-end geometry spatial cursor, modification, confirm, and undo flow", () => {
    let state = createInitialSessionState();
    let pending = null;

    // Select geometry
    const a1 = parseCommandDeterministically("Mujhe triangles padhna hai", {
      lesson: state.lesson,
      assessmentActive: false,
      pendingConfirmation: pending,
    })!;
    let res = executeStructuredAction(state, pending, a1);
    state = res.nextState;
    pending = res.nextPending;
    expect(state.lesson).toBe("geometry");

    // Move to B
    const a2 = parseCommandDeterministically("Take me to point B", {
      lesson: state.lesson,
      assessmentActive: false,
      pendingConfirmation: pending,
    })!;
    res = executeStructuredAction(state, pending, a2);
    state = res.nextState;
    expect(state.cursor).toBe("VERTEX_B");
    expect(res.spokenResponse).toContain("90 degrees");

    // Relative distance from B to C
    const a3 = parseCommandDeterministically("Point C tak distance kitna hai?", {
      lesson: state.lesson,
      assessmentActive: false,
      pendingConfirmation: pending,
    })!;
    res = executeStructuredAction(state, pending, a3);
    expect(res.spokenResponse).toContain("3 units");

    // Where am I?
    const aWhere = parseCommandDeterministically("Where am I?", {
      lesson: state.lesson,
      assessmentActive: false,
      pendingConfirmation: pending,
    })!;
    res = executeStructuredAction(state, pending, aWhere);
    expect(res.spokenResponse).toContain("point B");

    // Double height (requires confirmation)
    const a4 = parseCommandDeterministically("Triangle ki height double karo", {
      lesson: state.lesson,
      assessmentActive: false,
      pendingConfirmation: pending,
    })!;
    res = executeStructuredAction(state, pending, a4);
    state = res.nextState;
    pending = res.nextPending;
    expect(pending).not.toBeNull();
    expect(state.triangle.height).toBe(3);

    // Confirm
    const a5 = parseCommandDeterministically("Yes", {
      lesson: state.lesson,
      assessmentActive: false,
      pendingConfirmation: pending,
    })!;
    res = executeStructuredAction(state, pending, a5);
    state = res.nextState;
    pending = res.nextPending;
    expect(pending).toBeNull();
    expect(state.triangle.height).toBe(6);
    expect(res.spokenResponse).toContain("12 square units");

    // Undo
    const a6 = parseCommandDeterministically("Undo", {
      lesson: state.lesson,
      assessmentActive: false,
      pendingConfirmation: pending,
    })!;
    res = executeStructuredAction(state, pending, a6);
    state = res.nextState;
    expect(state.triangle.height).toBe(3);
  });

  it("handles cancellation, number correction, ambiguous numbers, and ambiguous points", () => {
    let state = createInitialSessionState();
    state.lesson = "geometry";

    // Request modification then cancel
    const mod = parseCommandDeterministically("Set height to 10", {
      lesson: "geometry",
      assessmentActive: false,
      pendingConfirmation: null,
    })!;
    let res = executeStructuredAction(state, null, mod);
    let pending = res.nextPending;

    // Correction: "No, I meant five"
    const corr = parseCommandDeterministically("No, I meant five", {
      lesson: "geometry",
      assessmentActive: false,
      pendingConfirmation: pending,
    })!;
    expect(corr.action).toBe("MODIFY_PARAMETER");
    expect(corr.value).toBe(5);

    // Cancel
    const cancel = parseCommandDeterministically("Cancel", {
      lesson: "geometry",
      assessmentActive: false,
      pendingConfirmation: pending,
    })!;
    res = executeStructuredAction(state, pending, cancel);
    expect(res.nextPending).toBeNull();
    expect(res.nextState.triangle.height).toBe(3);

    // Ambiguous number (15 vs 50)
    const ambNum = parseCommandDeterministically("Set height to 15", {
      lesson: "geometry",
      assessmentActive: false,
      pendingConfirmation: null,
      alternatives: ["Set height to 15", "Set height to 50"],
    })!;
    expect(ambNum.needsClarification).toBe(true);
    expect(ambNum.ambiguousOptions).toEqual(["15", "50"]);

    // Ambiguous point (B vs C)
    const ambPt = parseCommandDeterministically("Take me to point B", {
      lesson: "geometry",
      assessmentActive: false,
      pendingConfirmation: null,
      alternatives: ["Take me to point B", "Take me to point C"],
    })!;
    expect(ambPt.needsClarification).toBe(true);
    expect(ambPt.ambiguousOptions).toEqual(["B", "C"]);

    // Incomplete command
    const inc = parseCommandDeterministically("Change the height to", {
      lesson: "geometry",
      assessmentActive: false,
      pendingConfirmation: null,
    })!;
    expect(inc.needsClarification).toBe(true);
  });

  it("handles assessment flow with English & Hindi numbers and progressive hints", () => {
    let state = createInitialSessionState();
    state.lesson = "geometry";

    // Start assessment
    let res = executeStructuredAction(state, null, { action: "START_ASSESSMENT" });
    state = res.nextState;
    expect(state.assessmentProgress.active).toBe(true);
    expect(state.assessmentProgress.currentQuestionId).toBe("geo-1");

    // Wrong answer -> progressive hint without revealing 24
    res = executeStructuredAction(state, null, {
      action: "SUBMIT_ANSWER",
      numericAnswer: 10,
    });
    state = res.nextState;
    expect(res.spokenResponse).toContain("hint");
    expect(res.spokenResponse).not.toContain("24");

    // Hindi number answer "Mera answer chaubis hai"
    const ansAction = parseCommandDeterministically("Mera answer chaubis hai", {
      lesson: "geometry",
      assessmentActive: true,
      pendingConfirmation: null,
    })!;
    expect(ansAction.action).toBe("SUBMIT_ANSWER");
    expect(ansAction.numericAnswer).toBe(24);

    res = executeStructuredAction(state, null, ansAction);
    expect(res.spokenResponse).toContain("Correct");
  });

  it("validates actions strictly with Zod schema", () => {
    expect(
      StructuredActionSchema.safeParse({
        action: "MODIFY_PARAMETER",
        parameter: "height",
        operation: "multiply",
        value: 2,
      }).success
    ).toBe(true);
    expect(
      StructuredActionSchema.safeParse({ action: "RUN_ARBITRARY_CODE" }).success
    ).toBe(false);
  });

  it("handles Cycle 1 & 2 regression cases: B-to-C distance, No-don't-apply, increase/decrease, spoken decimals, and reasoning", () => {
    let state = createInitialSessionState();
    state.lesson = "geometry";

    // "Point B se C tak distance kitna hai?" -> side_bc (3 units)
    const bToC = parseCommandDeterministically("Point B se C tak distance kitna hai?", {
      lesson: "geometry",
      assessmentActive: false,
      pendingConfirmation: null,
    })!;
    expect(bToC.target).toBe("side_bc");
    expect(executeStructuredAction(state, null, bToC).spokenResponse).toContain("3 units");

    // "Describe side AB" -> SIDE_AB
    const descSide = parseCommandDeterministically("Describe side AB", {
      lesson: "geometry",
      assessmentActive: false,
      pendingConfirmation: null,
    })!;
    expect(descSide.cursor).toBe("SIDE_AB");

    // "Increase height by three point five" -> add 3.5
    const inc = parseCommandDeterministically("Increase height by three point five", {
      lesson: "geometry",
      assessmentActive: false,
      pendingConfirmation: null,
    })!;
    expect(inc.operation).toBe("add");
    expect(inc.value).toBe(3.5);

    // Pending confirmation: "No, don't apply" must CANCEL, not confirm
    const modRes = executeStructuredAction(state, null, inc);
    const cancel = parseCommandDeterministically("No, don't apply", {
      lesson: "geometry",
      assessmentActive: false,
      pendingConfirmation: modRes.nextPending,
    })!;
    expect(cancel.action).toBe("CANCEL_ACTION");

    // Assessment reasoning after correct answer must not be marked wrong
    let res = executeStructuredAction(state, null, { action: "START_ASSESSMENT" });
    state = res.nextState;
    res = executeStructuredAction(state, null, { action: "SUBMIT_ANSWER", numericAnswer: 24 });
    state = res.nextState;
    expect(state.assessmentProgress.awaitingReasoning).toBe(true);

    const reasoning = parseCommandDeterministically("I multiplied 6 by 8 and divided by 2", {
      lesson: "geometry",
      assessmentActive: true,
      awaitingReasoning: true,
      pendingConfirmation: null,
    })!;
    res = executeStructuredAction(state, null, reasoning);
    expect(res.spokenResponse).toContain("Great explanation");
    expect(res.nextState.assessmentProgress.incorrectAttempts).toBe(0);

    // Property queries: "What is the slope?", "What is the height?", "What is angle ABC?"
    const graphState = { ...state, lesson: "graph" as const };
    const qSlope = parseCommandDeterministically("What is the slope?", {
      lesson: "graph",
      assessmentActive: false,
      pendingConfirmation: null,
    })!;
    expect(executeStructuredAction(graphState, null, qSlope).spokenResponse).toContain("slope is 2");

    const qHeight = parseCommandDeterministically("What is the height?", {
      lesson: "geometry",
      assessmentActive: false,
      pendingConfirmation: null,
    })!;
    expect(executeStructuredAction(state, null, qHeight).spokenResponse).toContain("3 units");

    const qAngleABC = parseCommandDeterministically("What is angle ABC?", {
      lesson: "geometry",
      assessmentActive: false,
      pendingConfirmation: null,
    })!;
    expect(executeStructuredAction(state, null, qAngleABC).spokenResponse).toContain("90 degrees");
    // Asking a graph question while in Geometry Lab gives helpful guidance
    expect(executeStructuredAction(state, null, qSlope).spokenResponse).toContain(
      "Open linear graphs"
    );

    // Multi-word spoken decimal: "Set height to two point twenty five"
    const dec = parseCommandDeterministically("Set height to two point twenty five", {
      lesson: "geometry",
      assessmentActive: false,
      pendingConfirmation: null,
    })!;
    expect(dec.value).toBe(2.25);
  });
});
