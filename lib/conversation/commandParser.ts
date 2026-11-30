import type {
  LessonType,
  PendingConfirmation,
  StructuredAction,
} from "@/types/shikshavoice";
import {
  detectAmbiguousNumbers,
  parseSpokenNumber,
  replaceDevanagariDigits,
} from "@/lib/i18n/numberNormalizer";

export interface ParseContext {
  lesson: LessonType;
  assessmentActive: boolean;
  awaitingReasoning?: boolean;
  pendingConfirmation: PendingConfirmation | null;
  alternatives?: string[];
}

/**
 * Matches whole words only. `\b` does not work for Devanagari in JS regex, so
 * we use Unicode letter/mark lookarounds; this stops "han" (yes) from matching
 * inside "change", or "adha" (half) inside "badhao".
 */
function wholeWord(alternation: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${alternation})(?![\\p{L}\\p{M}\\p{N}])`, "giu");
}

const TERM_REPLACEMENTS: Array<[RegExp, string]> = [
  // Hindi-mode (hi-IN) speech recognition writes English loanwords in
  // Devanagari ("हाइट डबल करो", "पॉइंट बी"). Map them to the English
  // keywords the parser understands. Multi-word phrases come first.
  [wholeWord("कर दो|कर दीजिए|करो|करें|कीजिए"), "change"],
  [wholeWord("ले चलो|ले जाओ"), "le chalo"],
  [wholeWord("ट्रायंगल्स|ट्रायंगल|ट्राएंगल|ट्राइएंगल"), "triangle"],
  [wholeWord("ग्राफ़्स|ग्राफ्स|ग्राफ़|ग्राफ"), "graph"],
  [wholeWord("हाइट|हाईट"), "height"],
  [wholeWord("बेस"), "base"],
  [wholeWord("स्लोप"), "slope"],
  [wholeWord("इंटरसेप्ट"), "intercept"],
  [wholeWord("पॉइंट|पॉईंट|प्वाइंट|पोइंट"), "point"],
  [wholeWord("एरिया"), "area"],
  [wholeWord("पेरीमीटर|परिमीटर|पेरिमीटर"), "perimeter"],
  [wholeWord("एंगल|ऐंगल"), "angle"],
  [wholeWord("डिस्टेंस|डिस्टेन्स"), "distance"],
  [wholeWord("डबल"), "double"],
  [wholeWord("हाफ़|हाफ"), "half"],
  [wholeWord("माइनस|माईनस"), "minus"],
  [wholeWord("हेल्प"), "help"],
  [wholeWord("रिपीट"), "repeat"],
  [wholeWord("अनडू|अंडू"), "undo"],
  [wholeWord("स्टॉप|स्टोप"), "stop"],
  [wholeWord("पॉज़|पॉज"), "pause"],
  [wholeWord("रिज़्यूम|रिज्यूम"), "resume"],
  [wholeWord("रीसेट|रिसेट"), "reset"],
  [wholeWord("क्वेश्चन|क्वेश्चन|सवाल|प्रश्न"), "sawal"],
  [wholeWord("हिंट"), "hint"],
  [wholeWord("आंसर|आन्सर"), "answer"],
  [wholeWord("अगला"), "agla"],
  [wholeWord("नेक्स्ट"), "next"],
  [wholeWord("प्ले"), "play"],
  [wholeWord("सुनाओ"), "sunao"],
  [wholeWord("सेट"), "set"],
  [wholeWord("चेंज"), "change"],
  [wholeWord("डिस्क्राइब"), "describe"],
  [wholeWord("बढ़ाओ|बढाओ"), "badhao"],
  [wholeWord("घटाओ"), "ghatao"],
  [wholeWord("बता दो|बता दीजिए"), "bata do"],
  [wholeWord("बताओ|बताएं|बताएँ"), "batao"],
  [wholeWord("बताइए|बताइये"), "bataiye"],
  [wholeWord("दिखाओ"), "dikhao"],
  [wholeWord("उत्तर"), "uttar"],
  [wholeWord("जवाब"), "jawab"],
  [wholeWord("सही"), "sahi"],
  [wholeWord("क्या"), "kya"],
  [wholeWord("हार गया|हार गई|हार मान"), "haar gaya"],
  [wholeWord("मेरा"), "mera"],
  [wholeWord("कितना|कितनी"), "kitna"],
  [wholeWord("है"), "hai"],
  [wholeWord("तक"), "tak"],
  [wholeWord("पर"), "par"],
  [wholeWord("शुरू"), "shuru"],
  [wholeWord("पढ़ना|पढना"), "padhna"],
  [wholeWord("एबी"), "ab"],
  [wholeWord("बीसी"), "bc"],
  [wholeWord("एसी"), "ac"],
  [wholeWord("ए"), "a"],
  [wholeWord("बी"), "b"],
  [wholeWord("सी"), "c"],
  [wholeWord("ऊंचाई|ऊँचाई|unchai|oonchai"), "height"],
  [wholeWord("आधार|aadhar"), "base"],
  [wholeWord("क्षेत्रफल|kshetrafal"), "area"],
  [wholeWord("परिमाप|parimap"), "perimeter"],
  [wholeWord("दूरी|doori|dur"), "distance"],
  [wholeWord("कोण|kon"), "angle"],
  [wholeWord("दोगुना|दुगना|dugna|doguna"), "double"],
  [wholeWord("आधा|aadha|adha"), "half"],
  [wholeWord("ढलान|dhalan"), "slope"],
  [wholeWord("अंतःखंड"), "intercept"],
  [wholeWord("त्रिभुज|tribhuj"), "triangle"],
  [wholeWord("रेखा|rekha"), "graph"],
  [wholeWord("बिंदु|bindu"), "point"],
  [wholeWord("सहायता|madad"), "help"],
  [wholeWord("दोहराएं|दोहराओ|phir se|dobara"), "repeat"],
  [wholeWord("रुकें|रुको|ruko"), "stop"],
  [wholeWord("हाँ|हां|haan|han|ji"), "yes"],
  [wholeWord("नहीं|nahi|nahin"), "no"],
  [wholeWord("बदलो|karo|kar do|kardo"), "change"],
];

export function normalizeTranscript(raw: string): string {
  let text = replaceDevanagariDigits(raw).trim();
  for (const [pattern, replacement] of TERM_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

function detectConfusablePoint(alternatives: string[]): boolean {
  if (alternatives.length < 2) return false;
  const points = new Set<string>();
  for (const alt of alternatives) {
    const m = alt.toLowerCase().match(/\bpoint\s+([abcd])\b/);
    if (m) points.add(m[1].toUpperCase());
  }
  return (points.has("B") && points.has("C")) || (points.has("B") && points.has("D"));
}

export function parseCommandDeterministically(
  rawTranscript: string,
  ctx: ParseContext
): StructuredAction | null {
  const norm = normalizeTranscript(rawTranscript);
  if (!norm) return null;

  const alternatives = ctx.alternatives ?? [rawTranscript];

  // 1. Handle pending confirmation / clarification responses first
  if (ctx.pendingConfirmation) {
    if (
      ctx.pendingConfirmation.kind === "clarify_ambiguity" &&
      ctx.pendingConfirmation.ambiguousCandidates
    ) {
      const spokenNum = parseSpokenNumber(norm);
      if (
        spokenNum !== null &&
        ctx.pendingConfirmation.ambiguousCandidates.includes(String(spokenNum))
      ) {
        const baseAction = { ...ctx.pendingConfirmation.action };
        baseAction.value = spokenNum;
        baseAction.needsClarification = false;
        return baseAction;
      }
      if (/\bpoint\s+([abc])\b/i.test(norm)) {
        const pt = norm.match(/\bpoint\s+([abc])\b/i)![1].toUpperCase() as
          | "A"
          | "B"
          | "C";
        return {
          action: "MOVE_CURSOR",
          cursor: `VERTEX_${pt}`,
          target: `point_${pt.toLowerCase()}` as "point_a" | "point_b" | "point_c",
        };
      }
    }

    if (ctx.pendingConfirmation.kind === "complete_parameter") {
      const spokenNum = parseSpokenNumber(norm);
      if (spokenNum !== null) {
        const baseAction = { ...ctx.pendingConfirmation.action };
        baseAction.value = spokenNum;
        baseAction.needsClarification = false;
        return baseAction;
      }
    }

    if (/\b(no|cancel|mat karo|leave it|don't|dont)\b/.test(norm)) {
      // Check if user said "No, I meant five"
      const corrected = parseSpokenNumber(norm);
      if (
        corrected !== null &&
        ctx.pendingConfirmation.action.action === "MODIFY_PARAMETER"
      ) {
        return {
          ...ctx.pendingConfirmation.action,
          value: corrected,
          needsClarification: false,
        };
      }
      return { action: "CANCEL_ACTION" };
    }
    if (/\b(yes|confirm|apply|ok|okay|sure|theek hai)\b/.test(norm)) {
      return { action: "CONFIRM_ACTION" };
    }
  }

  // 2. Session controls (always available)
  if (/\b(help|commands|what can i say)\b/.test(norm)) {
    return { action: "HELP" };
  }
  if (/\b(repeat|say again|samjhao)\b/.test(norm)) {
    return { action: "REPEAT" };
  }
  if (/\b(undo|revert|wapas|pichla)\b/.test(norm)) {
    return { action: "UNDO" };
  }
  if (/\b(speak slowly|slow down|dhire|dheere)\b/.test(norm)) {
    return { action: "CHANGE_SPEECH_RATE", speechRateDelta: "slower" };
  }
  if (/\b(speak faster|speed up|tez)\b/.test(norm)) {
    return { action: "CHANGE_SPEECH_RATE", speechRateDelta: "faster" };
  }
  if (/\b(normal speed)\b/.test(norm)) {
    return { action: "CHANGE_SPEECH_RATE", speechRateDelta: "normal" };
  }
  if (/^(speak in hindi|switch to hindi|hindi|hindi mein)$/.test(norm)) {
    return { action: "CHANGE_LANGUAGE", language: "hi" };
  }
  if (/^(speak in english|switch to english|english|english mein)$/.test(norm)) {
    return { action: "CHANGE_LANGUAGE", language: "en" };
  }
  if (/\b(pause)\b/.test(norm)) {
    return { action: "SESSION_CONTROL", control: "pause" };
  }
  if (/\b(resume|continue)\b/.test(norm)) {
    return { action: "SESSION_CONTROL", control: "resume" };
  }
  if (/\b(stop)\b/.test(norm)) {
    return { action: "SESSION_CONTROL", control: "stop" };
  }
  if (/\b(end session|exit|quit)\b/.test(norm)) {
    return { action: "SESSION_CONTROL", control: "end_session" };
  }
  if (/\b(where am i|kahan hoon|current position|cursor)\b/.test(norm)) {
    return { action: "SESSION_CONTROL", control: "where_am_i" };
  }
  if (/\b(what am i studying|which lesson|current lesson)\b/.test(norm)) {
    return { action: "SESSION_CONTROL", control: "what_lesson" };
  }
  if (/\b(explain differently|another way|alag tarike)\b/.test(norm)) {
    return { action: "SESSION_CONTROL", control: "explain_differently" };
  }
  if (/\b(next question|agla sawal)\b/.test(norm)) {
    return { action: "SESSION_CONTROL", control: "next_question" };
  }

  // 3. Lesson selection
  if (
    /\b(triangle|triangles|geometry)\b/.test(norm) &&
    /\b(start|open|study|padhna|shuru|learn|go to|next lesson)\b/.test(norm)
  ) {
    return { action: "SELECT_LESSON", lesson: "geometry" };
  }
  if (
    /\b(graph|graphs|linear|slope)\b/.test(norm) &&
    /\b(start|open|study|padhna|shuru|learn|go to|next lesson)\b/.test(norm)
  ) {
    return { action: "SELECT_LESSON", lesson: "graph" };
  }
  if (norm === "triangles" || norm === "triangle" || norm === "geometry") {
    return { action: "SELECT_LESSON", lesson: "geometry" };
  }
  if (norm === "linear graphs" || norm === "graphs" || norm === "graph") {
    return { action: "SELECT_LESSON", lesson: "graph" };
  }

  // 4. Assessment commands
  // "Give me the answer" must be matched before the generic "answer" branch,
  // which would otherwise submit it as an (empty) answer attempt.
  if (
    /\b(give me the answer|tell me the answer|(what is|what's) the (correct |right )?answer|show (me )?the answer|reveal (the )?answer|i give up|just tell me)\b/.test(norm) ||
    /\b(answer|jawab|jawaab|uttar)\s+(batao|bata do|bataiye|bata dijiye|bolo|dikhao)\b/.test(norm) ||
    /\bsahi (answer|jawab|jawaab|uttar)\b.*\b(kya|batao)\b/.test(norm) ||
    /\b(haar gaya|haar gayi|haar maan)/.test(norm) ||
    /(उत्तर|जवाब|आंसर)\s*(बताओ|बता दो|बताइए|बताइये|बताएं|बताएँ|दिखाओ)|सही (उत्तर|जवाब) क्या|हार (गया|गई|मान)/.test(norm)
  ) {
    return { action: "REVEAL_ANSWER" };
  }
  if (/\b(give me a question|start a quiz|quiz|assessment|similar question|test me|sawal)\b/.test(norm)) {
    return { action: "START_ASSESSMENT" };
  }
  if (/\b(hint|clue)\b/.test(norm)) {
    return { action: "REQUEST_HINT" };
  }
  if (/\b(my answer is|answer is|mera answer|answer)\b/.test(norm)) {
    const num = parseSpokenNumber(norm);
    return {
      action: "SUBMIT_ANSWER",
      answer: rawTranscript,
      numericAnswer: num ?? undefined,
    };
  }
  // If assessment is active and NOT awaiting reasoning, parse direct numeric answer
  if (ctx.assessmentActive && !ctx.awaitingReasoning) {
    const num = parseSpokenNumber(norm);
    if (num !== null && !/\b(height|base|slope|intercept|point)\b/.test(norm)) {
      return {
        action: "SUBMIT_ANSWER",
        answer: rawTranscript,
        numericAnswer: num,
      };
    }
  }
  if (ctx.assessmentActive && ctx.awaitingReasoning) {
    if (!/\b(next question|hint|undo|repeat|help|stop|pause|triangle|graph)\b/.test(norm)) {
      return {
        action: "SUBMIT_ANSWER",
        answer: rawTranscript,
      };
    }
  }

  // 5. Sonification (Graph)
  if (
    /\b(play the graph|play graph|hear the slope|sound|sonify|sunao|listen to the graph)\b/.test(
      norm
    )
  ) {
    return { action: "SONIFY_GRAPH" };
  }

  // 6. Compare states
  if (/\b(compare|comparison|tulna)\b/.test(norm)) {
    return { action: "COMPARE_STATES" };
  }

  // 7. Ambiguous point detection from recognition alternatives
  if (detectConfusablePoint(alternatives)) {
    return {
      action: "MOVE_CURSOR",
      needsClarification: true,
      clarificationPrompt:
        "Did you mean point B, the right-angle vertex, or point C, the upper vertex?",
      ambiguousOptions: ["B", "C"],
    };
  }

  // 8. Cursor movement (Geometry)
  const moveMatch = norm.match(
    /\b(?:take me to|move to|go to|le chalo|visit|point)\s*(?:point\s*)?([abc])\b/
  );
  if (moveMatch && !/\b(distance|far|angle)\b/.test(norm)) {
    const pt = moveMatch[1].toUpperCase() as "A" | "B" | "C";
    return {
      action: "MOVE_CURSOR",
      cursor: `VERTEX_${pt}`,
      target: `point_${pt.toLowerCase()}` as "point_a" | "point_b" | "point_c",
    };
  }

  // 9. Explore properties
  if (/\b(angle)\b/.test(norm)) {
    const triAngleMatch = norm.match(/\bangle\s+([abc])([abc])([abc])\b/);
    if (triAngleMatch) {
      return {
        action: "EXPLORE_PROPERTY",
        property: "angle",
        queryPoint: triAngleMatch[2].toUpperCase() as "A" | "B" | "C",
      };
    }
    // Require an explicit marker so the article "a" ("what is a right angle")
    // is not mistaken for point A.
    const ptMatch =
      norm.match(/\b(?:at|point|vertex)\s+(?:point\s+)?([abc])\b/) ??
      norm.match(/\bangle\s+(?:at\s+)?([abc])\b/) ??
      norm.match(/\b([abc])\s+(?:ka|ke|par|pe|pa)\b/);
    return {
      action: "EXPLORE_PROPERTY",
      property: "angle",
      queryPoint: ptMatch ? (ptMatch[1].toUpperCase() as "A" | "B" | "C") : undefined,
    };
  }
  if (/\b(distance|far|length|kitna hai)\b/.test(norm)) {
    const sideMatch = norm.match(/\b(?:side\s*)?(ab|bc|ac)\b/);
    if (sideMatch) {
      return {
        action: "EXPLORE_PROPERTY",
        property: "distance",
        target: `side_${sideMatch[1]}` as "side_ab" | "side_bc" | "side_ac",
      };
    }
    const betweenMatch = norm.match(
      /\b(?:point\s*)?([abc])\s+(?:se|to|and)\s+(?:point\s*)?([abc])\b/
    );
    if (betweenMatch) {
      const pair = [betweenMatch[1], betweenMatch[2]].sort().join("");
      if (pair === "ab" || pair === "bc" || pair === "ac") {
        return {
          action: "EXPLORE_PROPERTY",
          property: "distance",
          target: `side_${pair}` as "side_ab" | "side_bc" | "side_ac",
        };
      }
    }
    const ptMatch = norm.match(/\b(?:to\s*|point\s*)([abc])\b(?:\s*tak)?/);
    if (ptMatch) {
      return {
        action: "EXPLORE_PROPERTY",
        property: "distance",
        queryPoint: ptMatch[1].toUpperCase() as "A" | "B" | "C",
      };
    }
  }
  if (/\b(area)\b/.test(norm)) {
    return { action: "EXPLORE_PROPERTY", property: "area" };
  }
  if (/\b(perimeter)\b/.test(norm)) {
    return { action: "EXPLORE_PROPERTY", property: "perimeter" };
  }
  if (/\b(connected|connections)\b/.test(norm)) {
    return { action: "EXPLORE_PROPERTY", property: "connections" };
  }
  if (/\b(pythagoras|hypotenuse)\b/.test(norm)) {
    return { action: "EXPLORE_PROPERTY", property: "pythagoras" };
  }
  if (/\b(what is|tell me|check|kitna hai|kya hai)\b/.test(norm)) {
    if (/\bslope\b/.test(norm)) {
      return { action: "EXPLORE_PROPERTY", property: "slope" };
    }
    if (/\bheight\b/.test(norm) && !/\b(change|set|make|double|half|increase|decrease|add|subtract)\b/.test(norm)) {
      return { action: "EXPLORE_PROPERTY", property: "distance", target: "side_bc" };
    }
    if (/\bbase\b/.test(norm) && !/\b(change|set|make|double|half|increase|decrease|add|subtract)\b/.test(norm)) {
      return { action: "EXPLORE_PROPERTY", property: "distance", target: "side_ab" };
    }
  }
  if (/\b(y intercept|y-intercept)\b/.test(norm)) {
    return { action: "EXPLORE_PROPERTY", property: "y_intercept" };
  }
  if (/\b(x intercept|x-intercept)\b/.test(norm)) {
    return { action: "EXPLORE_PROPERTY", property: "x_intercept" };
  }
  if (/\b(what is y|value of y)\b/.test(norm)) {
    const num = parseSpokenNumber(norm);
    if (num !== null) {
      return { action: "EXPLORE_PROPERTY", property: "eval_y", queryValue: num };
    }
  }
  if (/\b(what is x|solve for x)\b/.test(norm)) {
    const num = parseSpokenNumber(norm);
    if (num !== null) {
      return { action: "EXPLORE_PROPERTY", property: "solve_x", queryValue: num };
    }
  }

  // 10. Describe side or whole shape / graph
  const describeSideMatch = norm.match(/\b(?:describe|explain)\s+(?:side\s*)?(ab|bc|ac)\b/);
  if (describeSideMatch) {
    return {
      action: "MOVE_CURSOR",
      cursor: `SIDE_${describeSideMatch[1].toUpperCase()}` as
        | "SIDE_AB"
        | "SIDE_BC"
        | "SIDE_AC",
      target: `side_${describeSideMatch[1]}` as "side_ab" | "side_bc" | "side_ac",
    };
  }
  if (/\b(describe|explain|whole shape|tell me about)\b/.test(norm)) {
    return {
      action: "DESCRIBE_OBJECT",
      target: ctx.lesson === "graph" ? "graph" : "triangle",
    };
  }

  // 11. Parameter modifications (Triangle & Graph)
  if (/\b(reset)\b/.test(norm)) {
    return {
      action: "MODIFY_PARAMETER",
      target: ctx.lesson === "graph" ? "graph" : "triangle",
      operation: "reset",
    };
  }

  const ambiguousPair = detectAmbiguousNumbers(alternatives);

  if (/\b(height|base|slope|intercept)\b/.test(norm)) {
    const param: "base" | "height" | "slope" | "intercept" = /\bheight\b/.test(norm)
      ? "height"
      : /\bbase\b/.test(norm)
        ? "base"
        : /\bslope\b/.test(norm)
          ? "slope"
          : "intercept";

    const target =
      param === "slope" || param === "intercept" ? "graph" : "triangle";

    if (/\b(double)\b/.test(norm)) {
      return {
        action: "MODIFY_PARAMETER",
        target,
        parameter: param,
        operation: "multiply",
        value: 2,
        preserve: param === "height" ? ["base"] : param === "base" ? ["height"] : [],
      };
    }
    if (/\b(half|halve)\b/.test(norm)) {
      return {
        action: "MODIFY_PARAMETER",
        target,
        parameter: param,
        operation: "multiply",
        value: 0.5,
        preserve: param === "height" ? ["base"] : param === "base" ? ["height"] : [],
      };
    }

    const val = parseSpokenNumber(norm);
    if (ambiguousPair) {
      return {
        action: "MODIFY_PARAMETER",
        target,
        parameter: param,
        operation: "set",
        needsClarification: true,
        clarificationPrompt: `Did you mean ${ambiguousPair[0]} or ${ambiguousPair[1]}?`,
        ambiguousOptions: [String(ambiguousPair[0]), String(ambiguousPair[1])],
      };
    }

    if (val === null && /\b(change|set|make|to)\b/.test(norm)) {
      return {
        action: "MODIFY_PARAMETER",
        target,
        parameter: param,
        operation: "set",
        needsClarification: true,
        clarificationPrompt: `What ${param} would you like?`,
      };
    }

    if (val !== null) {
      const op: "set" | "add" | "subtract" = /\b(increase|add|badhao)\b/.test(norm)
        ? "add"
        : /\b(decrease|subtract|reduce|ghatao|kam)\b/.test(norm)
          ? "subtract"
          : "set";
      return {
        action: "MODIFY_PARAMETER",
        target,
        parameter: param,
        operation: op,
        value: val,
        preserve: param === "height" ? ["base"] : param === "base" ? ["height"] : [],
      };
    }
  }

  return null;
}
