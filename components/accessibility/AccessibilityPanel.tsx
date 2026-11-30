"use client";

import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type {
  AccessibilitySettings,
  ResponseLanguage,
} from "@/types/shikshavoice";

interface AccessibilityPanelProps {
  open: boolean;
  onClose: () => void;
  language: ResponseLanguage;
  onLanguageChange: (lang: ResponseLanguage) => void;
  settings: AccessibilitySettings;
  onUpdateSettings: (patch: Partial<AccessibilitySettings>) => void;
  onResetProgress: () => void;
  hindiVoiceAvailable: boolean;
}

export function AccessibilityPanel({
  open,
  onClose,
  language,
  onLanguageChange,
  settings,
  onUpdateSettings,
  onResetProgress,
  hindiVoiceAvailable,
}: AccessibilityPanelProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      prevFocus?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="a11y-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div
        ref={dialogRef}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="a11y-dialog-title" className="text-xl font-bold text-ink">
            Accessibility &amp; Speech Settings
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close accessibility settings"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-forest/20 text-ink hover:bg-sage-soft focus:outline-none focus:ring-2 focus:ring-forest"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div>
            <label
              htmlFor="response-language-select"
              className="mb-1 block font-semibold text-ink"
            >
              Response &amp; Recognition Language
            </label>
            <select
              id="response-language-select"
              value={language}
              onChange={(e) =>
                onLanguageChange(e.target.value as ResponseLanguage)
              }
              className="min-h-[44px] w-full rounded-lg border border-forest/30 bg-canvas px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-forest"
            >
              <option value="en">English (India - en-IN)</option>
              <option value="hi">Hindi / Hinglish (hi-IN)</option>
            </select>
            {language === "hi" && !hindiVoiceAvailable && (
              <p className="mt-1 text-xs text-amber-800">
                No dedicated Hindi TTS voice was detected in this browser.
                Transcripts will still display in Hindi/English and fallback speech
                will be used.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="speech-rate-range"
              className="mb-1 block font-semibold text-ink"
            >
              Speech Rate: {Math.round(settings.speechRate * 100)}%
            </label>
            <input
              id="speech-rate-range"
              type="range"
              min="0.65"
              max="1.5"
              step="0.05"
              value={settings.speechRate}
              onChange={(e) =>
                onUpdateSettings({ speechRate: Number(e.target.value) })
              }
              className="w-full accent-forest"
            />
          </div>

          {[
            {
              key: "appSpeechEnabled" as const,
              label:
                "Enable application spoken responses (disable if using your own screen reader)",
            },
            {
              key: "audioCuesEnabled" as const,
              label: "Enable audible listening & state tones",
            },
            {
              key: "handsFree" as const,
              label: "Hands-free: keep listening after each answer",
            },
            {
              key: "showTranscript" as const,
              label: "Show conversation transcript",
            },
            {
              key: "highContrast" as const,
              label: "High contrast mode",
            },
            {
              key: "largeText" as const,
              label: "Large text mode",
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-forest/15 bg-canvas px-3 py-2"
            >
              <input
                type="checkbox"
                checked={settings[item.key]}
                onChange={(e) =>
                  onUpdateSettings({ [item.key]: e.target.checked })
                }
                className="h-5 w-5 accent-forest"
              />
              <span className="font-medium text-ink">{item.label}</span>
            </label>
          ))}

          <div className="border-t border-forest/15 pt-4">
            {!confirmingReset ? (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="min-h-[44px] w-full rounded-lg border border-red-300 bg-red-50 px-4 py-2 font-semibold text-red-900 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-700"
              >
                Reset Lesson Progress
              </button>
            ) : (
              <div className="rounded-lg border border-red-300 bg-red-50 p-3">
                <p className="mb-2 font-semibold text-red-900">
                  Are you sure you want to reset all lesson progress and undo
                  history?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmingReset(false);
                      onClose();
                    }}
                    className="min-h-[44px] flex-1 rounded-lg bg-red-800 px-3 py-2 font-semibold text-white hover:bg-red-900"
                  >
                    Yes, Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(false)}
                    className="min-h-[44px] flex-1 rounded-lg border border-red-300 bg-white px-3 py-2 font-semibold text-red-900"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
