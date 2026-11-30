"use client";

import { useCallback, useEffect, useState } from "react";
import type { SessionState } from "@/types/shikshavoice";
import { createInitialSessionState } from "@/lib/state/sessionReducer";

const STORAGE_KEY = "shikshavoice_session_v1";

export function isValidSessionState(raw: unknown): raw is SessionState {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== 1) return false;
  if (
    obj.lesson !== null &&
    obj.lesson !== "geometry" &&
    obj.lesson !== "graph"
  ) {
    return false;
  }
  if (obj.responseLanguage !== "en" && obj.responseLanguage !== "hi") {
    return false;
  }
  const tri = obj.triangle as Record<string, unknown> | undefined;
  if (
    !tri ||
    typeof tri.base !== "number" ||
    typeof tri.height !== "number" ||
    !Number.isFinite(tri.base) ||
    !Number.isFinite(tri.height) ||
    tri.base <= 0 ||
    tri.height <= 0
  ) {
    return false;
  }
  const gr = obj.graph as Record<string, unknown> | undefined;
  if (
    !gr ||
    typeof gr.slope !== "number" ||
    typeof gr.intercept !== "number" ||
    !Number.isFinite(gr.slope) ||
    !Number.isFinite(gr.intercept)
  ) {
    return false;
  }
  const a11y = obj.accessibility as Record<string, unknown> | undefined;
  if (
    !a11y ||
    typeof a11y.speechRate !== "number" ||
    !Number.isFinite(a11y.speechRate) ||
    typeof a11y.audioCuesEnabled !== "boolean" ||
    typeof a11y.appSpeechEnabled !== "boolean"
  ) {
    return false;
  }
  if (!Array.isArray(obj.previousStates)) {
    return false;
  }
  return true;
}

const SPATIAL_CURSORS = [
  "VERTEX_A",
  "VERTEX_B",
  "VERTEX_C",
  "SIDE_AB",
  "SIDE_BC",
  "SIDE_AC",
  "WHOLE_TRIANGLE",
] as const;
const GRAPH_CURSORS = ["OVERVIEW", "SLOPE", "Y_INTERCEPT", "X_INTERCEPT"] as const;

const isObj = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === "object" && !Array.isArray(v);
const isPosNum = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v > 0;
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback;

/**
 * Rebuilds a saved session on top of fresh defaults. The core checks above
 * reject unusable data; this fills in anything missing or malformed in the
 * rest (quiz progress, undo history, cursors, settings) so an older or
 * partially corrupted save can never crash the page or produce NaN on Undo.
 */
export function hydrateSession(saved: SessionState): SessionState {
  const d = createInitialSessionState();
  const rawAp: unknown = saved.assessmentProgress;
  const ap: Record<string, unknown> = isObj(rawAp) ? rawAp : {};
  const a11y = saved.accessibility as unknown as Record<string, unknown>;
  const bool = (v: unknown, f: boolean) => (typeof v === "boolean" ? v : f);
  const cursor = oneOf(saved.cursor, SPATIAL_CURSORS, d.cursor);
  const graphCursor = oneOf(saved.graphCursor, GRAPH_CURSORS, d.graphCursor);

  return {
    ...d,
    lesson: saved.lesson,
    responseLanguage: saved.responseLanguage,
    triangle: { base: saved.triangle.base, height: saved.triangle.height },
    graph: { slope: saved.graph.slope, intercept: saved.graph.intercept },
    cursor,
    graphCursor,
    previousStates: (saved.previousStates as unknown[])
      .filter(
        (s): s is Record<string, unknown> =>
          isObj(s) &&
          isObj(s.triangle) &&
          isPosNum(s.triangle.base) &&
          isPosNum(s.triangle.height) &&
          isObj(s.graph) &&
          isNum(s.graph.slope) &&
          isNum(s.graph.intercept)
      )
      .slice(-20)
      .map((s) => {
        const tri = s.triangle as Record<string, number>;
        const gr = s.graph as Record<string, number>;
        return {
          lesson: s.lesson === "geometry" || s.lesson === "graph" ? s.lesson : null,
          triangle: { base: tri.base, height: tri.height },
          graph: { slope: gr.slope, intercept: gr.intercept },
          cursor: oneOf(s.cursor, SPATIAL_CURSORS, "WHOLE_TRIANGLE"),
          graphCursor: oneOf(s.graphCursor, GRAPH_CURSORS, "OVERVIEW"),
          timestamp: isNum(s.timestamp) ? s.timestamp : 0,
          description: typeof s.description === "string" ? s.description : "",
        };
      }),
    assessmentProgress: {
      active: bool(ap.active, false),
      currentQuestionId:
        typeof ap.currentQuestionId === "string" ? ap.currentQuestionId : null,
      hintIndex:
        Number.isInteger(ap.hintIndex) ? Math.min(Math.max(ap.hintIndex as number, 0), 3) : 0,
      awaitingReasoning: bool(ap.awaitingReasoning, false),
      attemptedIds: strings(ap.attemptedIds),
      correctFirstAttemptIds: strings(ap.correctFirstAttemptIds),
      correctAfterHintIds: strings(ap.correctAfterHintIds),
      incorrectAttempts:
        Number.isInteger(ap.incorrectAttempts) && (ap.incorrectAttempts as number) >= 0
          ? (ap.incorrectAttempts as number)
          : 0,
      conceptsToReview: strings(ap.conceptsToReview),
      revealedIds: strings(ap.revealedIds),
    },
    accessibility: {
      speechRate: Math.min(Math.max(a11y.speechRate as number, 0.65), 1.5),
      audioCuesEnabled: bool(a11y.audioCuesEnabled, d.accessibility.audioCuesEnabled),
      appSpeechEnabled: bool(a11y.appSpeechEnabled, d.accessibility.appSpeechEnabled),
      highContrast: bool(a11y.highContrast, d.accessibility.highContrast),
      largeText: bool(a11y.largeText, d.accessibility.largeText),
      showTranscript: bool(a11y.showTranscript, d.accessibility.showTranscript),
      handsFree: bool(a11y.handsFree, d.accessibility.handsFree),
    },
    lastResponse: typeof saved.lastResponse === "string" ? saved.lastResponse : null,
  };
}

export function useSessionPersistence() {
  const [session, setSession] = useState<SessionState>(
    createInitialSessionState
  );
  const [hydrated, setHydrated] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (isValidSessionState(parsed)) {
          setSession(hydrateSession(parsed));
        } else {
          window.localStorage.removeItem(STORAGE_KEY);
          setStorageWarning(
            "Saved session data was invalid and has been safely reset."
          );
        }
      }
    } catch {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      setStorageWarning(
        "Could not read saved session; started a fresh session."
      );
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore quota errors
    }
  }, [session, hydrated]);

  const resetAllProgress = useCallback(() => {
    const fresh = createInitialSessionState();
    setSession((prev) => ({
      ...fresh,
      accessibility: prev.accessibility,
    }));
  }, []);

  return {
    session,
    setSession,
    hydrated,
    storageWarning,
    resetAllProgress,
  };
}
