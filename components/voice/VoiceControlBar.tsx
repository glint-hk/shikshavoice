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
  /**
   * Whether the status text should be announced by screen readers. False while
   * the app speaks responses itself, so screen-reader users don't hear every
   * response twice (and the screen reader doesn't talk into the open mic).
   */
  announceStatus: boolean;
  onToggleMic: () => void;
  onInterruptAndSpeak: () => void;
  onStopSpeaking: () => void;
  onSubmitText: (text: string) => void;
  onAction: (action: StructuredAction) => void;
}

const WAVE_DELAYS = ["0ms", "120ms", "240ms", "80ms", "200ms", "40ms", "160ms"];

export function VoiceControlBar({
  voiceState,
  statusMessage,
  errorMessage,
  pendingConfirmation,
  sttSupported,
  listening,
  speaking,
  canUndo,
  announceStatus,
  onToggleMic,
  onInterruptAndSpeak,
  onStopSpeaking,
  onSubmitText,
  onAction,
}: VoiceControlBarProps) {
  const [commandInput, setCommandInput] = useState("");

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && speaking) {
        e.preventDefault();
        onStopSpeaking();
        return;
      }
      // Alt shortcuts also work while typing in the command box (Alt+letter
      // doesn't type text). Match on e.code: on macOS, Option+M yields
      // e.key "µ", so e.key-based shortcuts never fired on a Mac.
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.code === "KeyM") {
        e.preventDefault();
        if (speaking) onInterruptAndSpeak();
        else onToggleMic();
        return;
      }
      if (e.code === "KeyR") {
        e.preventDefault();
        onAction({ action: "REPEAT" });
        return;
      }
      if (e.code === "KeyU" && canUndo) {
        e.preventDefault();
        onAction({ action: "UNDO" });
        return;
      }
      if (e.code === "KeyH") {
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

  const isWaveActive = listening || speaking;

  return (
    <section
      aria-label="Voice and command controls"
      className="rounded-3xl border border-black/10 bg-[#111312] p-5 text-white shadow-[0_18px_48px_-12px_rgba(17,19,18,0.35)] sm:p-6"
    >
      {/* Top Bar: Wispr-style Waveform + State Pill */}
      <div
        className="mb-5 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Animated 7-bar audio waveform */}
            <div
              aria-hidden="true"
              className="flex h-6 items-center gap-1 rounded-full bg-white/10 px-2.5"
            >
              {WAVE_DELAYS.map((delay, idx) => (
                <span
                  key={idx}
                  style={{ animationDelay: delay }}
                  className={`w-0.5 rounded-full transition-all ${
                    listening
                      ? "h-4 animate-wave-bar bg-emerald-400"
                      : speaking
                        ? "h-4 animate-wave-bar bg-teal-300"
                        : "h-1.5 bg-white/40"
                  }`}
                />
              ))}
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  listening
                    ? "animate-pulse bg-red-400"
                    : speaking
                      ? "animate-pulse bg-emerald-400"
                      : voiceState === "ERROR"
                        ? "bg-red-400"
                        : "bg-emerald-400"
                }`}
              />
              {voiceState}
            </span>
          </div>

          {!sttSupported && (
            <span className="text-xs font-medium text-white/70">
              Voice input unavailable here — keyboard input active
            </span>
          )}
        </div>

        <p
          role="status"
          aria-live={announceStatus ? "polite" : "off"}
          lang={/[\u0900-\u097F]/.test(statusMessage) ? "hi" : undefined}
          className="text-base font-medium leading-relaxed text-white/95"
        >
          {statusMessage}
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-400/40 bg-red-950/60 px-4 py-3 text-sm text-red-100"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onToggleMic}
            className="min-h-[44px] rounded-xl bg-red-600 px-4 py-2 font-semibold text-white transition hover:bg-red-500 focus:outline-none focus:ring-2 focus:ring-red-300"
          >
            Retry Microphone
          </button>
        </div>
      )}

      {pendingConfirmation && (
        <div
          role="region"
          aria-label="Confirmation required"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/40 bg-amber-950/50 px-4 py-3.5"
        >
          <p className="text-sm font-semibold text-amber-100">
            {pendingConfirmation.prompt}
          </p>
          <div className="flex flex-wrap gap-2">
            {pendingConfirmation.ambiguousCandidates ? (
              pendingConfirmation.ambiguousCandidates.map((cand) => (
                <button
                  key={cand}
                  type="button"
                  onClick={() => onSubmitText(cand)}
                  className="min-h-[44px] rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-[#111312] transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-300"
                >
                  Choose {cand}
                </button>
              ))
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onAction({ action: "CONFIRM_ACTION" })}
                  className="min-h-[44px] rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-[#111312] transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-300"
                >
                  Yes, Apply
                </button>
                <button
                  type="button"
                  onClick={() => onAction({ action: "CANCEL_ACTION" })}
                  className="min-h-[44px] rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white"
                >
                  No, Cancel
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Primary Action Pill Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={speaking ? onInterruptAndSpeak : onToggleMic}
          aria-pressed={listening}
          className={`inline-flex min-h-[48px] items-center gap-2.5 rounded-full px-6 py-3 text-sm font-bold transition focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-[#111312] ${
            listening
              ? "bg-red-600 text-white ring-4 ring-red-500/30 hover:bg-red-500"
              : isWaveActive
                ? "bg-emerald-400 text-[#111312] hover:bg-emerald-300"
                : "bg-white text-[#111312] hover:bg-emerald-50"
          }`}
        >
          {listening ? (
            <>
              <MicOff className="h-4 w-4" aria-hidden="true" />
              Stop Listening
            </>
          ) : speaking ? (
            <>
              <Mic className="h-4 w-4" aria-hidden="true" />
              Stop &amp; Speak
            </>
          ) : (
            <>
              <Mic className="h-4 w-4" aria-hidden="true" />
              Start Speaking
            </>
          )}
        </button>

        {speaking && (
          <button
            type="button"
            onClick={onStopSpeaking}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white"
          >
            <Square className="h-3.5 w-3.5" aria-hidden="true" />
            Stop Speaking
          </button>
        )}

        {voiceState === "PAUSED" && (
          <button
            type="button"
            onClick={() =>
              onAction({ action: "SESSION_CONTROL", control: "resume" })
            }
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-bold text-[#111312] transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-300"
          >
            Resume
          </button>
        )}

        <button
          type="button"
          onClick={() => onAction({ action: "REPEAT" })}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-3 text-sm font-medium text-white/90 transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Repeat
        </button>

        <button
          type="button"
          onClick={() => onAction({ action: "UNDO" })}
          disabled={!canUndo}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-3 text-sm font-medium text-white/90 transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Undo2 className="h-4 w-4" aria-hidden="true" />
          Undo
        </button>

        <button
          type="button"
          onClick={() => onAction({ action: "HELP" })}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-3 text-sm font-medium text-white/90 transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white"
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          Help
        </button>
      </div>

      {/* Embedded Keyboard Command Input */}
      <form onSubmit={handleFormSubmit} className="mt-4 flex flex-wrap gap-2">
        <label htmlFor="keyboard-command-input" className="sr-only">
          Type a voice command in English, Hindi, or Hinglish
        </label>
        <input
          id="keyboard-command-input"
          type="text"
          value={commandInput}
          onChange={(e) => setCommandInput(e.target.value)}
          placeholder='Type a command: "Take me to point B", "Height double karo", "Slope to -3"'
          className="min-h-[44px] flex-1 rounded-2xl border border-white/15 bg-white/[0.08] px-4 py-2.5 text-sm text-white placeholder:text-white/50 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
        />
        <button
          type="submit"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-[#111312] transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-300"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          Send
        </button>
      </form>

      <p className="mt-3 text-xs text-white/60">
        Shortcuts:{" "}
        <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[11px] text-white/90">
          Alt+M
        </kbd>{" "}
        Speak / Interrupt ·{" "}
        <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[11px] text-white/90">
          Esc
        </kbd>{" "}
        Stop ·{" "}
        <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[11px] text-white/90">
          Alt+R
        </kbd>{" "}
        Repeat ·{" "}
        <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[11px] text-white/90">
          Alt+U
        </kbd>{" "}
        Undo ·{" "}
        <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[11px] text-white/90">
          Alt+H
        </kbd>{" "}
        Help
      </p>
    </section>
  );
}
