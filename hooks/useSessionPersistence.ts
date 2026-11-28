"use client";

import { useCallback, useEffect, useState } from "react";
import type { SessionState } from "@/types/shikshavoice";
import { createInitialSessionState } from "@/lib/state/sessionReducer";

const STORAGE_KEY = "shikshavoice_session_v1";

function isValidSessionState(raw: unknown): raw is SessionState {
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
          setSession(parsed);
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
