import { z } from "zod";

export const TRIANGLE_MIN_DIMENSION = 0.1;
export const TRIANGLE_MAX_DIMENSION = 100;
export const GRAPH_MIN_PARAM = -50;
export const GRAPH_MAX_PARAM = 50;

export const ActionTypeSchema = z.enum([
  "SELECT_LESSON",
  "DESCRIBE_OBJECT",
  "MOVE_CURSOR",
  "EXPLORE_PROPERTY",
  "MODIFY_PARAMETER",
  "COMPARE_STATES",
  "START_ASSESSMENT",
  "SUBMIT_ANSWER",
  "REQUEST_HINT",
  "REVEAL_ANSWER",
  "CONFIRM_ACTION",
  "CANCEL_ACTION",
  "UNDO",
  "REPEAT",
  "SONIFY_GRAPH",
  "CHANGE_LANGUAGE",
  "CHANGE_SPEECH_RATE",
  "SESSION_CONTROL",
  "HELP",
]);

export const StructuredActionSchema = z.object({
  commandId: z.string().optional(),
  action: ActionTypeSchema,
  lesson: z.enum(["geometry", "graph"]).optional(),
  target: z
    .enum([
      "triangle",
      "graph",
      "point_a",
      "point_b",
      "point_c",
      "side_ab",
      "side_bc",
      "side_ac",
    ])
    .optional(),
  cursor: z
    .enum([
      "VERTEX_A",
      "VERTEX_B",
      "VERTEX_C",
      "SIDE_AB",
      "SIDE_BC",
      "SIDE_AC",
      "WHOLE_TRIANGLE",
      "OVERVIEW",
      "SLOPE",
      "Y_INTERCEPT",
      "X_INTERCEPT",
    ])
    .optional(),
  property: z
    .enum([
      "angle",
      "distance",
      "area",
      "perimeter",
      "coordinates",
      "slope",
      "y_intercept",
      "x_intercept",
      "connections",
      "eval_y",
      "solve_x",
      "pythagoras",
    ])
    .optional(),
  queryPoint: z.enum(["A", "B", "C"]).optional(),
  queryValue: z.number().finite().optional(),
  parameter: z.enum(["base", "height", "slope", "intercept"]).optional(),
  operation: z.enum(["set", "multiply", "add", "subtract", "reset"]).optional(),
  value: z.number().finite().optional(),
  preserve: z.array(z.string()).optional(),
  answer: z.string().optional(),
  numericAnswer: z.number().finite().optional(),
  language: z.enum(["en", "hi"]).optional(),
  speechRateDelta: z.enum(["slower", "faster", "normal"]).optional(),
  control: z
    .enum([
      "pause",
      "resume",
      "stop",
      "continue",
      "next_question",
      "end_session",
      "explain_differently",
      "where_am_i",
      "what_lesson",
    ])
    .optional(),
  confidence: z.number().min(0).max(1).optional(),
  needsClarification: z.boolean().optional(),
  clarificationPrompt: z.string().optional(),
  ambiguousOptions: z.array(z.string()).optional(),
});

export function validateTriangleDimension(
  value: number
): { valid: true; value: number } | { valid: false; reason: string } {
  if (!Number.isFinite(value) || Number.isNaN(value)) {
    return {
      valid: false,
      reason: "The dimension must be a valid finite number.",
    };
  }
  if (value <= 0) {
    return {
      valid: false,
      reason:
        "A triangle side or height cannot be zero or negative. Please provide a positive value between 0.1 and 100 units.",
    };
  }
  if (value < TRIANGLE_MIN_DIMENSION || value > TRIANGLE_MAX_DIMENSION) {
    return {
      valid: false,
      reason: `For this lesson, triangle dimensions must be between ${TRIANGLE_MIN_DIMENSION} and ${TRIANGLE_MAX_DIMENSION} units.`,
    };
  }
  return { valid: true, value: Math.round(value * 100) / 100 };
}

export function validateGraphParameter(
  value: number
): { valid: true; value: number } | { valid: false; reason: string } {
  if (!Number.isFinite(value) || Number.isNaN(value)) {
    return {
      valid: false,
      reason: "The graph parameter must be a valid finite number.",
    };
  }
  if (value < GRAPH_MIN_PARAM || value > GRAPH_MAX_PARAM) {
    return {
      valid: false,
      reason: `For this lesson, graph slope and intercept must be between ${GRAPH_MIN_PARAM} and ${GRAPH_MAX_PARAM}.`,
    };
  }
  return { valid: true, value: Math.round(value * 100) / 100 };
}
