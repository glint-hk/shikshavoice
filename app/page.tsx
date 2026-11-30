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

      {/* Accessible Glassmorphic Header */}
      <header className="sticky top-0 z-30 border-b border-forest/10 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3.5">
            <div
              aria-hidden="true"
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-forest to-sage text-white shadow-sm ring-1 ring-forest/20"
            >
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-ink">
                ShikshaVoice
              </h1>
              <p className="text-xs font-semibold tracking-wide text-forest">
                Learning Beyond Sight
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-sage-soft/80 px-3.5 py-1.5 text-xs font-semibold text-forest shadow-sm"
              aria-label={`Operating mode: ${operatingMode === "ai-enhanced" ? "AI Enhanced" : "Standard Deterministic Mode"}`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {operatingMode === "ai-enhanced"
                ? "AI-Enhanced Mode"
                : "Standard Mode · Zero-Key"}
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
              className="min-h-[44px] rounded-xl border border-forest/20 bg-white px-3.5 py-2 text-sm font-semibold text-ink shadow-sm transition hover:border-forest/40 focus:outline-none focus:ring-2 focus:ring-forest"
            >
              <option value="en">English (en-IN)</option>
              <option value="hi">Hindi / Hinglish (hi-IN)</option>
            </select>

            <button
              type="button"
              onClick={() => setA11yOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-forest/20 bg-white px-4 py-2 text-sm font-semibold text-ink shadow-sm transition hover:bg-sage-soft focus:outline-none focus:ring-2 focus:ring-forest"
            >
              <Settings className="h-4 w-4 text-forest" aria-hidden="true" />
              Accessibility
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8"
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
          announceStatus={!session.accessibility.appSpeechEnabled}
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
            className="relative overflow-hidden rounded-3xl border border-black/[0.08] bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_16px_40px_-12px_rgba(22,78,60,0.08)] sm:p-10"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-gradient-to-br from-emerald-500/10 to-forest/5 blur-3xl"
            />
            <div className="relative max-w-2xl">
              <span className="inline-flex items-center rounded-full border border-forest/15 bg-sage-soft px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-forest">
                Inclusive Education · NCERT Classes 9–10
              </span>
              <h2
                id="home-hero-heading"
                className="mt-4 text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-5xl sm:leading-[1.1]"
              >
                Explore mathematics{" "}
                <span className="text-forest">without limits.</span>
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink/75 sm:text-lg">
                Navigate triangles and linear graphs through natural speech using
                a persistent virtual spatial cursor. Speak naturally in English,
                Hindi or Hinglish.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={startLearning}
                  className="inline-flex min-h-[50px] items-center gap-2.5 rounded-full bg-[#111312] px-7 py-3.5 text-base font-bold text-white shadow-md transition hover:bg-forest focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-2"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Start Learning
                </button>
              </div>
            </div>

            <div className="relative mt-9 grid gap-5 sm:grid-cols-2">
              <div className="group flex flex-col justify-between rounded-2xl border border-black/[0.08] bg-[#FAF9F5] p-6 transition duration-200 hover:-translate-y-0.5 hover:border-forest/30 hover:bg-white hover:shadow-md">
                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest text-white shadow-sm"
                    >
                      <Compass className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold tracking-tight text-ink">
                      Geometry Lab
                    </h3>
                  </div>
                  <p className="mb-5 text-sm leading-relaxed text-ink/75">
                    Explore a right-angled triangle vertex by vertex, inspect
                    angles and distances, and modify base or height verbally.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    runDirectAction({
                      action: "SELECT_LESSON",
                      lesson: "geometry",
                    })
                  }
                  className="min-h-[44px] w-fit rounded-full bg-[#111312] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-forest focus:outline-none focus:ring-2 focus:ring-forest"
                >
                  Open Geometry Lab
                </button>
              </div>

              <div className="group flex flex-col justify-between rounded-2xl border border-black/[0.08] bg-[#FAF9F5] p-6 transition duration-200 hover:-translate-y-0.5 hover:border-forest/30 hover:bg-white hover:shadow-md">
                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest text-white shadow-sm"
                    >
                      <LineChart className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold tracking-tight text-ink">
                      Graph Lab
                    </h3>
                  </div>
                  <p className="mb-5 text-sm leading-relaxed text-ink/75">
                    Explore linear equations, intercepts and slopes, and listen to
                    graphs through Web Audio mathematical sonification.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    runDirectAction({
                      action: "SELECT_LESSON",
                      lesson: "graph",
                    })
                  }
                  className="min-h-[44px] w-fit rounded-full bg-[#111312] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-forest focus:outline-none focus:ring-2 focus:ring-forest"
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
            <p
              lang={session.responseLanguage === "hi" ? "hi" : undefined}
              className="mt-2 text-base font-medium text-ink"
            >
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
                onClick={() => runDirectAction({ action: "REVEAL_ANSWER" })}
                className="min-h-[44px] rounded-lg border border-forest/30 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-canvas focus:outline-none focus:ring-2 focus:ring-forest"
              >
                Show Answer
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
            className="rounded-3xl border border-forest/15 bg-white p-5 shadow-sm sm:p-6"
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
              <ul className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {transcripts.map((entry) => (
                  <li
                    key={entry.id}
                    className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      entry.speaker === "student"
                        ? "ml-6 bg-sage-soft/90 text-ink shadow-sm"
                        : "mr-6 border border-forest/10 bg-canvas text-ink"
                    }`}
                  >
                    <span className="mr-2 font-bold text-forest">
                      {entry.speaker === "student" ? "You:" : "ShikshaVoice:"}
                    </span>
                    <span lang={/[ऀ-ॿ]/.test(entry.text) ? "hi" : undefined}>
                      {entry.text}
                    </span>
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
