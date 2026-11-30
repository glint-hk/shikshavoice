export type LessonType = "geometry" | "graph" | null;

export type ResponseLanguage = "en" | "hi";

export type VoiceState =
  | "READY"
  | "LISTENING"
  | "PROCESSING"
  | "SPEAKING"
  | "CLARIFYING"
  | "CONFIRMING"
  | "PAUSED"
  | "ERROR"
  | "ENDED";

export type SpatialCursor =
  | "VERTEX_A"
  | "VERTEX_B"
  | "VERTEX_C"
  | "SIDE_AB"
  | "SIDE_BC"
  | "SIDE_AC"
  | "WHOLE_TRIANGLE";

export type GraphCursor =
  | "OVERVIEW"
  | "SLOPE"
  | "Y_INTERCEPT"
  | "X_INTERCEPT";

export type ActionType =
  | "SELECT_LESSON"
  | "DESCRIBE_OBJECT"
  | "MOVE_CURSOR"
  | "EXPLORE_PROPERTY"
  | "MODIFY_PARAMETER"
  | "COMPARE_STATES"
  | "START_ASSESSMENT"
  | "SUBMIT_ANSWER"
  | "REQUEST_HINT"
  | "REVEAL_ANSWER"
  | "CONFIRM_ACTION"
  | "CANCEL_ACTION"
  | "UNDO"
  | "REPEAT"
  | "SONIFY_GRAPH"
  | "CHANGE_LANGUAGE"
  | "CHANGE_SPEECH_RATE"
  | "SESSION_CONTROL"
  | "HELP";

export interface TriangleParams {
  base: number;
  height: number;
}

export interface TriangleProperties {
  A: [number, number];
  B: [number, number];
  C: [number, number];
  ab: number;
  bc: number;
  ac: number;
  acExactRadical: string;
  angleA: number;
  angleB: number;
  angleC: number;
  area: number;
  perimeter: number;
  isRightAngleAtB: boolean;
}

export interface GraphParams {
  slope: number;
  intercept: number;
}

export interface GraphProperties {
  slope: number;
  yIntercept: number;
  xIntercept: number | null;
  xInterceptType: "unique" | "none" | "all_x";
  direction: "increasing" | "decreasing" | "horizontal";
  equationText: string;
}

export interface StructuredAction {
  commandId?: string;
  action: ActionType;
  lesson?: "geometry" | "graph";
  target?: "triangle" | "graph" | "point_a" | "point_b" | "point_c" | "side_ab" | "side_bc" | "side_ac";
  cursor?: SpatialCursor | GraphCursor;
  property?: "angle" | "distance" | "area" | "perimeter" | "coordinates" | "slope" | "y_intercept" | "x_intercept" | "connections" | "eval_y" | "solve_x" | "pythagoras";
  queryPoint?: "A" | "B" | "C";
  queryValue?: number;
  parameter?: "base" | "height" | "slope" | "intercept";
  operation?: "set" | "multiply" | "add" | "subtract" | "reset";
  value?: number;
  preserve?: string[];
  answer?: string;
  numericAnswer?: number;
  language?: ResponseLanguage;
  speechRateDelta?: "slower" | "faster" | "normal";
  control?: "pause" | "resume" | "stop" | "continue" | "next_question" | "end_session" | "explain_differently" | "where_am_i" | "what_lesson";
  confidence?: number;
  needsClarification?: boolean;
  clarificationPrompt?: string;
  ambiguousOptions?: string[];
}

export interface StateSnapshot {
  lesson: LessonType;
  triangle: TriangleParams;
  graph: GraphParams;
  cursor: SpatialCursor;
  graphCursor: GraphCursor;
  timestamp: number;
  description: string;
}

export interface PendingConfirmation {
  id: string;
  action: StructuredAction;
  prompt: string;
  createdAt: number;
  kind: "confirm_modification" | "clarify_ambiguity" | "complete_parameter";
  ambiguousCandidates?: string[];
}

export interface AssessmentQuestion {
  id: string;
  lesson: "geometry" | "graph";
  difficulty: "beginner" | "intermediate";
  promptEn: string;
  promptHi: string;
  expectedAnswer: number;
  unit: string;
  tolerance: number;
  hintsEn: [string, string, string];
  hintsHi: [string, string, string];
  explanationEn: string;
  explanationHi: string;
}

export interface AssessmentProgress {
  active: boolean;
  currentQuestionId: string | null;
  hintIndex: number;
  awaitingReasoning: boolean;
  attemptedIds: string[];
  correctFirstAttemptIds: string[];
  correctAfterHintIds: string[];
  incorrectAttempts: number;
  conceptsToReview: string[];
  /** Questions whose answer was revealed; optional so older saved sessions still load. */
  revealedIds?: string[];
}

export interface TranscriptEntry {
  id: string;
  speaker: "student" | "system";
  text: string;
  timestamp: number;
  state?: VoiceState;
}

export interface AccessibilitySettings {
  speechRate: number;
  audioCuesEnabled: boolean;
  appSpeechEnabled: boolean;
  highContrast: boolean;
  largeText: boolean;
  showTranscript: boolean;
  /** After each spoken answer, start listening again automatically. */
  handsFree: boolean;
}

export interface SessionState {
  schemaVersion: number;
  lesson: LessonType;
  responseLanguage: ResponseLanguage;
  triangle: TriangleParams;
  graph: GraphParams;
  cursor: SpatialCursor;
  graphCursor: GraphCursor;
  previousStates: StateSnapshot[];
  assessmentProgress: AssessmentProgress;
  accessibility: AccessibilitySettings;
  lastResponse: string | null;
}
