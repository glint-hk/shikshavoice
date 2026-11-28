"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ResponseLanguage } from "@/types/shikshavoice";

export function useSpeechSynthesis() {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [hindiVoiceAvailable, setHindiVoiceAvailable] = useState(true);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    setSupported(true);

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      voicesRef.current = voices;
      if (voices.length > 0) {
        setHindiVoiceAvailable(
          voices.some((v) => v.lang.toLowerCase().startsWith("hi"))
        );
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (
      text: string,
      opts: {
        language: ResponseLanguage;
        rate: number;
        enabled: boolean;
        onEnd?: () => void;
      }
    ) => {
      if (
        !opts.enabled ||
        !text.trim() ||
        typeof window === "undefined" ||
        !("speechSynthesis" in window)
      ) {
        opts.onEnd?.();
        return;
      }

      // Prevent overlapping speech synthesis responses
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = opts.rate;

      const voices = voicesRef.current;
      if (opts.language === "hi") {
        const hiVoice = voices.find((v) =>
          v.lang.toLowerCase().startsWith("hi")
        );
        if (hiVoice) {
          utterance.voice = hiVoice;
          utterance.lang = hiVoice.lang;
        } else {
          utterance.lang = "en-IN";
        }
      } else {
        const enInVoice =
          voices.find((v) => v.lang.toLowerCase() === "en-in") ??
          voices.find((v) => v.lang.toLowerCase().startsWith("en"));
        if (enInVoice) {
          utterance.voice = enInVoice;
          utterance.lang = enInVoice.lang;
        } else {
          utterance.lang = "en-IN";
        }
      }

      let settled = false;
      const watchdog = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          setSpeaking(false);
          opts.onEnd?.();
        }
      }, Math.max(8000, text.length * 120));

      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(watchdog);
        setSpeaking(false);
        opts.onEnd?.();
      };
      utterance.onerror = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(watchdog);
        setSpeaking(false);
        opts.onEnd?.();
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        setSpeaking(false);
        opts.onEnd?.();
      }
    },
    []
  );

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    supported,
    speaking,
    hindiVoiceAvailable,
    speak,
    stopSpeaking,
  };
}
