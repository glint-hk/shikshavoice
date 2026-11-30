"use client";

import React, { useState } from "react";
import { Settings } from "lucide-react";
import { useVoiceSession } from "@/hooks/useVoiceSession";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { TalkButton } from "@/components/voice/TalkButton";
import { ConversationView } from "@/components/voice/ConversationView";
import { HelperPanel } from "@/components/helper/HelperPanel";
import { AccessibilityPanel } from "@/components/accessibility/AccessibilityPanel";

/**
 * ShikshaVoice is a maths tutor you talk to. The screen exists for the
 * student's ears first: one big Talk button (or the Space bar) starts a
 * hands-free conversation, and everything else is said, not clicked.
 * Captions serve low-vision students; the diagram and typing tools sit in a
 * collapsed section for teachers, parents and helpers.
 */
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
    talk,
    conversationStarted,
    stopSpeaking,
    stopSonification,
    submitTextCommand,
    runDirectAction,
    setLanguage,
    updateAccessibility,
    resetSession,
  } = useVoiceSession();

  const [settingsOpen, setSettingsOpen] = useState(false);

  useKeyboardShortcuts({
    onTalk: talk,
    onStop: stopSpeaking,
    onRepeat: () => runDirectAction({ action: "REPEAT" }),
    onUndo: () => runDirectAction({ action: "UNDO" }),
    onHelp: () => runDirectAction({ action: "HELP" }),
  });

  const a11y = session.accessibility;
  const intro =
    "Welcome. Press the big button or the Space bar, then just talk. I’ll keep listening after each answer.";

  return (
    <div
      className={`min-h-screen bg-[var(--sv-bg)] text-[var(--sv-text)] ${a11y.highContrast ? "sv-hc" : ""}`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--sv-accent)] focus:px-4 focus:py-2 focus:text-[var(--sv-on-accent)]"
      >
        Skip to main content
      </a>

      <header className="mx-auto flex w-full max-w-xl items-center justify-between gap-3 px-4 pt-4">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight">ShikshaVoice</h1>
          <p className="text-xs font-semibold text-[var(--sv-muted)]">
            Maths you can talk to
            {operatingMode === "ai-enhanced" ? " · AI assist on" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="header-lang" className="sr-only">
            Language
          </label>
          <select
            id="header-lang"
            value={session.responseLanguage}
            onChange={(e) => setLanguage(e.target.value as "en" | "hi")}
            className="min-h-[44px] rounded-xl border border-[var(--sv-line)] bg-[var(--sv-surface)] px-3 text-sm font-semibold text-[var(--sv-text)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sv-focus)]"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी / Hinglish</option>
          </select>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Accessibility settings"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--sv-line)] bg-[var(--sv-surface)] px-3 text-sm font-semibold text-[var(--sv-text)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sv-focus)]"
          >
            <Settings aria-hidden="true" className="h-4 w-4" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-xl flex-col items-center gap-7 px-4 pb-10 pt-8"
      >
        {storageWarning && (
          <p role="status" className="w-full rounded-xl border border-[var(--sv-speak)] p-3 text-sm">
            {storageWarning}
          </p>
        )}

        <TalkButton
          started={conversationStarted}
          voiceState={voiceState}
          listening={listening}
          speaking={speaking}
          onTalk={talk}
        />

        <ConversationView
          statusMessage={conversationStarted || transcripts.length > 0 ? statusMessage : intro}
          errorMessage={errorMessage}
          pendingConfirmation={pendingConfirmation}
          transcripts={transcripts}
          lesson={hydrated ? session.lesson : null}
          announceStatus={!a11y.appSpeechEnabled}
          largeText={a11y.largeText}
          sttSupported={sttSupported}
          onConfirm={() => runDirectAction({ action: "CONFIRM_ACTION" })}
          onCancel={() => runDirectAction({ action: "CANCEL_ACTION" })}
          onChoose={submitTextCommand}
          onRetry={talk}
        />

        {hydrated && (
          <HelperPanel
            session={session}
            transcripts={transcripts}
            onAction={runDirectAction}
            onSubmitText={submitTextCommand}
            onStop={stopSpeaking}
            onStopSound={stopSonification}
          />
        )}
      </main>

      <AccessibilityPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        language={session.responseLanguage}
        onLanguageChange={setLanguage}
        settings={a11y}
        onUpdateSettings={updateAccessibility}
        onResetProgress={resetSession}
        hindiVoiceAvailable={hindiVoiceAvailable}
      />
    </div>
  );
}
