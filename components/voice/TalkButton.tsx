"use client";

import { Mic, Pause, Square, Volume2, Loader2 } from "lucide-react";
import type { VoiceState } from "@/types/shikshavoice";

interface TalkButtonProps {
  started: boolean;
  voiceState: VoiceState;
  listening: boolean;
  speaking: boolean;
  onTalk: () => void;
}

/**
 * The whole app in one control. A blind student only ever needs this button
 * (or the Space bar): everything else happens by speaking. Its words change
 * with the moment so a screen reader always says what pressing it will do.
 */
export function TalkButton({ started, voiceState, listening, speaking, onTalk }: TalkButtonProps) {
  const mode = !started
    ? "start"
    : listening
      ? "listening"
      : speaking || voiceState === "SPEAKING"
        ? "speaking"
        : voiceState === "PROCESSING"
          ? "thinking"
          : voiceState === "PAUSED"
            ? "paused"
            : "idle";

  const copy = {
    start: { label: "Start", hint: "Tap or press Space to begin" },
    idle: { label: "Tap to talk", hint: "or press Space" },
    listening: { label: "Listening…", hint: "Speak now · tap to stop" },
    speaking: { label: "Speaking…", hint: "Tap to interrupt and talk" },
    thinking: { label: "Thinking…", hint: "One moment" },
    paused: { label: "Paused", hint: "Tap to resume" },
  }[mode];

  const Icon =
    mode === "listening"
      ? Square
      : mode === "speaking"
        ? Volume2
        : mode === "thinking"
          ? Loader2
          : mode === "paused"
            ? Pause
            : Mic;

  const tone =
    mode === "listening"
      ? "bg-[var(--sv-listen)] sv-ring-listen"
      : mode === "speaking"
        ? "bg-[var(--sv-speak)] sv-ring-speak"
        : "bg-[var(--sv-accent)]";

  return (
    <button
      type="button"
      onClick={onTalk}
      aria-pressed={mode === "listening"}
      className={`sv-talk relative flex aspect-square w-[min(64vw,248px)] flex-col items-center justify-center gap-2 rounded-full text-[var(--sv-on-accent)] shadow-[0_18px_50px_-18px_rgba(0,0,0,0.6)] transition-transform duration-150 active:scale-[0.97] focus:outline-none focus-visible:ring-[6px] focus-visible:ring-[var(--sv-focus)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--sv-bg)] ${tone}`}
    >
      <Icon
        aria-hidden="true"
        className={`h-12 w-12 ${mode === "thinking" ? "animate-spin" : ""}`}
        strokeWidth={2.25}
      />
      <span className="text-2xl font-extrabold tracking-tight">{copy.label}</span>
      <span className="max-w-[80%] text-center text-sm font-semibold opacity-80">{copy.hint}</span>
    </button>
  );
}
