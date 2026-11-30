"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ResponseLanguage } from "@/types/shikshavoice";

const DEVANAGARI = /[\u0900-\u097F]/;
const MAX_CHUNK = 180;

/**
 * Splits text into sentence-sized chunks. Chrome silently stops long
 * utterances (around 15 s with some voices), which would cut off long
 * descriptions mid-sentence for a student who can't read the screen.
 */
export function splitForSpeech(text: string): string[] {
  const sentences = text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.?!।])\s+/);
  const chunks: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    if (!sentence) continue;
    if (current && (current + " " + sentence).length > MAX_CHUNK) {
      chunks.push(current);
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
    // A single very long sentence: break at commas / spaces
    while (current.length > MAX_CHUNK * 1.5) {
      const cut =
        current.lastIndexOf(", ", MAX_CHUNK) > 40
          ? current.lastIndexOf(", ", MAX_CHUNK) + 1
          : current.lastIndexOf(" ", MAX_CHUNK) > 40
            ? current.lastIndexOf(" ", MAX_CHUNK)
            : MAX_CHUNK;
      chunks.push(current.slice(0, cut).trim());
      current = current.slice(cut).trim();
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

const SYMBOL_WORDS = {
  en: { eq: "equals", plus: "plus", minus: "minus", times: "times", div: "divided by", sq: "squared", cube: "cubed", root: "square root of" },
  hi: { eq: "बराबर", plus: "जमा", minus: "माइनस", times: "गुणा", div: "भाग", sq: "का वर्ग", cube: "का घन", root: "का वर्गमूल" },
};

/**
 * Turns maths symbols into words before they reach the speech engine. Many
 * voices skip "×" and "²" or read "-3" as "dash three", and for a student who
 * can't see the screen the symbols ARE the maths. Display text is unchanged.
 */
export function toSpeakable(text: string): string {
  const w = DEVANAGARI.test(text) ? SYMBOL_WORDS.hi : SYMBOL_WORDS.en;
  return text
    .replace(/√\s*(\d+(?:\.\d+)?)/g, (_, n) => (w === SYMBOL_WORDS.hi ? `${n} ${w.root}` : `${w.root} ${n}`))
    .replace(/²/g, ` ${w.sq}`)
    .replace(/³/g, ` ${w.cube}`)
    .replace(/\s*[×*]\s*/g, ` ${w.times} `)
    .replace(/\s*÷\s*/g, ` ${w.div} `)
    .replace(/\s*=\s*/g, ` ${w.eq} `)
    .replace(/\s+\+\s+/g, ` ${w.plus} `)
    // Binary minus between terms: "2x - 3"
    .replace(/(\w)\s+[-−]\s+(\w)/g, `$1 ${w.minus} $2`)
    // Leading/negative sign: "-3", "(-0.5", "= -2x"
    .replace(/(^|[\s(,])[-−](?=\d|x\b)/g, `$1${w.minus} `)
    .replace(/\s{2,}/g, " ")
    .trim();
}

function pickVoice(
  voices: SpeechSynthesisVoice[],
  hindi: boolean
): SpeechSynthesisVoice | undefined {
  if (hindi) return voices.find((v) => v.lang.toLowerCase().startsWith("hi"));
  return (
    voices.find((v) => v.lang.toLowerCase().replace("_", "-") === "en-in") ??
    voices.find((v) => v.lang.toLowerCase().startsWith("en"))
  );
}

export function useSpeechSynthesis() {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [hindiVoiceAvailable, setHindiVoiceAvailable] = useState(true);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const speakGenRef = useRef(0);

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
    speakGenRef.current++;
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
      const myGen = ++speakGenRef.current;

      const chunks = splitForSpeech(text);
      let index = 0;
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        setSpeaking(false);
        opts.onEnd?.();
      };

      const speakNext = () => {
        // A newer speak() or cancel() superseded this one
        if (speakGenRef.current !== myGen) return;
        if (index >= chunks.length) {
          finish();
          return;
        }
        const chunk = chunks[index++];
        const utterance = new SpeechSynthesisUtterance(toSpeakable(chunk));
        utterance.rate = opts.rate;
        // Pick the voice by the script of this chunk, not the session language:
        // many responses are English even in Hindi mode, and vice versa.
        const wantHindi = DEVANAGARI.test(chunk);
        const voice = pickVoice(voicesRef.current, wantHindi);
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        } else {
          // Let the browser find a matching voice itself
          utterance.lang = wantHindi ? "hi-IN" : "en-IN";
        }

        let settled = false;
        // Normal speech is ~70 ms/char at rate 1; allow generous headroom and
        // scale for slower rates so the watchdog never cuts real speech short.
        const watchdog = window.setTimeout(() => {
          if (settled) return;
          settled = true;
          speakNext();
        }, Math.max(6000, (chunk.length * 150) / Math.max(opts.rate, 0.25)));

        const done = () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(watchdog);
          speakNext();
        };
        utterance.onstart = () => setSpeaking(true);
        utterance.onend = done;
        utterance.onerror = done;

        try {
          window.speechSynthesis.speak(utterance);
        } catch {
          window.clearTimeout(watchdog);
          finish();
        }
      };

      speakNext();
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
