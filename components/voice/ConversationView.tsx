"use client";

import type { LessonType, PendingConfirmation, TranscriptEntry } from "@/types/shikshavoice";

interface ConversationViewProps {
  statusMessage: string;
  errorMessage: string | null;
  pendingConfirmation: PendingConfirmation | null;
  transcripts: TranscriptEntry[];
  lesson: LessonType;
  /** Announce status to screen readers only when the app isn't speaking it. */
  announceStatus: boolean;
  largeText: boolean;
  sttSupported: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onChoose: (value: string) => void;
  onRetry: () => void;
}

const isHindi = (t: string) => /[ऀ-ॿ]/.test(t);

const SUGGESTIONS: Record<"home" | "geometry" | "graph", string[]> = {
  home: ["Start triangles", "Open linear graphs", "Help"],
  geometry: ["Take me to point B", "Double the height", "Give me a question"],
  graph: ["Play the graph", "Change slope to minus three", "What is y when x is 2"],
};

/**
 * Large captions of the current exchange, for low-vision students and anyone
 * sitting beside a blind student. Yes / No appear only when the app is asking.
 */
export function ConversationView({
  statusMessage,
  errorMessage,
  pendingConfirmation,
  transcripts,
  lesson,
  announceStatus,
  largeText,
  sttSupported,
  onConfirm,
  onCancel,
  onChoose,
  onRetry,
}: ConversationViewProps) {
  const lastStudent = [...transcripts].reverse().find((t) => t.speaker === "student");
  const appSize = largeText ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl";
  const youSize = largeText ? "text-xl" : "text-lg";
  const tips = SUGGESTIONS[lesson ?? "home"];

  return (
    <div className="flex w-full flex-col gap-5">
      {lastStudent && (
        <p className={`${youSize} leading-snug text-[var(--sv-muted)]`}>
          <span className="mr-2 font-bold text-[var(--sv-accent)]">You said:</span>
          <span lang={isHindi(lastStudent.text) ? "hi" : undefined}>“{lastStudent.text}”</span>
        </p>
      )}

      <p
        role="status"
        aria-live={announceStatus ? "polite" : "off"}
        lang={isHindi(statusMessage) ? "hi" : undefined}
        className={`${appSize} font-semibold leading-snug text-[var(--sv-text)]`}
      >
        {statusMessage}
      </p>

      {pendingConfirmation && (
        <div role="group" aria-label="Answer the question" className="grid grid-cols-2 gap-3">
          {pendingConfirmation.ambiguousCandidates ? (
            pendingConfirmation.ambiguousCandidates.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChoose(c)}
                className="min-h-[64px] rounded-2xl bg-[var(--sv-accent)] px-4 text-xl font-bold text-[var(--sv-on-accent)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sv-focus)]"
              >
                {c}
              </button>
            ))
          ) : (
            <>
              <button
                type="button"
                onClick={onConfirm}
                className="min-h-[64px] rounded-2xl bg-[var(--sv-accent)] px-4 text-xl font-bold text-[var(--sv-on-accent)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sv-focus)]"
              >
                Yes, apply
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[64px] rounded-2xl border-2 border-[var(--sv-line)] bg-[var(--sv-surface)] px-4 text-xl font-bold text-[var(--sv-text)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sv-focus)]"
              >
                No, cancel
              </button>
            </>
          )}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border-2 border-[var(--sv-listen)] bg-[var(--sv-surface)] p-4 text-lg text-[var(--sv-text)]"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[52px] rounded-xl bg-[var(--sv-accent)] px-4 font-bold text-[var(--sv-on-accent)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sv-focus)]"
          >
            Try again
          </button>
        </div>
      )}

      {!sttSupported && (
        <p className="rounded-xl border border-[var(--sv-line)] p-3 text-base text-[var(--sv-muted)]">
          Voice input needs Chrome or Edge. In this browser, open “Screen and typing tools” below to type commands.
        </p>
      )}

      <p className="text-base text-[var(--sv-muted)]">
        <span className="font-semibold">Try saying: </span>
        {tips.map((t, i) => (
          <span key={t}>
            “{t}”{i < tips.length - 1 ? " · " : ""}
          </span>
        ))}
      </p>
    </div>
  );
}
