"use client";

import React, { useState } from "react";
import {
  BookOpen,
  Compass,
  LineChart,
  Play,
  Settings,
  Sparkles,
} from "lucide-react";
import { useVoiceSession } from "@/hooks/useVoiceSession";
import { TriangleLab } from "@/components/geometry/TriangleLab";
import { GraphLab } from "@/components/graphs/GraphLab";
import { VoiceControlBar } from "@/components/voice/VoiceControlBar";
import { AccessibilityPanel } from "@/components/accessibility/AccessibilityPanel";
import { ASSESSMENT_QUESTIONS, getQuestionPrompt } from "@/lessons/assessments";

export default function HomePage() {
  const {
    hydrated,
    session,
    voiceState,
    pendingConfirmation,
    transcripts,
    statusMessage,
    errorMessage,
    storageWarning,
    operatingMode,
    sttSupported,
    hindiVoiceAvailable,
    listening,
    speaking,
    startLearning,
    toggleMicrophone,
    interruptAndSpeak,
    stopSpeaking,
    stopSonification,
    submitTextCommand,
    runDirectAction,
    setLanguage,
    updateAccessibility,
    resetSession,
  } = useVoiceSession();

  const [a11yOpen, setA11yOpen] = useState(false);

  const activeQuestion = session.assessmentProgress.active
    ? ASSESSMENT_QUESTIONS.find(
        (q) => q.id === session.assessmentProgress.currentQuestionId
      ) ?? null
    : null;

  const rootClasses = [
    "min-h-screen bg-canvas text-ink",
    session.accessibility.highContrast ? "high-contrast" : "",
    session.accessibility.largeText ? "text-lg" : "text-base",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClasses}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-forest focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      {/* Accessible Header */}
      <header className="border-b border-forest/15 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest text-white"
            >
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-ink">
                ShikshaVoice
              </h1>
              <p className="text-xs font-medium text-forest">
                Learning Beyond Sight
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-sage-soft px-3 py-1.5 text-xs font-semibold text-forest"
              aria-label={`Operating mode: ${operatingMode === "ai-enhanced" ? "AI Enhanced" : "Standard Deterministic Mode"}`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {operatingMode === "ai-enhanced"
                ? "AI-Enhanced Mode"
                : "Standard Mode (Zero-Key)"}
            </span>

            <label htmlFor="header-lang" className="sr-only">
              Select language
            </label>
            <select
              id="header-lang"
              value={session.responseLanguage}
              onChange={(e) =>
                setLanguage(e.target.value as "en" | "hi")
              }
              className="min-h-[44px] rounded-xl border border-forest/25 bg-canvas px-3 py-2 text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-forest"
            >
              <option value="en">English (en-IN)</option>
              <option value="hi">Hindi / Hinglish (hi-IN)</option>
            </select>

            <button
              type="button"
              onClick={() => setA11yOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-forest/25 bg-white px-3.5 py-2 text-sm font-semibold text-ink hover:bg-sage-soft focus:outline-none focus:ring-2 focus:ring-forest"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              Accessibility
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-6xl space-y-6 px-4 py-6"
      >
        {storageWarning && (
          <div
            role="status"
            className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            {storageWarning}
          </div>
        )}

        {/* Voice & Keyboard Command Bar */}
        <VoiceControlBar
          voiceState={voiceState}
          statusMessage={statusMessage}
          errorMessage={errorMessage}
          pendingConfirmation={pendingConfirmation}
          sttSupported={sttSupported}
          listening={listening}
          speaking={speaking}
          canUndo={session.previousStates.length > 0}
          onToggleMic={toggleMicrophone}
          onInterruptAndSpeak={interruptAndSpeak}
          onStopSpeaking={stopSpeaking}
          onSubmitText={submitTextCommand}
          onAction={runDirectAction}
        />

        {/* Onboarding / Home Screen */}
        {(!hydrated || session.lesson === null) && (
          <section
            aria-labelledby="home-hero-heading"
            className="rounded-2xl border border-forest/20 bg-white p-6 shadow-sm"
          >
            <div className="max-w-2xl">
              <h2
                id="home-hero-heading"
                className="text-2xl font-bold text-ink sm:text-3xl"
              >
                Explore mathematics without limits.
              </h2>
              <p className="mt-2 text-base text-ink/80">
                Navigate triangles and linear graphs through natural speech using
                a persistent virtual spatial cursor. Speak naturally in English,
                Hindi or Hinglish.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={startLearning}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-forest px-6 py-3 text-base font-bold text-white hover:bg-forest-dark focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-2"
                >
                  <Play className="h-5 w-5" aria-hidden="true" />
                  Start Learning
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-forest/15 bg-canvas p-5">
                <div className="mb-2 flex items-center gap-2 text-forest">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                  <h3 className="text-lg font-bold text-ink">Geometry Lab</h3>
                </div>
                <p className="mb-4 text-sm text-ink/80">
                  Explore a right-angled triangle vertex by vertex, inspect
                  angles and distances, and modify base or height verbally.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    runDirectAction({
                      action: "SELECT_LESSON",
                      lesson: "geometry",
                    })
                  }
                  className="min-h-[44px] rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-dark focus:outline-none focus:ring-2 focus:ring-forest"
                >
                  Open Geometry Lab
                </button>
              </div>

              <div className="rounded-xl border border-forest/15 bg-canvas p-5">
                <div className="mb-2 flex items-center gap-2 text-forest">
                  <LineChart className="h-5 w-5" aria-hidden="true" />
                  <h3 className="text-lg font-bold text-ink">Graph Lab</h3>
                </div>
                <p className="mb-4 text-sm text-ink/80">
                  Explore linear equations, intercepts and slopes, and listen to
                  graphs through Web Audio mathematical sonification.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    runDirectAction({
                      action: "SELECT_LESSON",
                      lesson: "graph",
                    })
                  }
                  className="min-h-[44px] rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-dark focus:outline-none focus:ring-2 focus:ring-forest"
                >
                  Open Graph Lab
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Active Lesson Switcher */}
        {hydrated && session.lesson !== null && (
          <nav
            aria-label="Lesson switcher"
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  runDirectAction({
                    action: "SELECT_LESSON",
                    lesson: "geometry",
                  })
                }
                aria-current={session.lesson === "geometry" ? "page" : undefined}
                className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-forest ${
                  session.lesson === "geometry"
                    ? "bg-forest text-white"
                    : "border border-forest/25 bg-white text-ink hover:bg-sage-soft"
                }`}
              >
                Geometry Lab
              </button>
              <button
                type="button"
                onClick={() =>
                  runDirectAction({
                    action: "SELECT_LESSON",
                    lesson: "graph",
                  })
                }
                aria-current={session.lesson === "graph" ? "page" : undefined}
                className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-forest ${
                  session.lesson === "graph"
                    ? "bg-forest text-white"
                    : "border border-forest/25 bg-white text-ink hover:bg-sage-soft"
                }`}
              >
                Graph Lab
              </button>
            </div>
          </nav>
        )}

        {/* Geometry Lab */}
        {hydrated && session.lesson === "geometry" && (
          <TriangleLab
            triangle={session.triangle}
            cursor={session.cursor}
            highContrast={session.accessibility.highContrast}
            onAction={runDirectAction}
          />
        )}

        {/* Graph Lab */}
        {hydrated && session.lesson === "graph" && (
          <GraphLab
            graph={session.graph}
            highContrast={session.accessibility.highContrast}
            onAction={runDirectAction}
            onStopSound={stopSonification}
          />
        )}

        {/* Active Assessment Card */}
        {hydrated && activeQuestion && (
          <section
            aria-labelledby="assessment-heading"
            className="rounded-2xl border border-forest/25 bg-sage-soft p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="assessment-heading" className="text-lg font-bold text-ink">
                Practice Assessment ({activeQuestion.difficulty})
              </h2>
              <span className="text-xs font-semibold text-forest">
                Attempted: {session.assessmentProgress.attemptedIds.length} | First-try
                correct: {session.assessmentProgress.correctFirstAttemptIds.length}
              </span>
            </div>
            <p className="mt-2 text-base font-medium text-ink">
              {getQuestionPrompt(activeQuestion, session.responseLanguage)}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => runDirectAction({ action: "REQUEST_HINT" })}
                className="min-h-[44px] rounded-lg border border-forest/30 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-canvas focus:outline-none focus:ring-2 focus:ring-forest"
              >
                Get Hint
              </button>
              <button
                type="button"
                onClick={() =>
                  runDirectAction({
                    action: "SESSION_CONTROL",
                    control: "next_question",
                  })
                }
                className="min-h-[44px] rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-dark focus:outline-none focus:ring-2 focus:ring-forest"
              >
                Next Question
              </button>
            </div>
          </section>
        )}

        {/* Optional Conversation Transcript */}
        {session.accessibility.showTranscript && (
          <section
            aria-labelledby="transcript-heading"
            className="rounded-2xl border border-forest/20 bg-white p-5 shadow-sm"
          >
            <h2
              id="transcript-heading"
              className="mb-3 text-lg font-bold text-ink"
            >
              Conversation Transcript
            </h2>
            {transcripts.length === 0 ? (
              <p className="text-sm text-ink/70">
                No conversation turns yet. Press Start Learning, Start Speaking,
                or type a command above.
              </p>
            ) : (
              <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {transcripts.map((entry) => (
                  <li
                    key={entry.id}
                    className={`rounded-xl px-4 py-2.5 text-sm ${
                      entry.speaker === "student"
                        ? "ml-6 bg-sage-soft text-ink"
                        : "mr-6 border border-forest/15 bg-canvas text-ink"
                    }`}
                  >
                    <span className="mr-2 font-bold text-forest">
                      {entry.speaker === "student" ? "You:" : "ShikshaVoice:"}
                    </span>
                    <span>{entry.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>

      <AccessibilityPanel
        open={a11yOpen}
        onClose={() => setA11yOpen(false)}
        language={session.responseLanguage}
        onLanguageChange={setLanguage}
        settings={session.accessibility}
        onUpdateSettings={updateAccessibility}
        onResetProgress={resetSession}
        hindiVoiceAvailable={hindiVoiceAvailable}
      />
    </div>
  );
}
