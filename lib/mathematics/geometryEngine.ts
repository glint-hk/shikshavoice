import type {
  ResponseLanguage,
  SpatialCursor,
  TriangleParams,
  TriangleProperties,
} from "@/types/shikshavoice";
import { validateTriangleDimension } from "@/lib/validation/actionSchema";

export const DEFAULT_TRIANGLE: TriangleParams = {
  base: 4,
  height: 3,
};

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatNum(n: number): string {
  const rounded = round2(n);
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

export function computeTriangleProperties(
  params: TriangleParams
): TriangleProperties {
  const base = round2(params.base);
  const height = round2(params.height);

  const A: [number, number] = [0, 0];
  const B: [number, number] = [base, 0];
  const C: [number, number] = [base, height];

  const ab = base;
  const bc = height;
  const acSquared = round2(base * base + height * height);
  const acRaw = Math.hypot(base, height);
  const ac = round2(acRaw);
  const acExactRadical = Number.isInteger(ac)
    ? `${ac}`
    : `square root of ${formatNum(acSquared)} (approximately ${formatNum(ac)})`;

  const angleB = 90;
  const angleA = round2((Math.atan2(height, base) * 180) / Math.PI);
  const angleC = round2(90 - angleA);

  const area = round2(0.5 * base * height);
  const perimeter = round2(ab + bc + ac);

  return {
    A,
    B,
    C,
    ab,
    bc,
    ac,
    acExactRadical,
    angleA,
    angleB,
    angleC,
    area,
    perimeter,
    isRightAngleAtB: true,
  };
}

export function applyTriangleModification(
  current: TriangleParams,
  parameter: "base" | "height",
  operation: "set" | "multiply" | "add" | "subtract" | "reset",
  value?: number
):
  | { ok: true; next: TriangleParams }
  | { ok: false; error: string } {
  if (operation === "reset") {
    return { ok: true, next: { ...DEFAULT_TRIANGLE } };
  }
  if (value === undefined || !Number.isFinite(value)) {
    return {
      ok: false,
      error: "Please specify a valid number for the modification.",
    };
  }

  const currentVal = parameter === "base" ? current.base : current.height;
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

  const check = validateTriangleDimension(candidate);
  if (!check.valid) {
    return { ok: false, error: check.reason };
  }

  const next: TriangleParams =
    parameter === "base"
      ? { base: check.value, height: current.height }
      : { base: current.base, height: check.value };

  return { ok: true, next };
}

export function describeTriangleWhole(
  params: TriangleParams,
  lang: ResponseLanguage = "en"
): string {
  const p = computeTriangleProperties(params);
  if (lang === "hi") {
    return (
      `यह एक समकोण त्रिभुज A B C है। ` +
      `बिंदु A (${formatNum(p.A[0])}, ${formatNum(p.A[1])}) पर है। ` +
      `यहाँ से क्षैतिज दिशा में ${formatNum(p.ab)} यूनिट दाईं ओर बिंदु B (${formatNum(p.B[0])}, ${formatNum(p.B[1])}) पर है, जहाँ 90 डिग्री का कोण है। ` +
      `B से लंबवत ऊपर ${formatNum(p.bc)} यूनिट पर बिंदु C (${formatNum(p.C[0])}, ${formatNum(p.C[1])}) है। ` +
      `कर्ण AC की लंबाई ${p.acExactRadical} यूनिट है, क्षेत्रफल ${formatNum(p.area)} वर्ग यूनिट और परिमाप ${formatNum(p.perimeter)} यूनिट है।`
    );
  }
  return (
    `This is a right-angled triangle A B C. ` +
    `Point A is at ${formatNum(p.A[0])} comma ${formatNum(p.A[1])}. ` +
    `Moving ${formatNum(p.ab)} units in the positive horizontal direction reaches point B at ${formatNum(p.B[0])} comma ${formatNum(p.B[1])}, where the angle is 90 degrees. ` +
    `Moving ${formatNum(p.bc)} units in the positive vertical direction from B reaches point C at ${formatNum(p.C[0])} comma ${formatNum(p.C[1])}. ` +
    `The hypotenuse AC is ${p.acExactRadical} units. Area is ${formatNum(p.area)} square units and perimeter is ${formatNum(p.perimeter)} units.`
  );
}

export function describeTriangleCursor(
  cursor: SpatialCursor,
  params: TriangleParams,
  lang: ResponseLanguage = "en"
): string {
  const p = computeTriangleProperties(params);

  switch (cursor) {
    case "VERTEX_A":
      return lang === "hi"
        ? `आप बिंदु A पर हैं, निर्देशांक ${formatNum(p.A[0])} कॉमा ${formatNum(p.A[1])}। बिंदु B क्षैतिज दिशा में ${formatNum(p.ab)} यूनिट दाईं ओर है। बिंदु C तक कर्ण AC की दूरी ${formatNum(p.ac)} यूनिट है। यहाँ कोण लगभग ${formatNum(p.angleA)} डिग्री है।`
        : `You are at point A, coordinates ${formatNum(p.A[0])} comma ${formatNum(p.A[1])}. Point B is ${formatNum(p.ab)} units along the positive horizontal direction. Point C is ${formatNum(p.ac)} units away along the hypotenuse. The angle at A is ${formatNum(p.angleA)} degrees.`;
    case "VERTEX_B":
      return lang === "hi"
        ? `आप बिंदु B पर हैं, निर्देशांक ${formatNum(p.B[0])} कॉमा ${formatNum(p.B[1])}। बिंदु A ${formatNum(p.ab)} यूनिट बाईं ओर है और बिंदु C ${formatNum(p.bc)} यूनिट ऊपर है। बिंदु B पर कोण 90 डिग्री है।`
        : `You are at point B, coordinates ${formatNum(p.B[0])} comma ${formatNum(p.B[1])}. Point A is ${formatNum(p.ab)} units along the negative horizontal direction. Point C is ${formatNum(p.bc)} units along the positive vertical direction. The angle formed at B is 90 degrees.`;
    case "VERTEX_C":
      return lang === "hi"
        ? `आप बिंदु C पर हैं, निर्देशांक ${formatNum(p.C[0])} कॉमा ${formatNum(p.C[1])}। बिंदु B ${formatNum(p.bc)} यूनिट नीचे है। बिंदु A तक की दूरी ${formatNum(p.ac)} यूनिट है। यहाँ कोण लगभग ${formatNum(p.angleC)} डिग्री है।`
        : `You are at point C, coordinates ${formatNum(p.C[0])} comma ${formatNum(p.C[1])}. Point B is ${formatNum(p.bc)} units along the negative vertical direction. Point A is ${formatNum(p.ac)} units away along the hypotenuse. The angle at C is ${formatNum(p.angleC)} degrees.`;
    case "SIDE_AB":
      return `You are on side AB, the horizontal base connecting A(${formatNum(p.A[0])}, ${formatNum(p.A[1])}) and B(${formatNum(p.B[0])}, ${formatNum(p.B[1])}). Its length is ${formatNum(p.ab)} units.`;
    case "SIDE_BC":
      return `You are on side BC, the vertical height connecting B(${formatNum(p.B[0])}, ${formatNum(p.B[1])}) and C(${formatNum(p.C[0])}, ${formatNum(p.C[1])}). Its length is ${formatNum(p.bc)} units.`;
    case "SIDE_AC":
      return `You are on side AC, the hypotenuse connecting A(${formatNum(p.A[0])}, ${formatNum(p.A[1])}) and C(${formatNum(p.C[0])}, ${formatNum(p.C[1])}). Its length is ${p.acExactRadical} units.`;
    case "WHOLE_TRIANGLE":
      return describeTriangleWhole(params, lang);
  }
}

export function getDistanceFromCursorToVertex(
  cursor: SpatialCursor,
  target: "A" | "B" | "C",
  params: TriangleParams
): { ok: true; distance: number; text: string } | { ok: false; text: string } {
  const p = computeTriangleProperties(params);

  const currentVertex =
    cursor === "VERTEX_A"
      ? "A"
      : cursor === "VERTEX_B"
        ? "B"
        : cursor === "VERTEX_C"
          ? "C"
          : null;

  if (!currentVertex) {
    return {
      ok: false,
      text: `You are currently viewing ${cursor.replace("_", " ").toLowerCase()}. Please move to point A, B, or C first, or ask for the length of a specific side like AB, BC, or AC.`,
    };
  }

  if (currentVertex === target) {
    return {
      ok: true,
      distance: 0,
      text: `You are already at point ${target}, so the distance is zero units.`,
    };
  }

  const pair = [currentVertex, target].sort().join("");
  const distance =
    pair === "AB" ? p.ab : pair === "BC" ? p.bc : p.ac;

  return {
    ok: true,
    distance,
    text: `Point ${target} is ${formatNum(distance)} units from your current position at ${currentVertex}.`,
  };
}

export function compareTriangles(
  prev: TriangleParams,
  curr: TriangleParams,
  lang: ResponseLanguage = "en"
): string {
  const p1 = computeTriangleProperties(prev);
  const p2 = computeTriangleProperties(curr);
  if (lang === "hi") {
    return (
      `पहले आधार ${formatNum(p1.ab)} और ऊंचाई ${formatNum(p1.bc)} यूनिट थी, क्षेत्रफल ${formatNum(p1.area)} वर्ग यूनिट था। ` +
      `अब आधार ${formatNum(p2.ab)} और ऊंचाई ${formatNum(p2.bc)} यूनिट है, और क्षेत्रफल ${formatNum(p2.area)} वर्ग यूनिट है।`
    );
  }
  return (
    `Previously, base was ${formatNum(p1.ab)} units, height was ${formatNum(p1.bc)} units, and area was ${formatNum(p1.area)} square units. ` +
    `Now, base is ${formatNum(p2.ab)} units, height is ${formatNum(p2.bc)} units, and area is ${formatNum(p2.area)} square units.`
  );
}
