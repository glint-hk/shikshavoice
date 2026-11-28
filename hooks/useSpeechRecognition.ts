"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ResponseLanguage } from "@/types/shikshavoice";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  length: number;
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type SpeechRecognitionErrorKind =
  | "not-allowed"
  | "audio-capture"
  | "no-speech"
  | "network"
  | "aborted"
  | "unsupported"
  | "unknown";

export interface RecognitionOutcome {
  transcript: string;
  alternatives: string[];
  confidence?: number;
}

export function useSpeechRecognition(options: {
  language: ResponseLanguage;
  onResult: (outcome: RecognitionOutcome) => void;
  onError: (kind: SpeechRecognitionErrorKind, message: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
}) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    setSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
  }, []);

  const clearTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    clearTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
  }, [clearTimer]);

  const abortListening = useCallback(() => {
    clearTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
    setListening(false);
  }, [clearTimer]);

  const startListening = useCallback(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      optionsRef.current.onError(
        "unsupported",
        "Browser speech recognition is unavailable here. Please use Chrome or Edge, or use the keyboard command box below."
      );
      return;
    }

    // Prevent simultaneous recognition sessions
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }

    const rec = new Ctor();
    rec.lang = optionsRef.current.language === "hi" ? "hi-IN" : "en-IN";
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 5;

    let handledResultOrError = false;

    rec.onstart = () => {
      setListening(true);
      optionsRef.current.onStart?.();
      clearTimer();
      // Bounded listening window (12 seconds)
      timeoutRef.current = window.setTimeout(() => {
        try {
          rec.stop();
        } catch {
          // Ignore
        }
      }, 12000);
    };

    rec.onresult = (event) => {
      handledResultOrError = true;
      clearTimer();
      const firstResult = event.results[0];
      if (!firstResult || firstResult.length === 0) {
        optionsRef.current.onError(
          "no-speech",
          "I couldn't hear that clearly. Please try speaking again."
        );
        return;
      }
      const alternatives: string[] = [];
      for (let i = 0; i < firstResult.length; i++) {
        const alt = firstResult[i];
        if (alt?.transcript) alternatives.push(alt.transcript.trim());
      }
      const primary = alternatives[0] ?? "";
      const confidence = firstResult[0]?.confidence;
      optionsRef.current.onResult({
        transcript: primary,
        alternatives,
        confidence,
      });
    };

    rec.onerror = (event) => {
      handledResultOrError = true;
      clearTimer();
      setListening(false);
      recognitionRef.current = null;

      const err = event.error;
      if (err === "not-allowed" || err === "service-not-allowed") {
        optionsRef.current.onError(
          "not-allowed",
          "Microphone permission was denied. Please allow microphone access in your browser settings and press Retry, or use the keyboard command input."
        );
      } else if (err === "audio-capture") {
        optionsRef.current.onError(
          "audio-capture",
          "No microphone was detected. Please connect a microphone or use the keyboard command input."
        );
      } else if (err === "no-speech") {
        optionsRef.current.onError(
          "no-speech",
          "No speech was detected. Take your time, or press Start Speaking when ready."
        );
      } else if (err === "network") {
        optionsRef.current.onError(
          "network",
          "Speech recognition requires a network connection in this browser. You can continue using the keyboard command input."
        );
      } else if (err === "aborted") {
        optionsRef.current.onError("aborted", "Listening stopped.");
      } else {
        optionsRef.current.onError(
          "unknown",
          "Could not process voice input. Please try again or type your command."
        );
      }
    };

    rec.onend = () => {
      clearTimer();
      setListening(false);
      recognitionRef.current = null;
      if (!handledResultOrError) {
        optionsRef.current.onEnd?.();
      } else {
        optionsRef.current.onEnd?.();
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      optionsRef.current.onError(
        "unknown",
        "Could not start microphone. Please try again."
      );
    }
  }, [clearTimer]);

  useEffect(() => {
    return () => {
      clearTimer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
      }
    };
  }, [clearTimer]);

  return {
    supported,
    listening,
    startListening,
    stopListening,
    abortListening,
  };
}
