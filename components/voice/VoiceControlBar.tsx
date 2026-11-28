"use client";

import React, { useEffect, useState } from "react";
import {
  HelpCircle,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Square,
  Undo2,
} from "lucide-react";
import type {
  PendingConfirmation,
  StructuredAction,
  VoiceState,
} from "@/types/shikshavoice";

interface VoiceControlBarProps {
  voiceState: VoiceState;
  statusMessage: string;
  errorMessage: string | null;
  pendingConfirmation: PendingConfirmation | null;
  sttSupported: boolean;
  listening: boolean;
  speaking: boolean;
  canUndo: boolean;
  onToggleMic: () => void;
  onInterruptAndSpeak: () => void;
  onStopSpeaking: () => void;
  onSubmitText: (text: string) => void;
  onAction: (action: StructuredAction) => void;
}

export function VoiceControlBar({
  voiceState,
  statusMessage,
  errorMessage,
  pendingConfirmation,
  sttSupported,
  listening,
  speaking,
  canUndo,
  onToggleMic,
  onInterruptAndSpeak,
  onStopSpeaking,
  onSubmitText,
  onAction,
}: VoiceControlBarProps) {
  const [commandInput, setCommandInput] = useState("");

  // Global blind-friendly keyboard shortcuts (ignored when typing in inputs/selects)
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      if (e.key === "Escape" && speaking) {
        e.preventDefault();
        onStopSpeaking();
        return;
      }
      if (e.altKey && e.key.toLowerCase() === "m") {
        e.preventDefault();
        if (speaking) onInterruptAndSpeak();
        else onToggleMic();
        return;
      }
      if (e.altKey && e.key.toLowerCase() === "r") {
        e.preventDefault();
        onAction({ action: "REPEAT" });
        return;
      }
      if (e.altKey && e.key.toLowerCase() === "u" && canUndo) {
        e.preventDefault();
        onAction({ action: "UNDO" });
        return;
      }
      if (e.altKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        onAction({ action: "HELP" });
      }
    };
    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, [
    canUndo,
    onAction,
    onInterruptAndSpeak,
    onStopSpeaking,
    onToggleMic,
    speaking,
  ]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commandInput.trim();
    if (!trimmed) return;
    onSubmitText(trimmed);
    setCommandInput("");
  };

  return (
    <section
      aria-label="Voice and command controls"
      className="rounded-3xl border border-forest/15 bg-white p-5 shadow-sm sm:p-6"
    >
      {/* Live region for screen-reader status announcements */}
      <div
        role="status"
        aria-live="polite"
        className="mb-4 rounded-2xl border border-forest/15 bg-gradient-to-r from-sage-soft/90 to-canvas px-4 py-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-forest shadow-sm ring-1 ring-forest/10">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${
                listening
                  ? "animate-pulse bg-red-600"
                  : speaking
                    ? "animate-pulse bg-sage"
                    : voiceState === "ERROR"
                      ? "bg-red-600"
                      : "bg-forest"
              }`}
            />
            {voiceState}
          </span>
          {!sttSupported && (
            <span className="text-xs font-medium text-ink/75">
              Voice input unsupported in this browser — keyboard input ready
            </span>
          )}
        </div>
        <p className="mt-2 text-base font-medium leading-relaxed text-ink">
          {statusMessage}
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onToggleMic}
            className="min-h-[44px] rounded-lg bg-red-800 px-3 py-1.5 font-semibold text-white hover:bg-red-900 focus:outline-none focus:ring-2 focus:ring-red-700"
          >
            Retry Microphone
          </button>
        </div>
      )}

      {pendingConfirmation && (
        <div
          role="region"
          aria-label="Confirmation required"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3"
        >
          <p className="text-sm font-semibold text-amber-950">
            {pendingConfirmation.prompt}
          </p>
          <div className="flex gap-2">
            {pendingConfirmation.ambiguousCandidates ? (
              pendingConfirmation.ambiguousCandidates.map((cand) => (
                <button
                  key={cand}
                  type="button"
                  onClick={() => onSubmitText(cand)}
                  className="min-h-[44px] rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-dark focus:outline-none focus:ring-2 focus:ring-forest"
                >
                  Choose {cand}
                </button>
              ))
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onAction({ action: "CONFIRM_ACTION" })}
                  className="min-h-[44px] rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-dark focus:outline-none focus:ring-2 focus:ring-forest"
                >
                  Yes, Apply
                </button>
                <button
                  type="button"
                  onClick={() => onAction({ action: "CANCEL_ACTION" })}
                  className="min-h-[44px] rounded-lg border border-amber-700 bg-white px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-700"
                >
                  No, Cancel
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Primary Voice Action Buttons */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={speaking ? onInterruptAndSpeak : onToggleMic}
          aria-pressed={listening}
          className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-5 py-3 text-base font-bold transition focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-2 ${
            listening
              ? "bg-red-700 text-white hover:bg-red-800"
              : "bg-forest text-white hover:bg-forest-dark"
          }`}
        >
          {listening ? (
            <>
              <MicOff className="h-5 w-5" aria-hidden="true" />
              Stop Listening
            </>
          ) : speaking ? (
            <>
              <Mic className="h-5 w-5" aria-hidden="true" />
              Stop &amp; Speak
            </>
          ) : (
            <>
              <Mic className="h-5 w-5" aria-hidden="true" />
              Start Speaking
            </>
          )}
        </button>

        {speaking && (
          <button
            type="button"
            onClick={onStopSpeaking}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-forest/30 bg-white px-4 py-3 text-sm font-semibold text-ink hover:bg-sage-soft focus:outline-none focus:ring-2 focus:ring-forest"
          >
            <Square className="h-4 w-4" aria-hidden="true" />
            Stop Speaking
          </button>
        )}

        {voiceState === "PAUSED" && (
          <button
            type="button"
            onClick={() =>
              onAction({ action: "SESSION_CONTROL", control: "resume" })
            }
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-sage px-4 py-3 text-sm font-bold text-white hover:bg-forest focus:outline-none focus:ring-2 focus:ring-forest"
          >
            Resume
          </button>
        )}

        <button
          type="button"
          onClick={() => onAction({ action: "REPEAT" })}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-forest/30 bg-sage-soft px-4 py-3 text-sm font-semibold text-ink hover:bg-forest/10 focus:outline-none focus:ring-2 focus:ring-forest"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Repeat
        </button>

        <button
          type="button"
          onClick={() => onAction({ action: "UNDO" })}
          disabled={!canUndo}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-forest/30 bg-sage-soft px-4 py-3 text-sm font-semibold text-ink hover:bg-forest/10 focus:outline-none focus:ring-2 focus:ring-forest disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Undo2 className="h-4 w-4" aria-hidden="true" />
          Undo
        </button>

        <button
          type="button"
          onClick={() => onAction({ action: "HELP" })}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-forest/30 bg-sage-soft px-4 py-3 text-sm font-semibold text-ink hover:bg-forest/10 focus:outline-none focus:ring-2 focus:ring-forest"
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          Help
        </button>
      </div>

      {/* Accessible Keyboard Command Fallback */}
      <form onSubmit={handleFormSubmit} className="mt-4 flex flex-wrap gap-2">
        <label htmlFor="keyboard-command-input" className="sr-only">
          Type a voice command in English, Hindi, or Hinglish
        </label>
        <input
          id="keyboard-command-input"
          type="text"
          value={commandInput}
          onChange={(e) => setCommandInput(e.target.value)}
          placeholder='Keyboard fallback: e.g. "Take me to point B", "Height double karo", "Slope to -3"'
          className="min-h-[44px] flex-1 rounded-xl border border-forest/30 bg-canvas px-4 py-2 text-sm text-ink placeholder:text-ink/50 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest"
        />
        <button
          type="submit"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sage px-4 py-2 text-sm font-semibold text-white hover:bg-forest focus:outline-none focus:ring-2 focus:ring-forest"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          Send
        </button>
      </form>
      <p className="mt-2 text-xs text-ink/70">
        Keyboard shortcuts: <kbd className="rounded border px-1">Alt+M</kbd> Speak / Interrupt,{" "}
        <kbd className="rounded border px-1">Esc</kbd> Stop speech,{" "}
        <kbd className="rounded border px-1">Alt+R</kbd> Repeat,{" "}
        <kbd className="rounded border px-1">Alt+U</kbd> Undo,{" "}
        <kbd className="rounded border px-1">Alt+H</kbd> Help.
      </p>
    </section>
  );
}
