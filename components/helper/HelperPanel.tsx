"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, HelpCircle, RotateCcw, Send, Square, Undo2 } from "lucide-react";
import type { SessionState, StructuredAction, TranscriptEntry } from "@/types/shikshavoice";
import { TriangleLab } from "@/components/geometry/TriangleLab";
import { GraphLab } from "@/components/graphs/GraphLab";
import { ASSESSMENT_QUESTIONS, getQuestionPrompt } from "@/lessons/assessments";

interface HelperPanelProps {
  session: SessionState;
  transcripts: TranscriptEntry[];
  onAction: (action: StructuredAction) => void;
  onSubmitText: (text: string) => void;
  onStop: () => void;
  onStopSound: () => void;
}

const OPEN_KEY = "shikshavoice_helper_open";
const isHindi = (t: string) => /[ऀ-ॿ]/.test(t);

const chip =
  "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--sv-line)] bg-[var(--sv-surface)] px-4 text-sm font-semibold text-[var(--sv-text)] hover:border-[var(--sv-accent)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sv-focus)] disabled:opacity-40";

/**
 * Everything that is not the conversation: typing instead of speaking, the
 * diagram, quiz buttons and the full transcript. Collapsed by default, so the
 * page stays one big button and the captions; remembered per device.
 */
export function HelperPanel({
  session,
  transcripts,
  onAction,
  onSubmitText,
  onStop,
  onStopSound,
}: HelperPanelProps) {
  const [open, setOpen] = useState(false);
  const [command, setCommand] = useState("");

  useEffect(() => {
    try {
      setOpen(window.localStorage.getItem(OPEN_KEY) === "1");
    } catch {
      // Storage unavailable: stay collapsed
    }
  }, []);

  const onToggle = (e: React.SyntheticEvent<HTMLDetailsElement>) => {
    const next = e.currentTarget.open;
    setOpen(next);
    try {
      window.localStorage.setItem(OPEN_KEY, next ? "1" : "0");
    } catch {
      // Ignore
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = command.trim();
    if (!t) return;
    onSubmitText(t);
    setCommand("");
  };

  const q = session.assessmentProgress.active
    ? ASSESSMENT_QUESTIONS.find((x) => x.id === session.assessmentProgress.currentQuestionId)
    : undefined;

  return (
    <details
      open={open}
      onToggle={onToggle}
      className="sv-helper w-full rounded-2xl border border-[var(--sv-line)] bg-[var(--sv-surface)]"
    >
      <summary className="flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-2xl px-5 text-base font-bold text-[var(--sv-text)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sv-focus)]">
        Screen and typing tools
        <ChevronDown aria-hidden="true" className={`h-5 w-5 transition ${open ? "rotate-180" : ""}`} />
      </summary>

      <div className="flex flex-col gap-6 px-5 pb-6 pt-2">
        <form onSubmit={submit} className="flex gap-2">
          <label htmlFor="typed-command" className="sr-only">
            Type a command instead of speaking
          </label>
          <input
            id="typed-command"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="Type a command, e.g. Take me to point B"
            className="min-h-[48px] w-full rounded-xl border border-[var(--sv-line)] bg-[var(--sv-bg)] px-4 text-base text-[var(--sv-text)] placeholder:text-[var(--sv-muted)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sv-focus)]"
          />
          <button type="submit" className={chip}>
            <Send aria-hidden="true" className="h-4 w-4" />
            Send
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip} onClick={() => onAction({ action: "REPEAT" })}>
            <RotateCcw aria-hidden="true" className="h-4 w-4" /> Repeat
          </button>
          <button
            type="button"
            className={chip}
            disabled={session.previousStates.length === 0}
            onClick={() => onAction({ action: "UNDO" })}
          >
            <Undo2 aria-hidden="true" className="h-4 w-4" /> Undo
          </button>
          <button type="button" className={chip} onClick={() => onAction({ action: "HELP" })}>
            <HelpCircle aria-hidden="true" className="h-4 w-4" /> Help
          </button>
          <button type="button" className={chip} onClick={onStop}>
            <Square aria-hidden="true" className="h-4 w-4" /> Stop
          </button>
        </div>

        <nav aria-label="Lesson" className="flex flex-wrap gap-2">
          {(["geometry", "graph"] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-current={session.lesson === l ? "page" : undefined}
              onClick={() => onAction({ action: "SELECT_LESSON", lesson: l })}
              className={`${chip} ${session.lesson === l ? "!border-[var(--sv-accent)] !bg-[var(--sv-accent)] !text-[var(--sv-on-accent)]" : ""}`}
            >
              {l === "geometry" ? "Triangles" : "Linear graphs"}
            </button>
          ))}
        </nav>

        {session.lesson === "geometry" && (
          <TriangleLab
            triangle={session.triangle}
            cursor={session.cursor}
            highContrast={session.accessibility.highContrast}
            onAction={onAction}
          />
        )}
        {session.lesson === "graph" && (
          <GraphLab
            graph={session.graph}
            highContrast={session.accessibility.highContrast}
            onAction={onAction}
            onStopSound={onStopSound}
          />
        )}

        {q && (
          <section aria-labelledby="quiz-heading" className="flex flex-col gap-3 rounded-xl border border-[var(--sv-line)] p-4">
            <h2 id="quiz-heading" className="text-base font-bold text-[var(--sv-text)]">
              Practice question · attempted {session.assessmentProgress.attemptedIds.length}, first-try correct{" "}
              {session.assessmentProgress.correctFirstAttemptIds.length}
            </h2>
            <p lang={session.responseLanguage === "hi" ? "hi" : undefined} className="text-lg text-[var(--sv-text)]">
              {getQuestionPrompt(q, session.responseLanguage)}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={chip} onClick={() => onAction({ action: "REQUEST_HINT" })}>
                Get hint
              </button>
              <button type="button" className={chip} onClick={() => onAction({ action: "REVEAL_ANSWER" })}>
                Show answer
              </button>
              <button
                type="button"
                className={chip}
                onClick={() => onAction({ action: "SESSION_CONTROL", control: "next_question" })}
              >
                Next question
              </button>
            </div>
          </section>
        )}

        {session.accessibility.showTranscript && (
          <section aria-labelledby="transcript-heading" className="flex flex-col gap-2">
            <h2 id="transcript-heading" className="text-base font-bold text-[var(--sv-text)]">
              Conversation so far
            </h2>
            {transcripts.length === 0 ? (
              <p className="text-sm text-[var(--sv-muted)]">Nothing yet.</p>
            ) : (
              <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
                {transcripts.map((t) => (
                  <li key={t.id} className="text-sm leading-relaxed text-[var(--sv-text)]">
                    <span className="mr-2 font-bold text-[var(--sv-accent)]">
                      {t.speaker === "student" ? "You:" : "ShikshaVoice:"}
                    </span>
                    <span lang={isHindi(t.text) ? "hi" : undefined}>{t.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <p className="text-sm text-[var(--sv-muted)]">
          Keyboard: Space or Enter = talk · Esc = stop · Alt+R repeat · Alt+U undo · Alt+H help
        </p>
      </div>
    </details>
  );
}
