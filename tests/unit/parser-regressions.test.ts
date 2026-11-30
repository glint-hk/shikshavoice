import { describe, expect, it } from "vitest";
import {
  normalizeTranscript,
  parseCommandDeterministically,
  type ParseContext,
} from "@/lib/conversation/commandParser";
import { parseSpokenNumber } from "@/lib/i18n/numberNormalizer";

const geo: ParseContext = {
  lesson: "geometry",
  assessmentActive: false,
  pendingConfirmation: null,
};
const graph: ParseContext = { ...geo, lesson: "graph" };

describe("parseSpokenNumber regressions", () => {
  it("keeps typed decimals intact", () => {
    expect(parseSpokenNumber("set height to 2.5")).toBe(2.5);
    expect(parseSpokenNumber("4.75.")).toBe(4.75);
    expect(parseSpokenNumber("base 3, please.")).toBe(3);
  });

  it("applies minus to typed digits", () => {
    expect(parseSpokenNumber("change slope to minus 3")).toBe(-3);
    expect(parseSpokenNumber("-3")).toBe(-3);
  });

  it("handles hundred / thousand multipliers", () => {
    expect(parseSpokenNumber("five hundred")).toBe(500);
    expect(parseSpokenNumber("one hundred twenty")).toBe(120);
    expect(parseSpokenNumber("one hundred and five")).toBe(105);
    expect(parseSpokenNumber("two thousand")).toBe(2000);
    expect(parseSpokenNumber("ek sau bees")).toBe(120);
    expect(parseSpokenNumber("twenty four")).toBe(24);
  });

  it("parses spoken decimals with leading zeros and compound wholes", () => {
    expect(parseSpokenNumber("three point zero five")).toBe(3.05);
    expect(parseSpokenNumber("two point twenty five")).toBe(2.25);
    expect(parseSpokenNumber("twenty two point five")).toBe(22.5);
    expect(parseSpokenNumber("point five")).toBe(0.5);
    expect(parseSpokenNumber("minus zero point five")).toBe(-0.5);
  });

  it("does not read Hinglish 'saath' (with) as 60, but knows pachpan", () => {
    expect(parseSpokenNumber("base ke saath")).toBeNull();
    expect(parseSpokenNumber("mera answer pachpan hai")).toBe(55);
    expect(parseSpokenNumber("साठ")).toBe(60);
  });
});

describe("Hinglish term replacement uses whole words", () => {
  it("does not corrupt English words containing Hindi fragments", () => {
    expect(normalizeTranscript("change the base")).toBe("change the base");
    expect(normalizeTranscript("longer than")).toBe("longer than");
    expect(normalizeTranscript("during")).toBe("during");
    expect(normalizeTranscript("height badhao")).toBe("height badhao");
  });

  it("still maps standalone Hindi / Hinglish terms", () => {
    expect(normalizeTranscript("haan")).toBe("yes");
    expect(normalizeTranscript("han ji")).toBe("yes yes");
    expect(normalizeTranscript("ऊंचाई दोगुना करो")).toContain("height double");
    expect(normalizeTranscript("kon kitna hai")).toBe("angle kitna hai");
  });

  it("'change the base' asks for a value instead of failing", () => {
    const a = parseCommandDeterministically("change the base", geo)!;
    expect(a.action).toBe("MODIFY_PARAMETER");
    expect(a.parameter).toBe("base");
    expect(a.needsClarification).toBe(true);
  });

  it("'height do badhao' increases rather than sets", () => {
    const a = parseCommandDeterministically("height teen badhao", geo)!;
    expect(a.operation).toBe("add");
    expect(a.value).toBe(3);
  });

  it("still handles the demo-script Hinglish commands", () => {
    const dbl = parseCommandDeterministically("Triangle ki height double karo", geo)!;
    expect(dbl.operation).toBe("multiply");
    expect(dbl.value).toBe(2);
    const ic = parseCommandDeterministically("Intercept ko two kar do", graph)!;
    expect(ic.parameter).toBe("intercept");
    expect(ic.value).toBe(2);
    const sl = parseCommandDeterministically("Change slope to minus three", graph)!;
    expect(sl.value).toBe(-3);
  });

  it("typed decimal reaches the parameter unchanged", () => {
    const a = parseCommandDeterministically("set height to 2.5", geo)!;
    expect(a.value).toBe(2.5);
  });
});

describe("angle point detection", () => {
  it("does not treat the article 'a' as point A", () => {
    const a = parseCommandDeterministically("what is a right angle", geo)!;
    expect(a.property).toBe("angle");
    expect(a.queryPoint).toBeUndefined();
  });

  it("still finds explicit points", () => {
    expect(parseCommandDeterministically("angle at point C", geo)!.queryPoint).toBe("C");
    expect(parseCommandDeterministically("what is the angle at b", geo)!.queryPoint).toBe("B");
    expect(parseCommandDeterministically("angle abc", geo)!.queryPoint).toBe("B");
    expect(parseCommandDeterministically("c par angle kitna hai", geo)!.queryPoint).toBe("C");
  });
});
