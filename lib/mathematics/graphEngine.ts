import type {
  GraphParams,
  GraphProperties,
  ResponseLanguage,
} from "@/types/shikshavoice";
import { validateGraphParameter } from "@/lib/validation/actionSchema";
import { formatNum, round2 } from "./geometryEngine";

export const DEFAULT_GRAPH: GraphParams = {
  slope: 2,
  intercept: 1,
};

export interface SonificationSample {
  x: number;
  y: number;
  frequency: number;
  clipped: boolean;
}

export function formatEquation(slope: number, intercept: number): string {
  const m = round2(slope);
  const c = round2(intercept);
  if (m === 0) {
    return `y = ${formatNum(c)}`;
  }
  const mPart = m === 1 ? "x" : m === -1 ? "-x" : `${formatNum(m)}x`;
  if (c === 0) return `y = ${mPart}`;
  if (c > 0) return `y = ${mPart} + ${formatNum(c)}`;
  return `y = ${mPart} - ${formatNum(Math.abs(c))}`;
}

export function computeGraphProperties(params: GraphParams): GraphProperties {
  const slope = round2(params.slope);
  const yIntercept = round2(params.intercept);

  let xIntercept: number | null = null;
  let xInterceptType: "unique" | "none" | "all_x";

  if (slope === 0) {
    if (yIntercept === 0) {
      xInterceptType = "all_x";
    } else {
      xInterceptType = "none";
    }
  } else {
    xInterceptType = "unique";
    const raw = -yIntercept / slope;
    xIntercept = Object.is(raw, -0) ? 0 : round2(raw);
  }

  const direction =
    slope > 0 ? "increasing" : slope < 0 ? "decreasing" : "horizontal";

  return {
    slope,
    yIntercept,
    xIntercept,
    xInterceptType,
    direction,
    equationText: formatEquation(slope, yIntercept),
  };
}

export function applyGraphModification(
  current: GraphParams,
  parameter: "slope" | "intercept",
  operation: "set" | "multiply" | "add" | "subtract" | "reset",
  value?: number
):
  | { ok: true; next: GraphParams }
  | { ok: false; error: string } {
  if (operation === "reset") {
    return { ok: true, next: { ...DEFAULT_GRAPH } };
  }
  if (value === undefined || !Number.isFinite(value)) {
    return {
      ok: false,
      error: "Please provide a valid number for the graph parameter.",
    };
  }

  const currentVal = parameter === "slope" ? current.slope : current.intercept;
  let candidate: number;

  switch (operation) {
    case "set":
      candidate = value;
      break;
    case "multiply":
      candidate = currentVal * value;
      break;
    case "add":
      candidate = currentVal + value;
      break;
    case "subtract":
      candidate = currentVal - value;
      break;
  }

  const check = validateGraphParameter(candidate);
  if (!check.valid) {
    return { ok: false, error: check.reason };
  }

  const next: GraphParams =
    parameter === "slope"
      ? { slope: check.value, intercept: current.intercept }
      : { slope: current.slope, intercept: check.value };

  return { ok: true, next };
}

export function evaluateYForX(params: GraphParams, x: number): number {
  return round2(params.slope * x + params.intercept);
}

export function solveXForY(
  params: GraphParams,
  y: number
): {
  status: "unique" | "none" | "infinite";
  x: number | null;
  explanation: string;
} {
  const m = round2(params.slope);
  const c = round2(params.intercept);

  if (m === 0) {
    if (round2(y) === c) {
      return {
        status: "infinite",
        x: null,
        explanation: `Because the slope is zero, y is always ${formatNum(c)} for every value of x.`,
      };
    }
    return {
      status: "none",
      x: null,
      explanation: `Because the slope is zero, y is always ${formatNum(c)} and never equals ${formatNum(y)}. There is no solution.`,
    };
  }

  const x = round2((y - c) / m);
  const cleanX = Object.is(x, -0) ? 0 : x;
  return {
    status: "unique",
    x: cleanX,
    explanation: `When y equals ${formatNum(y)}, x equals ${formatNum(cleanX)}.`,
  };
}

export function describeGraph(
  params: GraphParams,
  lang: ResponseLanguage = "en"
): string {
  const p = computeGraphProperties(params);

  const xIntDescEn =
    p.xInterceptType === "unique" && p.xIntercept !== null
      ? `The x-intercept is at ${formatNum(p.xIntercept)} comma 0.`
      : p.xInterceptType === "all_x"
        ? `Every point on this line lies on the x-axis.`
        : `Because the line is horizontal and parallel to the x-axis, it has no x-intercept.`;

  if (lang === "hi") {
    const dirHi =
      p.direction === "increasing"
        ? `x में हर 1 यूनिट की बढ़ोतरी पर y ${formatNum(p.slope)} यूनिट बढ़ता है।`
        : p.direction === "decreasing"
          ? `x में हर 1 यूनिट की बढ़ोतरी पर y ${formatNum(Math.abs(p.slope))} यूनिट घटता है।`
          : `ढलान शून्य है, इसलिए यह रेखा क्षैतिज है और y हमेशा ${formatNum(p.yIntercept)} रहता है।`;
    return `यह रैखिक समीकरण ${p.equationText} है। ${dirHi} जब x शून्य है, तो y-अंतःखंड ${formatNum(p.yIntercept)} है।`;
  }

  const dirEn =
    p.direction === "increasing"
      ? `For every one-unit increase in x, y increases by ${formatNum(p.slope)} units.`
      : p.direction === "decreasing"
        ? `For every one-unit increase in x, y decreases by ${formatNum(Math.abs(p.slope))} units.`
        : `The slope is zero, so the line is horizontal and y stays constant at ${formatNum(p.yIntercept)}.`;

  return `The equation is ${p.equationText}. ${dirEn} When x equals 0, the y-intercept is ${formatNum(p.yIntercept)}. ${xIntDescEn}`;
}

export function sampleGraphForSonification(
  params: GraphParams,
  minX = -5,
  maxX = 5,
  step = 1
): {
  samples: SonificationSample[];
  clippedCount: number;
  minFreq: number;
  maxFreq: number;
} {
  // Common fixed frequency mapping for fair comparison across graphs:
  // y in [-15, 15] maps linearly to [220 Hz, 880 Hz]
  const MIN_Y = -15;
  const MAX_Y = 15;
  const MIN_FREQ = 220;
  const MAX_FREQ = 880;

  const samples: SonificationSample[] = [];
  let clippedCount = 0;

  for (let x = minX; x <= maxX; x += step) {
    const y = evaluateYForX(params, x);
    let clipped = false;
    let clampedY = y;
    if (y < MIN_Y) {
      clampedY = MIN_Y;
      clipped = true;
      clippedCount++;
    } else if (y > MAX_Y) {
      clampedY = MAX_Y;
      clipped = true;
      clippedCount++;
    }
    const ratio = (clampedY - MIN_Y) / (MAX_Y - MIN_Y);
    const frequency = round2(MIN_FREQ + ratio * (MAX_FREQ - MIN_FREQ));
    samples.push({ x, y, frequency, clipped });
  }

  return { samples, clippedCount, minFreq: MIN_FREQ, maxFreq: MAX_FREQ };
}

export function compareGraphs(
  prev: GraphParams,
  curr: GraphParams,
  lang: ResponseLanguage = "en"
): string {
  const g1 = computeGraphProperties(prev);
  const g2 = computeGraphProperties(curr);
  if (lang === "hi") {
    return `पहले समीकरण ${g1.equationText} था। अब नया समीकरण ${g2.equationText} है।`;
  }
  return `Previously the line was ${g1.equationText} with slope ${formatNum(g1.slope)} and y-intercept ${formatNum(g1.yIntercept)}. Now it is ${g2.equationText} with slope ${formatNum(g2.slope)} and y-intercept ${formatNum(g2.yIntercept)}.`;
}
