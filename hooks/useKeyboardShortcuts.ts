"use client";

import { useEffect, useRef } from "react";

interface Shortcuts {
  onTalk: () => void;
  onStop: () => void;
  onRepeat: () => void;
  onUndo: () => void;
  onHelp: () => void;
}

const INTERACTIVE = new Set(["input", "textarea", "select", "button", "a", "summary", "option"]);

/**
 * Keyboard control for students who can't aim at a button:
 * - Space or Enter anywhere on the page = the Talk button
 * - Escape = stop speaking / listening
 * - Alt+M talk, Alt+R repeat, Alt+U undo, Alt+H help (also while typing)
 * Matches on e.code so Option+letter works on macOS.
 */
export function useKeyboardShortcuts(handlers: Shortcuts) {
  const ref = useRef(handlers);
  ref.current = handlers;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const h = ref.current;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase() ?? "";
      const inField = INTERACTIVE.has(tag) || Boolean(target?.isContentEditable);
      const inDialog = Boolean(target?.closest?.('[role="dialog"]'));

      if (e.key === "Escape" && !inDialog) {
        h.onStop();
        return;
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const map: Record<string, (() => void) | undefined> = {
          KeyM: h.onTalk,
          KeyR: h.onRepeat,
          KeyU: h.onUndo,
          KeyH: h.onHelp,
        };
        const fn = map[e.code];
        if (fn) {
          e.preventDefault();
          fn();
        }
        return;
      }

      // Space / Enter on the page itself (not on a control, which handles its
      // own Space/Enter) act as the Talk button.
      if ((e.code === "Space" || e.key === "Enter") && !inField && !inDialog && !e.repeat) {
        e.preventDefault();
        h.onTalk();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
