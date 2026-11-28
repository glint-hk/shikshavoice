import { describe, expect, it } from "vitest";
import {
  applyTriangleModification,
  compareTriangles,
  computeTriangleProperties,
  DEFAULT_TRIANGLE,
  getDistanceFromCursorToVertex,
} from "@/lib/mathematics/geometryEngine";
import {
  applyGraphModification,
  compareGraphs,
  computeGraphProperties,
  DEFAULT_GRAPH,
  evaluateYForX,
  sampleGraphForSonification,
  solveXForY,
} from "@/lib/mathematics/graphEngine";

describe("Geometry Engine", () => {
  it("computes initial triangle coordinates, sides, right angle, area, and perimeter", () => {
    const p = computeTriangleProperties(DEFAULT_TRIANGLE);
    expect(p.A).toEqual([0, 0]);
    expect(p.B).toEqual([4, 0]);
    expect(p.C).toEqual([4, 3]);
    expect(p.ab).toBe(4);
    expect(p.bc).toBe(3);
    expect(p.ac).toBe(5);
    expect(p.angleB).toBe(90);
    expect(p.isRightAngleAtB).toBe(true);
    expect(p.area).toBe(6);
    expect(p.perimeter).toBe(12);
  });

  it("doubles and halves height while preserving base", () => {
    const doubled = applyTriangleModification(DEFAULT_TRIANGLE, "height", "multiply", 2);
    expect(doubled.ok).toBe(true);
    if (doubled.ok) {
      expect(doubled.next).toEqual({ base: 4, height: 6 });
      expect(computeTriangleProperties(doubled.next).area).toBe(12);
    }
    const halved = applyTriangleModification(DEFAULT_TRIANGLE, "height", "multiply", 0.5);
    expect(halved.ok).toBe(true);
    if (halved.ok) {
      expect(halved.next).toEqual({ base: 4, height: 1.5 });
    }
  });

  it("changes base while preserving height", () => {
    const res = applyTriangleModification(DEFAULT_TRIANGLE, "base", "set", 8);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.next).toEqual({ base: 8, height: 3 });
    }
  });

  it("rejects zero, negative, NaN, Infinity, and out-of-range dimensions", () => {
    expect(applyTriangleModification(DEFAULT_TRIANGLE, "height", "set", 0).ok).toBe(false);
    expect(applyTriangleModification(DEFAULT_TRIANGLE, "height", "set", -5).ok).toBe(false);
    expect(applyTriangleModification(DEFAULT_TRIANGLE, "base", "set", Number.NaN).ok).toBe(false);
    expect(applyTriangleModification(DEFAULT_TRIANGLE, "base", "set", Number.POSITIVE_INFINITY).ok).toBe(false);
    expect(applyTriangleModification(DEFAULT_TRIANGLE, "base", "set", 500).ok).toBe(false);
  });

  it("resets triangle to default and compares states", () => {
    const reset = applyTriangleModification({ base: 8, height: 6 }, "height", "reset");
    expect(reset.ok).toBe(true);
    if (reset.ok) expect(reset.next).toEqual(DEFAULT_TRIANGLE);
    const cmp = compareTriangles(DEFAULT_TRIANGLE, { base: 4, height: 6 }, "en");
    expect(cmp).toContain("6");
    expect(cmp).toContain("12");
  });

  it("computes relative distance from spatial cursor", () => {
    const res = getDistanceFromCursorToVertex("VERTEX_B", "C", DEFAULT_TRIANGLE);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.distance).toBe(3);
  });
});

describe("Graph Engine", () => {
  it("computes positive, negative, and zero slope properties safely", () => {
    const pos = computeGraphProperties(DEFAULT_GRAPH);
    expect(pos.slope).toBe(2);
    expect(pos.yIntercept).toBe(1);
    expect(pos.xIntercept).toBe(-0.5);
    expect(pos.direction).toBe("increasing");

    const neg = computeGraphProperties({ slope: -3, intercept: 6 });
    expect(neg.direction).toBe("decreasing");
    expect(neg.xIntercept).toBe(2);

    const zero = computeGraphProperties({ slope: 0, intercept: 5 });
    expect(zero.direction).toBe("horizontal");
    expect(zero.xIntercept).toBeNull();
    expect(zero.xInterceptType).toBe("none");

    const zeroOrigin = computeGraphProperties({ slope: 0, intercept: 0 });
    expect(zeroOrigin.xInterceptType).toBe("all_x");
  });

  it("evaluates y for x and solves x for y including horizontal special cases", () => {
    expect(evaluateYForX(DEFAULT_GRAPH, 3)).toBe(7);
    expect(solveXForY(DEFAULT_GRAPH, 5).x).toBe(2);
    expect(solveXForY({ slope: 0, intercept: 4 }, 4).status).toBe("infinite");
    expect(solveXForY({ slope: 0, intercept: 4 }, 2).status).toBe("none");
  });

  it("modifies and compares graph states", () => {
    const mod = applyGraphModification(DEFAULT_GRAPH, "slope", "set", -3);
    expect(mod.ok).toBe(true);
    if (mod.ok) {
      expect(mod.next).toEqual({ slope: -3, intercept: 1 });
      const cmp = compareGraphs(DEFAULT_GRAPH, mod.next, "en");
      expect(cmp).toContain("2x + 1");
      expect(cmp).toContain("-3x + 1");
    }
  });

  it("samples graph for sonification with bounded clamping", () => {
    const { samples, clippedCount } = sampleGraphForSonification({ slope: 2, intercept: 1 });
    expect(samples.length).toBe(11);
    expect(samples[samples.length - 1].frequency).toBeGreaterThan(samples[0].frequency);
    expect(clippedCount).toBe(0);

    const steep = sampleGraphForSonification({ slope: 10, intercept: 0 });
    expect(steep.clippedCount).toBeGreaterThan(0);
  });
});
