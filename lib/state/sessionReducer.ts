import type {
  AssessmentProgress,
  GraphParams,
  PendingConfirmation,
  SessionState,
  StateSnapshot,
  StructuredAction,
  TriangleParams,
} from "@/types/shikshavoice";
import {
  applyTriangleModification,
  compareTriangles,
  computeTriangleProperties,
  DEFAULT_TRIANGLE,
  describeTriangleCursor,
  describeTriangleWhole,
  formatNum,
  getDistanceFromCursorToVertex,
} from "@/lib/mathematics/geometryEngine";
import {
  applyGraphModification,
  compareGraphs,
  computeGraphProperties,
  DEFAULT_GRAPH,
  describeGraph,
  evaluateYForX,
  solveXForY,
} from "@/lib/mathematics/graphEngine";
import {
  getQuestionPrompt,
  getQuestionsForLesson,
  ASSESSMENT_QUESTIONS,
} from "@/lessons/assessments";
import { parseSpokenNumber } from "@/lib/i18n/numberNormalizer";

export const INITIAL_ASSESSMENT_PROGRESS: AssessmentProgress = {
  active: false,
  currentQuestionId: null,
  hintIndex: 0,
  awaitingReasoning: false,
  attemptedIds: [],
  correctFirstAttemptIds: [],
  correctAfterHintIds: [],
  incorrectAttempts: 0,
  conceptsToReview: [],
  revealedIds: [],
};

export function createInitialSessionState(): SessionState {
  return {
    schemaVersion: 1,
    lesson: null,
    responseLanguage: "en",
    triangle: { ...DEFAULT_TRIANGLE },
    graph: { ...DEFAULT_GRAPH },
    cursor: "WHOLE_TRIANGLE",
    graphCursor: "OVERVIEW",
    previousStates: [],
    assessmentProgress: { ...INITIAL_ASSESSMENT_PROGRESS },
    accessibility: {
      speechRate: 1.0,
      audioCuesEnabled: true,
      appSpeechEnabled: true,
      highContrast: false,
      largeText: false,
      showTranscript: true,
      handsFree: true,
    },
    lastResponse: null,
  };
}

export interface ExecutionResult {
  nextState: SessionState;
  nextPending: PendingConfirmation | null;
  spokenResponse: string;
  triggerSonification?: boolean;
  sessionControlEffect?: "pause" | "resume" | "stop" | "end_session";
}

function pushSnapshot(
  state: SessionState,
  description: string
): StateSnapshot[] {
  const snap: StateSnapshot = {
    lesson: state.lesson,
    triangle: { ...state.triangle },
    graph: { ...state.graph },
    cursor: state.cursor,
    graphCursor: state.graphCursor,
    timestamp: Date.now(),
    description,
  };
  return [...state.previousStates.slice(-19), snap];
}

export function executeStructuredAction(
  state: SessionState,
  pending: PendingConfirmation | null,
  action: StructuredAction
): ExecutionResult {
  const lang = state.responseLanguage;

  // Handle clarification request from parser / AI
  if (action.needsClarification) {
    const prompt =
      action.clarificationPrompt ?? "Could you please clarify that request?";
    return {
      nextState: { ...state, lastResponse: prompt },
      nextPending: {
        id: `pending-${Date.now()}`,
        action,
        prompt,
        createdAt: Date.now(),
        kind: action.ambiguousOptions
          ? "clarify_ambiguity"
          : "complete_parameter",
        ambiguousCandidates: action.ambiguousOptions,
      },
      spokenResponse: prompt,
    };
  }

  switch (action.action) {
    case "HELP": {
      const msg =
        lang === "hi"
          ? "आप कह सकते हैं: त्रिभुज शुरू करें, बिंदु B पर जाएं, दूरी बताएं, ऊंचाई दोगुनी करें, सवाल पूछें, दोहराएं, या वापस जाएं।"
          : "You can say: Start triangles, Start linear graphs, Take me to point B, How far is point C, Double the height, Change slope to minus three, Give me a question, Undo, Repeat, or Pause.";
      return {
        nextState: { ...state, lastResponse: msg },
        nextPending: pending,
        spokenResponse: msg,
      };
    }

    case "REPEAT": {
      const msg =
        state.lastResponse ??
        "Welcome to ShikshaVoice. You can explore triangles or linear graphs.";
      return {
        nextState: state,
        nextPending: pending,
        spokenResponse: msg,
      };
    }

    case "CHANGE_LANGUAGE": {
      const newLang = action.language ?? (lang === "en" ? "hi" : "en");
      const msg =
        newLang === "hi"
          ? "भाषा हिंदी में बदल दी गई है। आपका पाठ जारी है।"
          : "Response language set to English. Your lesson continues.";
      return {
        nextState: { ...state, responseLanguage: newLang, lastResponse: msg },
        nextPending: pending,
        spokenResponse: msg,
      };
    }

    case "CHANGE_SPEECH_RATE": {
      let rate = state.accessibility.speechRate;
      if (action.speechRateDelta === "slower") rate = Math.max(0.65, rate - 0.15);
      else if (action.speechRateDelta === "faster")
        rate = Math.min(1.5, rate + 0.15);
      else rate = 1.0;
      const msg = `Speech rate set to ${Math.round(rate * 100)} percent.`;
      return {
        nextState: {
          ...state,
          accessibility: { ...state.accessibility, speechRate: rate },
          lastResponse: msg,
        },
        nextPending: pending,
        spokenResponse: msg,
      };
    }

    case "SELECT_LESSON": {
      const lesson = action.lesson ?? "geometry";
      if (lesson === "geometry") {
        const intro =
          lang === "hi"
            ? "ज्यामिति प्रयोगशाला में आपका स्वागत है। आइए एक समकोण त्रिभुज A B C देखें। बिंदु A (0,0) पर है, B (4,0) पर है और C (4,3) पर है। आप किसी बिंदु पर जा सकते हैं, भुजाओं की लंबाई पूछ सकते हैं या ऊंचाई बदल सकते हैं।"
            : "Welcome to the Geometry Lab. Let's explore a right-angled triangle with three points: A, B and C. Imagine a horizontal axis and a perpendicular vertical axis. From point A at 0 comma 0, move 4 units along the positive horizontal direction to point B. From B, move 3 units along the positive vertical direction to point C. Would you like to explore a point or hear the full properties?";
        return {
          nextState: {
            ...state,
            lesson: "geometry",
            cursor: "WHOLE_TRIANGLE",
            assessmentProgress: {
              ...state.assessmentProgress,
              active: false,
              currentQuestionId: null,
            },
            lastResponse: intro,
          },
          nextPending: null,
          spokenResponse: intro,
        };
      } else {
        const intro =
          lang === "hi"
            ? "रैखिक ग्राफ प्रयोगशाला में आपका स्वागत है। समीकरण y = 2x + 1 है। आप ढलान या अंतःखंड बदल सकते हैं, या ग्राफ की ध्वनि सुन सकते हैं।"
            : "Welcome to the Graph Lab. This graph represents a linear relationship: y equals 2x plus 1. For every one-unit increase in x, y increases by 2 units. When x equals 0, y equals 1. You can explore intercepts, change the slope, or say Play the graph to listen to it.";
        return {
          nextState: {
            ...state,
            lesson: "graph",
            graphCursor: "OVERVIEW",
            assessmentProgress: {
              ...state.assessmentProgress,
              active: false,
              currentQuestionId: null,
            },
            lastResponse: intro,
          },
          nextPending: null,
          spokenResponse: intro,
        };
      }
    }

    case "DESCRIBE_OBJECT": {
      const activeLesson = state.lesson ?? "geometry";
      const msg =
        activeLesson === "graph"
          ? describeGraph(state.graph, lang)
          : describeTriangleWhole(state.triangle, lang);
      return {
        nextState: { ...state, lastResponse: msg },
        nextPending: null,
        spokenResponse: msg,
      };
    }

    case "MOVE_CURSOR": {
      const cursor = action.cursor ?? "WHOLE_TRIANGLE";
      if (
        cursor === "VERTEX_A" ||
        cursor === "VERTEX_B" ||
        cursor === "VERTEX_C" ||
        cursor === "SIDE_AB" ||
        cursor === "SIDE_BC" ||
        cursor === "SIDE_AC" ||
        cursor === "WHOLE_TRIANGLE"
      ) {
        const msg = describeTriangleCursor(cursor, state.triangle, lang);
        return {
          nextState: {
            ...state,
            lesson: "geometry",
            cursor,
            lastResponse: msg,
          },
          nextPending: null,
          spokenResponse: msg,
        };
      }
      const msg = describeGraph(state.graph, lang);
      return {
        nextState: { ...state, lastResponse: msg },
        nextPending: null,
        spokenResponse: msg,
      };
    }

    case "EXPLORE_PROPERTY": {
      const isGraphProperty =
        action.property === "slope" ||
        action.property === "y_intercept" ||
        action.property === "x_intercept" ||
        action.property === "eval_y" ||
        action.property === "solve_x";
      const activeLesson = state.lesson ?? "geometry";
      if (activeLesson === "geometry" && isGraphProperty) {
        const msg =
          "You are currently in the Geometry Lab. Say Open linear graphs to explore slopes, intercepts, and equations.";
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: null,
          spokenResponse: msg,
        };
      }
      if (activeLesson === "graph") {
        const gp = computeGraphProperties(state.graph);
        let msg = describeGraph(state.graph, lang);
        if (action.property === "slope") {
          msg = `The slope is ${formatNum(gp.slope)}.`;
        } else if (action.property === "y_intercept") {
          msg = `The y-intercept is ${formatNum(gp.yIntercept)}, at coordinates 0 comma ${formatNum(gp.yIntercept)}.`;
        } else if (action.property === "x_intercept") {
          msg =
            gp.xInterceptType === "unique" && gp.xIntercept !== null
              ? `The x-intercept is ${formatNum(gp.xIntercept)}, at coordinates ${formatNum(gp.xIntercept)} comma 0.`
              : gp.xInterceptType === "all_x"
                ? "Every point on this line lies on the x-axis."
                : "This horizontal line has no x-intercept.";
        } else if (
          action.property === "eval_y" &&
          action.queryValue !== undefined
        ) {
          const yVal = evaluateYForX(state.graph, action.queryValue);
          msg = `When x equals ${formatNum(action.queryValue)}, y equals ${formatNum(yVal)}.`;
        } else if (
          action.property === "solve_x" &&
          action.queryValue !== undefined
        ) {
          msg = solveXForY(state.graph, action.queryValue).explanation;
        }
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: null,
          spokenResponse: msg,
        };
      }

      const tp = computeTriangleProperties(state.triangle);
      let msg = "";

      if (action.property === "distance") {
        if (action.target === "side_ab") {
          msg = `Side AB is ${formatNum(tp.ab)} units.`;
        } else if (action.target === "side_bc") {
          msg = `Side BC is ${formatNum(tp.bc)} units.`;
        } else if (action.target === "side_ac") {
          msg = `Hypotenuse AC is ${tp.acExactRadical} units.`;
        } else if (action.queryPoint) {
          msg = getDistanceFromCursorToVertex(
            state.cursor,
            action.queryPoint,
            state.triangle
          ).text;
        } else {
          msg = `AB is ${formatNum(tp.ab)} units, BC is ${formatNum(tp.bc)} units, and AC is ${tp.acExactRadical} units.`;
        }
      } else if (action.property === "angle") {
        const pt =
          action.queryPoint ??
          (state.cursor === "VERTEX_A"
            ? "A"
            : state.cursor === "VERTEX_B"
              ? "B"
              : state.cursor === "VERTEX_C"
                ? "C"
                : null);
        if (pt === "A") msg = `The angle at point A is ${formatNum(tp.angleA)} degrees.`;
        else if (pt === "B") msg = `The angle at point B is 90 degrees.`;
        else if (pt === "C") msg = `The angle at point C is ${formatNum(tp.angleC)} degrees.`;
        else
          msg = `Please move to point A, B, or C first, or ask for a specific vertex angle. Currently angle B is 90 degrees, angle A is ${formatNum(tp.angleA)} degrees, and angle C is ${formatNum(tp.angleC)} degrees.`;
      } else if (action.property === "area") {
        msg = `The area of the triangle is ${formatNum(tp.area)} square units.`;
      } else if (action.property === "perimeter") {
        msg = `The perimeter of the triangle is ${formatNum(tp.perimeter)} units.`;
      } else if (action.property === "pythagoras") {
        msg = `By Pythagoras theorem, AB squared (${formatNum(tp.ab * tp.ab)}) plus BC squared (${formatNum(tp.bc * tp.bc)}) equals AC squared (${formatNum(tp.ab * tp.ab + tp.bc * tp.bc)}), so hypotenuse AC is ${tp.acExactRadical} units.`;
      } else if (action.property === "connections") {
        msg = describeTriangleCursor(state.cursor, state.triangle, lang);
      } else {
        msg = describeTriangleWhole(state.triangle, lang);
      }

      return {
        nextState: { ...state, lastResponse: msg },
        nextPending: null,
        spokenResponse: msg,
      };
    }

    case "MODIFY_PARAMETER": {
      if (action.operation === "reset") {
        const resetGraph = action.target === "graph" || (!action.target && state.lesson === "graph");
        if (resetGraph) {
          const prevSnaps = pushSnapshot(state, "Before graph reset");
          const msg = `Graph reset to y = 2x + 1.`;
          return {
            nextState: {
              ...state,
              graph: { ...DEFAULT_GRAPH },
              previousStates: prevSnaps,
              lastResponse: msg,
            },
            nextPending: null,
            spokenResponse: msg,
          };
        }
        const prevSnaps = pushSnapshot(state, "Before triangle reset");
        const msg = `Triangle reset to base 4 units and height 3 units. Area is 6 square units.`;
        return {
          nextState: {
            ...state,
            triangle: { ...DEFAULT_TRIANGLE },
            cursor: "WHOLE_TRIANGLE",
            previousStates: prevSnaps,
            lastResponse: msg,
          },
          nextPending: null,
          spokenResponse: msg,
        };
      }

      const param = action.parameter;
      if (!param) {
        const msg = "Which parameter would you like to change?";
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: null,
          spokenResponse: msg,
        };
      }

      if (param === "base" || param === "height") {
        const preview = applyTriangleModification(
          state.triangle,
          param,
          action.operation ?? "set",
          action.value
        );
        if (!preview.ok) {
          return {
            nextState: { ...state, lastResponse: preview.error },
            nextPending: null,
            spokenResponse: preview.error,
          };
        }
        const currVal =
          param === "base" ? state.triangle.base : state.triangle.height;
        const nextVal = param === "base" ? preview.next.base : preview.next.height;
        const otherParam = param === "base" ? "height" : "base";
        const otherVal =
          param === "base" ? state.triangle.height : state.triangle.base;

        const prompt =
          lang === "hi"
            ? `क्या मैं ${otherParam === "base" ? "आधार" : "ऊंचाई"} को ${formatNum(otherVal)} रखते हुए ${param === "height" ? "ऊंचाई" : "आधार"} को ${formatNum(currVal)} से ${formatNum(nextVal)} यूनिट कर दूँ?`
            : `Change the ${param} from ${formatNum(currVal)} to ${formatNum(nextVal)} units while keeping the ${otherParam} at ${formatNum(otherVal)}? Shall I apply this?`;

        return {
          nextState: { ...state, lastResponse: prompt },
          nextPending: {
            id: `confirm-${Date.now()}`,
            action,
            prompt,
            createdAt: Date.now(),
            kind: "confirm_modification",
          },
          spokenResponse: prompt,
        };
      } else {
        const preview = applyGraphModification(
          state.graph,
          param,
          action.operation ?? "set",
          action.value
        );
        if (!preview.ok) {
          return {
            nextState: { ...state, lastResponse: preview.error },
            nextPending: null,
            spokenResponse: preview.error,
          };
        }
        const currVal = param === "slope" ? state.graph.slope : state.graph.intercept;
        const nextVal = param === "slope" ? preview.next.slope : preview.next.intercept;
        const otherParam = param === "slope" ? "intercept" : "slope";
        const otherVal =
          param === "slope" ? state.graph.intercept : state.graph.slope;

        const prompt = `Change the ${param} from ${formatNum(currVal)} to ${formatNum(nextVal)} while keeping the ${otherParam} at ${formatNum(otherVal)}?`;
        return {
          nextState: { ...state, lastResponse: prompt },
          nextPending: {
            id: `confirm-${Date.now()}`,
            action,
            prompt,
            createdAt: Date.now(),
            kind: "confirm_modification",
          },
          spokenResponse: prompt,
        };
      }
    }

    case "CONFIRM_ACTION": {
      if (!pending || pending.kind !== "confirm_modification") {
        const msg = "There is no pending change to confirm.";
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: null,
          spokenResponse: msg,
        };
      }
      const mod = pending.action;
      if (mod.parameter === "base" || mod.parameter === "height") {
        const res = applyTriangleModification(
          state.triangle,
          mod.parameter,
          mod.operation ?? "set",
          mod.value
        );
        if (!res.ok) {
          return {
            nextState: { ...state, lastResponse: res.error },
            nextPending: null,
            spokenResponse: res.error,
          };
        }
        const oldProps = computeTriangleProperties(state.triangle);
        const newProps = computeTriangleProperties(res.next);
        const prevSnaps = pushSnapshot(
          state,
          `Before changing ${mod.parameter} to ${mod.parameter === "base" ? res.next.base : res.next.height}`
        );
        const msg =
          lang === "hi"
            ? `हो गया। अब क्षेत्रफल ${formatNum(oldProps.area)} से बदलकर ${formatNum(newProps.area)} वर्ग यूनिट हो गया है।`
            : `Done. The ${mod.parameter} is now ${formatNum(mod.parameter === "base" ? res.next.base : res.next.height)} units. The area changed from ${formatNum(oldProps.area)} to ${formatNum(newProps.area)} square units.`;
        return {
          nextState: {
            ...state,
            lesson: state.lesson ?? "geometry",
            triangle: res.next,
            previousStates: prevSnaps,
            lastResponse: msg,
          },
          nextPending: null,
          spokenResponse: msg,
        };
      } else if (mod.parameter === "slope" || mod.parameter === "intercept") {
        const res = applyGraphModification(
          state.graph,
          mod.parameter,
          mod.operation ?? "set",
          mod.value
        );
        if (!res.ok) {
          return {
            nextState: { ...state, lastResponse: res.error },
            nextPending: null,
            spokenResponse: res.error,
          };
        }
        const newProps = computeGraphProperties(res.next);
        const prevSnaps = pushSnapshot(
          state,
          `Before changing ${mod.parameter}`
        );
        const dirDesc =
          newProps.direction === "increasing"
            ? `For every one-unit increase in x, y increases by ${formatNum(newProps.slope)} units.`
            : newProps.direction === "decreasing"
              ? `For every one-unit increase in x, y decreases by ${formatNum(Math.abs(newProps.slope))} units.`
              : `The line is horizontal at y equals ${formatNum(newProps.yIntercept)}.`;
        const msg = `Done. The new equation is ${newProps.equationText}. ${dirDesc}`;
        return {
          nextState: {
            ...state,
            lesson: "graph",
            graph: res.next,
            previousStates: prevSnaps,
            lastResponse: msg,
          },
          nextPending: null,
          spokenResponse: msg,
        };
      }
      return {
        nextState: state,
        nextPending: null,
        spokenResponse: "No change applied.",
      };
    }

    case "CANCEL_ACTION": {
      const msg = "Cancelled. No changes were made to the diagram.";
      return {
        nextState: { ...state, lastResponse: msg },
        nextPending: null,
        spokenResponse: msg,
      };
    }

    case "UNDO": {
      if (state.previousStates.length === 0) {
        const msg = "There is no previous state to undo.";
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: null,
          spokenResponse: msg,
        };
      }
      const last = state.previousStates[state.previousStates.length - 1];
      const remaining = state.previousStates.slice(0, -1);
      const restoredState: SessionState = {
        ...state,
        lesson: last.lesson ?? state.lesson,
        triangle: { ...last.triangle },
        graph: { ...last.graph },
        cursor: last.cursor,
        graphCursor: last.graphCursor,
        previousStates: remaining,
      };
      const props = computeTriangleProperties(restoredState.triangle);
      const gProps = computeGraphProperties(restoredState.graph);
      const msg =
        restoredState.lesson === "graph"
          ? `Undone. Restored graph to ${gProps.equationText}.`
          : `Undone. Restored triangle to base ${formatNum(props.ab)} units, height ${formatNum(props.bc)} units, and area ${formatNum(props.area)} square units.`;
      return {
        nextState: { ...restoredState, lastResponse: msg },
        nextPending: null,
        spokenResponse: msg,
      };
    }

    case "COMPARE_STATES": {
      if (state.previousStates.length === 0) {
        const msg = "There is no previous state to compare with yet. Try modifying a dimension first.";
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: null,
          spokenResponse: msg,
        };
      }
      const prev = state.previousStates[state.previousStates.length - 1];
      const msg =
        state.lesson === "graph"
          ? compareGraphs(prev.graph, state.graph, lang)
          : compareTriangles(prev.triangle, state.triangle, lang);
      return {
        nextState: { ...state, lastResponse: msg },
        nextPending: null,
        spokenResponse: msg,
      };
    }

    case "SONIFY_GRAPH": {
      const gp = computeGraphProperties(state.graph);
      const msg =
        gp.direction === "increasing"
          ? `Playing ${gp.equationText}. You will hear tones as x increases from negative 5 to positive 5. Rising pitch indicates increasing y values.`
          : gp.direction === "decreasing"
            ? `Playing ${gp.equationText}. You will hear tones as x increases from negative 5 to positive 5. Falling pitch indicates decreasing y values.`
            : `Playing ${gp.equationText}. You will hear a steady pitch because the slope is zero.`;
      return {
        nextState: { ...state, lesson: "graph", lastResponse: msg },
        nextPending: null,
        spokenResponse: msg,
        triggerSonification: true,
      };
    }

    case "START_ASSESSMENT": {
      const targetLesson = state.lesson === "graph" ? "graph" : "geometry";
      const pool = getQuestionsForLesson(targetLesson);
      const nextQ =
        pool.find(
          (q) => !state.assessmentProgress.attemptedIds.includes(q.id)
        ) ?? pool[0];
      const prompt = getQuestionPrompt(nextQ, lang);
      return {
        nextState: {
          ...state,
          lesson: targetLesson,
          assessmentProgress: {
            ...state.assessmentProgress,
            active: true,
            currentQuestionId: nextQ.id,
            hintIndex: 0,
            awaitingReasoning: false,
          },
          lastResponse: prompt,
        },
        nextPending: null,
        spokenResponse: prompt,
      };
    }

    case "REQUEST_HINT": {
      const q = ASSESSMENT_QUESTIONS.find(
        (item) => item.id === state.assessmentProgress.currentQuestionId
      );
      if (!q) {
        const msg = "Say Give me a question to start an assessment first.";
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: null,
          spokenResponse: msg,
        };
      }
      const idx = Math.min(state.assessmentProgress.hintIndex, 2);
      const hint = lang === "hi" ? q.hintsHi[idx] : q.hintsEn[idx];
      return {
        nextState: {
          ...state,
          assessmentProgress: {
            ...state.assessmentProgress,
            hintIndex: Math.min(idx + 1, 3),
          },
          lastResponse: hint,
        },
        nextPending: null,
        spokenResponse: hint,
      };
    }

    case "REVEAL_ANSWER": {
      const q = ASSESSMENT_QUESTIONS.find(
        (item) => item.id === state.assessmentProgress.currentQuestionId
      );
      if (!q) {
        const msg =
          lang === "hi"
            ? "अभी कोई सवाल नहीं चल रहा है। शुरू करने के लिए Give me a question कहें।"
            : "There is no active question. Say Give me a question to start.";
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: null,
          spokenResponse: msg,
        };
      }
      const progress = state.assessmentProgress;

      // Learning first: if the student hasn't tried yet, offer a hint before the answer
      const untried =
        progress.hintIndex === 0 &&
        !progress.attemptedIds.includes(q.id) &&
        !progress.awaitingReasoning;
      if (untried) {
        const hint = lang === "hi" ? q.hintsHi[0] : q.hintsEn[0];
        const msg =
          lang === "hi"
            ? `उत्तर बताने से पहले एक संकेत: ${hint} एक बार कोशिश करें, या उत्तर सुनने के लिए फिर से Give me the answer कहें।`
            : `Before I tell you, here is a hint: ${hint} Give it one try, or say Give me the answer again to hear it.`;
        return {
          nextState: {
            ...state,
            assessmentProgress: { ...progress, hintIndex: 1 },
            lastResponse: msg,
          },
          nextPending: null,
          spokenResponse: msg,
        };
      }

      const explanation = lang === "hi" ? q.explanationHi : q.explanationEn;
      const n = formatNum(q.expectedAnswer);
      const alreadySolved = progress.awaitingReasoning;
      const msg = alreadySolved
        ? lang === "hi"
          ? `आपका उत्तर सही था: ${n}। ${explanation} अगला सवाल सुनने के लिए Next question कहें।`
          : `You already got it right: ${n} ${q.unit}. ${explanation} Say Next question for another problem.`
        : lang === "hi"
          ? `उत्तर ${n} है। ${explanation} इस सवाल को दोहराने के लिए चिह्नित किया गया है। अगला सवाल सुनने के लिए Next question कहें।`
          : `The answer is ${n} ${q.unit}. ${explanation} I have marked this one for review. Say Next question to try another.`;

      const add = (list: string[] | undefined) =>
        list?.includes(q.id) ? list : [...(list ?? []), q.id];
      return {
        nextState: {
          ...state,
          assessmentProgress: {
            ...progress,
            hintIndex: 3,
            awaitingReasoning: false,
            attemptedIds: add(progress.attemptedIds),
            revealedIds: alreadySolved ? progress.revealedIds ?? [] : add(progress.revealedIds),
            conceptsToReview: alreadySolved
              ? progress.conceptsToReview
              : add(progress.conceptsToReview),
          },
          lastResponse: msg,
        },
        nextPending: null,
        spokenResponse: msg,
      };
    }

    case "SUBMIT_ANSWER": {
      const q = ASSESSMENT_QUESTIONS.find(
        (item) => item.id === state.assessmentProgress.currentQuestionId
      );
      if (!q) {
        const msg = "There is no active question. Say Give me a question to start.";
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: null,
          spokenResponse: msg,
        };
      }

      if (state.assessmentProgress.revealedIds?.includes(q.id)) {
        const n = formatNum(q.expectedAnswer);
        const msg =
          lang === "hi"
            ? `इस सवाल का उत्तर ${n} पहले ही बताया जा चुका है, इसलिए यह गिना नहीं जाएगा। नया सवाल सुनने के लिए Next question कहें।`
            : `The answer to this one, ${n}, was already revealed, so it won't be scored. Say Next question to try a new one.`;
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: null,
          spokenResponse: msg,
        };
      }

      if (state.assessmentProgress.awaitingReasoning && action.numericAnswer === undefined) {
        const explanation = lang === "hi" ? q.explanationHi : q.explanationEn;
        const msg =
          lang === "hi"
            ? `बहुत बढ़िया! ${explanation} अगला सवाल सुनने के लिए Next question कहें।`
            : `Great explanation! ${explanation} Say Next question for another problem, or continue exploring.`;
        return {
          nextState: {
            ...state,
            assessmentProgress: {
              ...state.assessmentProgress,
              awaitingReasoning: false,
            },
            lastResponse: msg,
          },
          nextPending: null,
          spokenResponse: msg,
        };
      }

      const num =
        action.numericAnswer ??
        (action.answer ? parseSpokenNumber(action.answer) : null);

      if (num === null) {
        const msg =
          "I didn't catch a number in your answer. Please state your numeric answer, or say Give me a hint.";
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: null,
          spokenResponse: msg,
        };
      }

      const isCorrect = Math.abs(num - q.expectedAnswer) <= q.tolerance;
      const alreadyAttempted = state.assessmentProgress.attemptedIds.includes(q.id);
      const attemptedIds = alreadyAttempted
        ? state.assessmentProgress.attemptedIds
        : [...state.assessmentProgress.attemptedIds, q.id];

      if (isCorrect) {
        const usedHint = state.assessmentProgress.hintIndex > 0;
        const msg =
          lang === "hi"
            ? `सही उत्तर! आपने इसकी गणना कैसे की?`
            : `Correct. How did you calculate it?`;
        return {
          nextState: {
            ...state,
            assessmentProgress: {
              ...state.assessmentProgress,
              attemptedIds,
              awaitingReasoning: true,
              correctFirstAttemptIds:
                !usedHint &&
                  !state.assessmentProgress.correctFirstAttemptIds.includes(q.id)
                  ? [...state.assessmentProgress.correctFirstAttemptIds, q.id]
                  : state.assessmentProgress.correctFirstAttemptIds,
              correctAfterHintIds:
                usedHint &&
                  !state.assessmentProgress.correctAfterHintIds.includes(q.id)
                  ? [...state.assessmentProgress.correctAfterHintIds, q.id]
                  : state.assessmentProgress.correctAfterHintIds,
            },
            lastResponse: msg,
          },
          nextPending: null,
          spokenResponse: msg,
        };
      }

      // Incorrect: provide progressive hint without revealing the answer
      const hintIdx = Math.min(state.assessmentProgress.hintIndex, 2);
      const hint = lang === "hi" ? q.hintsHi[hintIdx] : q.hintsEn[hintIdx];
      const msg =
        lang === "hi"
          ? `यह सही नहीं है। यहाँ एक संकेत है: ${hint}`
          : `Not quite. Here is a hint: ${hint}`;
      return {
        nextState: {
          ...state,
          assessmentProgress: {
            ...state.assessmentProgress,
            attemptedIds,
            incorrectAttempts: state.assessmentProgress.incorrectAttempts + 1,
            hintIndex: Math.min(hintIdx + 1, 3),
          },
          lastResponse: msg,
        },
        nextPending: null,
        spokenResponse: msg,
      };
    }

    case "SESSION_CONTROL": {
      const ctrl = action.control;
      if (ctrl === "where_am_i") {
        const msg =
          state.lesson === "graph"
            ? describeGraph(state.graph, lang)
            : describeTriangleCursor(state.cursor, state.triangle, lang);
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: pending,
          spokenResponse: msg,
        };
      }
      if (ctrl === "what_lesson") {
        const msg =
          state.lesson === "geometry"
            ? "You are currently studying the Geometry Lab: Right-Angled Triangles."
            : state.lesson === "graph"
              ? "You are currently studying the Graph Lab: Linear Equations."
              : "You are on the home screen. Say Start triangles or Start linear graphs.";
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: pending,
          spokenResponse: msg,
        };
      }
      if (ctrl === "next_question") {
        const targetLesson = state.lesson === "graph" ? "graph" : "geometry";
        const pool = getQuestionsForLesson(targetLesson);
        const currIdx = pool.findIndex(
          (q) => q.id === state.assessmentProgress.currentQuestionId
        );
        const nextQ = pool[(currIdx + 1) % pool.length];
        const prompt = getQuestionPrompt(nextQ, lang);
        return {
          nextState: {
            ...state,
            assessmentProgress: {
              ...state.assessmentProgress,
              active: true,
              currentQuestionId: nextQ.id,
              hintIndex: 0,
              awaitingReasoning: false,
            },
            lastResponse: prompt,
          },
          nextPending: null,
          spokenResponse: prompt,
        };
      }
      if (ctrl === "explain_differently") {
        const p = computeTriangleProperties(state.triangle);
        const msg =
          state.lesson === "graph"
            ? lang === "hi"
              ? `${computeGraphProperties(state.graph).equationText} को एक सीढ़ी की तरह समझें: ऊर्ध्वाधर रेखा पर ${formatNum(state.graph.intercept)} से शुरू करके, दाईं ओर हर एक कदम पर ऊंचाई ${formatNum(state.graph.slope)} बदलती है।`
              : `Think of ${computeGraphProperties(state.graph).equationText} as a staircase: starting at ${formatNum(state.graph.intercept)} on the vertical line, each step right changes your height by ${formatNum(state.graph.slope)}.`
            : lang === "hi"
              ? `कल्पना करें कि आप समतल फर्श पर A से B तक ${formatNum(p.ab)} कदम दाईं ओर चलते हैं, फिर 90 डिग्री बाईं ओर मुड़कर सीधे ऊपर C तक ${formatNum(p.bc)} कदम चढ़ते हैं।`
              : `Imagine walking on a flat floor ${formatNum(p.ab)} steps right from A to B, turning 90 degrees left, and climbing ${formatNum(p.bc)} steps straight up to C.`;
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: pending,
          spokenResponse: msg,
        };
      }
      if (ctrl === "pause") {
        const msg = "Session paused. Your progress is saved. Say Resume or press Resume to continue.";
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: pending,
          spokenResponse: msg,
          sessionControlEffect: "pause",
        };
      }
      if (ctrl === "resume" || ctrl === "continue") {
        const msg = "Session resumed. What would you like to explore?";
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: pending,
          spokenResponse: msg,
          sessionControlEffect: "resume",
        };
      }
      if (ctrl === "stop") {
        return {
          nextState: state,
          nextPending: pending,
          spokenResponse: "",
          sessionControlEffect: "stop",
        };
      }
      if (ctrl === "end_session") {
        const msg = "Session ended. Your progress has been saved locally.";
        return {
          nextState: { ...state, lastResponse: msg },
          nextPending: null,
          spokenResponse: msg,
          sessionControlEffect: "end_session",
        };
      }
    }
  }

  const fallbackMsg = "Command not recognized. Say Help for available commands.";
  return {
    nextState: { ...state, lastResponse: fallbackMsg },
    nextPending: pending,
    spokenResponse: fallbackMsg,
  };
}
