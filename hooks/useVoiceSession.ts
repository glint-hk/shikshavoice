"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  PendingConfirmation,
  ResponseLanguage,
  StructuredAction,
  TranscriptEntry,
  VoiceState,
} from "@/types/shikshavoice";
import { useSessionPersistence } from "./useSessionPersistence";
import {
  useSpeechRecognition,
  type RecognitionOutcome,
  type SpeechRecognitionErrorKind,
} from "./useSpeechRecognition";
import { useSpeechSynthesis } from "./useSpeechSynthesis";
import { parseCommandDeterministically } from "@/lib/conversation/commandParser";
import { executeStructuredAction } from "@/lib/state/sessionReducer";
import {
  playErrorCue,
  playGraphSonification,
  playListeningEndCue,
  playListeningStartCue,
  playProcessingCue,
  playReadyCue,
  stopSonification,
  unlockAudio,
} from "@/lib/sonification/audioEngine";
import { sampleGraphForSonification } from "@/lib/mathematics/graphEngine";

export function useVoiceSession() {
  const {
    session,
    setSession,
    hydrated,
    storageWarning,
    resetAllProgress,
  } = useSessionPersistence();

  const [voiceState, setVoiceState] = useState<VoiceState>("READY");
  const [pendingConfirmation, setPendingConfirmation] =
    useState<PendingConfirmation | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Ready. Press Start Learning or activate the microphone."
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [operatingMode, setOperatingMode] = useState<"standard" | "ai-enhanced">(
    "standard"
  );
  const [failedRecognitionCount, setFailedRecognitionCount] = useState(0);

  const lastCommandRef = useRef<{ text: string; time: number }>({
    text: "",
    time: 0,
  });
  const activeRunIdRef = useRef(0);
  const speechGenRef = useRef(0);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const pendingRef = useRef(pendingConfirmation);
  pendingRef.current = pendingConfirmation;
  const voiceStateRef = useRef(voiceState);
  voiceStateRef.current = voiceState;
  const hadRecognitionErrorRef = useRef(false);
  // Tracked separately from voiceState: starting the mic sets voiceState to
  // LISTENING, which must not silently lift a pause.
  const pausedRef = useRef(false);
  // When /api/intent says we're rate limited, stay deterministic until this time
  const aiCooldownUntilRef = useRef(0);
  // Hands-free conversation: after an answer, listen again automatically, but
  // only when the student is talking (not typing or using helper buttons).
  const conversationActiveRef = useRef(false);
  const startListeningRef = useRef<() => void>(() => {});
  const sttSupportedRef = useRef(false);
  const [conversationStarted, setConversationStarted] = useState(false);

  const {
    supported: ttsSupported,
    speaking,
    hindiVoiceAvailable,
    speak,
    stopSpeaking,
  } = useSpeechSynthesis();

  // Fetch /api/health to detect whether optional Gemini AI mode is active
  useEffect(() => {
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.mode === "ai-enhanced") {
          setOperatingMode("ai-enhanced");
        }
      })
      .catch(() => {
        // Stay in standard mode
      });
  }, []);

  const appendTranscript = useCallback(
    (speaker: "student" | "system", text: string, state?: VoiceState) => {
      if (!text.trim()) return;
      setTranscripts((prev) => [
        ...prev.slice(-39),
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          speaker,
          text,
          timestamp: Date.now(),
          state,
        },
      ]);
    },
    []
  );

  const speakResponse = useCallback(
    (
      text: string,
      nextStableState: VoiceState = "READY",
      onAfterSpeech?: () => void,
      opts: { listenAfter?: boolean } = {}
    ) => {
      // Hands-free: once the answer has been spoken, open the mic again so a
      // blind student never has to find the button for every sentence.
      const maybeListenAgain = () => {
        const a11y = sessionRef.current.accessibility;
        if (
          opts.listenAfter === false ||
          onAfterSpeech ||
          !conversationActiveRef.current ||
          !a11y.handsFree ||
          // In screen-reader mode the app is silent; listening right away would
          // record the screen reader reading the answer aloud.
          !a11y.appSpeechEnabled ||
          !sttSupportedRef.current ||
          pausedRef.current ||
          !["READY", "CONFIRMING", "CLARIFYING"].includes(nextStableState)
        ) {
          return;
        }
        // Short echo guard so the tail of the speech isn't recorded
        window.setTimeout(() => {
          if (voiceStateRef.current === "SPEAKING" || voiceStateRef.current === "LISTENING") return;
          startListeningRef.current();
        }, 350);
      };

      if (!text.trim()) {
        setVoiceState(nextStableState);
        onAfterSpeech?.();
        return;
      }
      const myGen = ++speechGenRef.current;
      appendTranscript("system", text, "SPEAKING");
      setStatusMessage(text);

      if (!sessionRef.current.accessibility.appSpeechEnabled) {
        setVoiceState(nextStableState);
        onAfterSpeech?.();
        return;
      }

      setVoiceState("SPEAKING");
      speak(text, {
        language: sessionRef.current.responseLanguage,
        rate: sessionRef.current.accessibility.speechRate,
        enabled: true,
        onEnd: () => {
          // Ignore stale speech-end callbacks if user already started listening or interrupted
          if (speechGenRef.current !== myGen) return;
          if (voiceStateRef.current === "LISTENING") return;
          setVoiceState(nextStableState);
          voiceStateRef.current = nextStableState;
          onAfterSpeech?.();
          maybeListenAgain();
        },
      });
    },
    [
      appendTranscript,
      session.accessibility.appSpeechEnabled,
      session.accessibility.speechRate,
      session.responseLanguage,
      speak,
    ]
  );

  const processInput = useCallback(
    async (outcome: RecognitionOutcome) => {
      const raw = outcome.transcript.trim();
      if (!raw) return;

      // Deduplicate identical commands within 1.5 seconds
      const now = Date.now();
      if (
        raw.toLowerCase() === lastCommandRef.current.text &&
        now - lastCommandRef.current.time < 1500
      ) {
        return;
      }
      lastCommandRef.current = { text: raw.toLowerCase(), time: now };

      const runId = ++activeRunIdRef.current;
      const currentSession = sessionRef.current;
      const currentPending = pendingRef.current;

      setErrorMessage(null);
      setFailedRecognitionCount(0);
      setVoiceState("PROCESSING");
      setStatusMessage(`Processing: "${raw}"`);
      appendTranscript("student", raw);

      const processingTimer = window.setTimeout(() => {
        if (activeRunIdRef.current === runId) {
          playProcessingCue(currentSession.accessibility.audioCuesEnabled);
        }
      }, 900);

      try {
        let action: StructuredAction | null = parseCommandDeterministically(
          raw,
          {
            lesson: currentSession.lesson,
            assessmentActive: currentSession.assessmentProgress.active,
            awaitingReasoning: currentSession.assessmentProgress.awaitingReasoning,
            pendingConfirmation: currentPending,
            alternatives: outcome.alternatives,
          }
        );

        // Enforce PAUSED state guard: only allow resume/continue/help/where_am_i/end_session
        if (pausedRef.current) {
          const allowedWhilePaused =
            action &&
            (action.action === "HELP" ||
              (action.action === "SESSION_CONTROL" &&
                (action.control === "resume" ||
                  action.control === "continue" ||
                  action.control === "where_am_i" ||
                  action.control === "end_session")));
          if (!allowedWhilePaused) {
            window.clearTimeout(processingTimer);
            speakResponse(
              "Session is currently paused. Say Resume to continue.",
              "PAUSED"
            );
            return;
          }
        }

        // Optional AI-enhanced fallback when deterministic parser didn't match
        if (
          !action &&
          operatingMode === "ai-enhanced" &&
          Date.now() >= aiCooldownUntilRef.current
        ) {
          try {
            const res = await fetch("/api/intent", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                transcript: raw,
                lesson: currentSession.lesson,
                language: currentSession.responseLanguage,
                contextSummary: `cursor=${currentSession.cursor}, base=${currentSession.triangle.base}, height=${currentSession.triangle.height}, slope=${currentSession.graph.slope}, intercept=${currentSession.graph.intercept}`,
              }),
            });
            const data = await res.json();
            if (res.status === 429) {
              const wait = Number(data?.retryAfterSeconds) || 60;
              aiCooldownUntilRef.current = Date.now() + wait * 1000;
            }
            if (data?.ok && data.action) {
              action = data.action as StructuredAction;
            }
          } catch {
            // Gracefully fall back to standard mode message
          }
        }

        window.clearTimeout(processingTimer);
        // Reject stale async results
        if (activeRunIdRef.current !== runId) return;

        if (!action) {
          const nextFailCount = failedRecognitionCount + 1;
          setFailedRecognitionCount(nextFailCount);
          const msg =
            nextFailCount >= 2
              ? "I didn't understand that. You can say: Start triangles, Take me to point B, Double the height, Give me a question, or type a command below."
              : "I couldn't match that command. Please try rephrasing, or say Help to hear available commands.";
          speakResponse(msg, "CLARIFYING");
          return;
        }

        const result = executeStructuredAction(
          sessionRef.current,
          pendingRef.current,
          action
        );

        setSession(result.nextState);
        setPendingConfirmation(result.nextPending);
        if (result.sessionControlEffect === "pause") pausedRef.current = true;
        if (
          result.sessionControlEffect === "resume" ||
          result.sessionControlEffect === "end_session"
        ) {
          pausedRef.current = false;
        }

        if (result.sessionControlEffect === "stop") {
          stopSpeaking();
          stopSonification();
          setVoiceState(pausedRef.current ? "PAUSED" : "READY");
          setStatusMessage("Stopped speaking.");
          return;
        }
        if (result.sessionControlEffect === "pause") {
          stopSpeaking();
          stopSonification();
          speakResponse(result.spokenResponse, "PAUSED");
          return;
        }
        if (result.sessionControlEffect === "end_session") {
          stopSpeaking();
          stopSonification();
          speakResponse(result.spokenResponse, "ENDED");
          return;
        }

        const targetState: VoiceState = pausedRef.current
          ? "PAUSED"
          : result.nextPending
          ? result.nextPending.kind === "confirm_modification"
            ? "CONFIRMING"
            : "CLARIFYING"
          : "READY";

        if (result.triggerSonification) {
          const { samples, clippedCount } = sampleGraphForSonification(
            result.nextState.graph
          );
          const firstY = samples[0]?.y ?? 0;
          const lastY = samples[samples.length - 1]?.y ?? 0;
          speakResponse(result.spokenResponse, targetState, () => {
            playGraphSonification(samples, () => {
              const trendWord =
                lastY > firstY
                  ? "increased"
                  : lastY < firstY
                    ? "decreased"
                    : "stayed constant";
              const summary =
                clippedCount > 0
                  ? `Finished playing graph. From x equals negative 5 to positive 5, y ${trendWord} from ${firstY} to ${lastY}. Note: ${clippedCount === 1 ? "1 point was" : `${clippedCount} points were`} outside the audio range.`
                  : `Finished playing graph. From x equals negative 5 to positive 5, y ${trendWord} from ${firstY} to ${lastY}.`;
              speakResponse(summary, "READY");
            });
          });
          return;
        }

        speakResponse(result.spokenResponse, targetState);
      } catch {
        window.clearTimeout(processingTimer);
        if (activeRunIdRef.current !== runId) return;
        playErrorCue(session.accessibility.audioCuesEnabled);
        setVoiceState("ERROR");
        const msg =
          "Something went wrong while processing your request. Your progress is safe.";
        setErrorMessage(msg);
        setStatusMessage(msg);
      }
    },
    [
      appendTranscript,
      failedRecognitionCount,
      operatingMode,
      pendingConfirmation,
      session,
      setSession,
      speakResponse,
      stopSpeaking,
    ]
  );

  const handleRecognitionError = useCallback(
    (kind: SpeechRecognitionErrorKind, message: string) => {
      if (kind === "aborted") return;
      hadRecognitionErrorRef.current = true;
      playErrorCue(sessionRef.current.accessibility.audioCuesEnabled);

      if (kind === "no-speech") {
        // Say it out loud: a blind student can't see that the mic stopped.
        // Hands-free pauses here (no loop of re-listening to an empty room)
        // until the student presses the Talk button again.
        // During a quiz, never reveal the answer or move on.
        conversationActiveRef.current = false;
        const hi = sessionRef.current.responseLanguage === "hi";
        const msg = sessionRef.current.assessmentProgress.active
          ? hi
            ? "कोई जल्दी नहीं। जब उत्तर तैयार हो, बड़ा बटन या स्पेस बार दबाएं।"
            : "Take your time. Press the big button or the space bar when you're ready to answer."
          : hi
            ? "मैं इंतज़ार कर रहा हूँ। बोलने के लिए बड़ा बटन या स्पेस बार दबाएं।"
            : "I'm here when you're ready. Press the big button or the space bar to talk.";
        speakResponse(msg, pausedRef.current ? "PAUSED" : "READY", undefined, {
          listenAfter: false,
        });
        return;
      }

      const nextCount = failedRecognitionCount + 1;
      setFailedRecognitionCount(nextCount);
      setVoiceState("ERROR");
      setErrorMessage(message);
      setStatusMessage("Voice input error. See recovery options.");
      appendTranscript("system", message, "ERROR");

      const recoverySpoken =
        nextCount >= 2
          ? `${message} You can also type a command in the keyboard input box.`
          : message;
      speak(recoverySpoken, {
        language: sessionRef.current.responseLanguage,
        rate: sessionRef.current.accessibility.speechRate,
        enabled: sessionRef.current.accessibility.appSpeechEnabled,
      });
    },
    [
      appendTranscript,
      failedRecognitionCount,
      speak,
      speakResponse,
    ]
  );

  const {
    supported: sttSupported,
    listening,
    startListening,
    stopListening,
    abortListening,
  } = useSpeechRecognition({
    language: session.responseLanguage,
    onResult: processInput,
    onError: handleRecognitionError,
    onStart: () => {
      hadRecognitionErrorRef.current = false;
      setErrorMessage(null);
      setVoiceState("LISTENING");
      setStatusMessage("Listening... Speak now.");
      playListeningStartCue(sessionRef.current.accessibility.audioCuesEnabled);
    },
    onEnd: () => {
      if (!hadRecognitionErrorRef.current) {
        playListeningEndCue(sessionRef.current.accessibility.audioCuesEnabled);
      }
    },
  });
  startListeningRef.current = startListening;
  sttSupportedRef.current = sttSupported;

  /**
   * User-facing Stop (button / Escape). Cancelling speech no longer fires the
   * old utterance's onEnd, so settle the state here instead of leaving it
   * stuck on SPEAKING.
   */
  const stopAllOutput = useCallback(() => {
    speechGenRef.current++;
    stopSpeaking();
    stopSonification();
    if (voiceStateRef.current === "SPEAKING") {
      setVoiceState(pausedRef.current ? "PAUSED" : "READY");
    }
  }, [stopSpeaking]);

  const startLearning = useCallback(() => {
    unlockAudio();
    stopSpeaking();
    stopSonification();
    playReadyCue(session.accessibility.audioCuesEnabled);
    conversationActiveRef.current = true;
    setConversationStarted(true);
    const hi = session.responseLanguage === "hi";
    const lesson = session.lesson;
    // Short on purpose: a blind student has to listen to all of it every time.
    const welcome = lesson
      ? hi
        ? `फिर से स्वागत है। आप ${lesson === "graph" ? "रैखिक ग्राफ" : "त्रिभुज"} पढ़ रहे थे। आगे क्या करना है? मदद के लिए Help कहें।`
        : `Welcome back. You were exploring ${lesson === "graph" ? "linear graphs" : "triangles"}. What would you like to do? Say Help any time.`
      : hi
        ? "शिक्षावॉयस में स्वागत है। शुरू करने के लिए त्रिभुज या ग्राफ कहें। मदद के लिए कभी भी Help कहें।"
        : "Welcome to ShikshaVoice. Say triangles or graphs to begin. Say Help any time to hear what you can do.";
    speakResponse(welcome, "READY");
  }, [
    session.accessibility.audioCuesEnabled,
    session.lesson,
    session.responseLanguage,
    speakResponse,
    stopSpeaking,
  ]);

  const toggleMicrophone = useCallback(() => {
    unlockAudio();
    if (listening) {
      stopListening();
      setVoiceState(pausedRef.current ? "PAUSED" : "READY");
      return;
    }
    // Stop AI speech before listening so AI doesn't hear itself
    speechGenRef.current++;
    stopSpeaking();
    stopSonification();
    startListening();
  }, [listening, startListening, stopListening, stopSpeaking]);

  const interruptAndSpeak = useCallback(() => {
    unlockAudio();
    speechGenRef.current++;
    stopSpeaking();
    stopSonification();
    // 180ms echo guard so tail-end TTS audio doesn't trigger self-recognition
    window.setTimeout(() => {
      startListening();
    }, 180);
  }, [startListening, stopSpeaking]);

  /**
   * The one big Talk button (and Space bar). Its meaning follows the moment:
   * first press starts the conversation with a short welcome; while the app
   * talks, it interrupts and listens; while listening, it stops; when paused,
   * it resumes. Everything else is reachable by just speaking.
   */
  const talk = useCallback(() => {
    unlockAudio();
    if (!conversationStarted) {
      startLearning();
      return;
    }
    if (listening) {
      conversationActiveRef.current = false;
      stopListening();
      setVoiceState(pausedRef.current ? "PAUSED" : "READY");
      return;
    }
    if (pausedRef.current) {
      runDirectActionRef.current({ action: "SESSION_CONTROL", control: "resume" });
      conversationActiveRef.current = true;
      return;
    }
    conversationActiveRef.current = true;
    if (voiceStateRef.current === "SPEAKING" || speaking) {
      interruptAndSpeak();
      return;
    }
    speechGenRef.current++;
    stopSpeaking();
    stopSonification();
    startListening();
  }, [
    conversationStarted,
    interruptAndSpeak,
    listening,
    speaking,
    startLearning,
    startListening,
    stopListening,
    stopSpeaking,
  ]);

  const submitTextCommand = useCallback(
    (text: string) => {
      unlockAudio();
      // Typing means the student isn't talking right now: don't open the mic
      conversationActiveRef.current = false;
      speechGenRef.current++;
      stopSpeaking();
      stopSonification();
      processInput({ transcript: text, alternatives: [text] });
    },
    [processInput, stopSpeaking]
  );

  const runDirectActionRef = useRef<(a: StructuredAction) => void>(() => {});
  const runDirectAction = useCallback(
    (action: StructuredAction) => {
      unlockAudio();
      conversationActiveRef.current = false;
      speechGenRef.current++;
      stopSpeaking();
      stopSonification();
      activeRunIdRef.current++;
      const res = executeStructuredAction(
        sessionRef.current,
        pendingRef.current,
        action
      );
      setSession(res.nextState);
      setPendingConfirmation(res.nextPending);
      if (res.sessionControlEffect === "pause") pausedRef.current = true;
      if (
        res.sessionControlEffect === "resume" ||
        res.sessionControlEffect === "end_session"
      ) {
        pausedRef.current = false;
      }
      if (res.triggerSonification) {
        const { samples, clippedCount } = sampleGraphForSonification(
          res.nextState.graph
        );
        const firstY = samples[0]?.y ?? 0;
        const lastY = samples[samples.length - 1]?.y ?? 0;
        speakResponse(res.spokenResponse, "READY", () => {
          playGraphSonification(samples, () => {
            const trendWord =
              lastY > firstY
                ? "increased"
                : lastY < firstY
                  ? "decreased"
                  : "stayed constant";
            const summary =
              clippedCount > 0
                ? `Finished playing graph. From x equals negative 5 to positive 5, y ${trendWord} from ${firstY} to ${lastY}. Note: ${clippedCount === 1 ? "1 point was" : `${clippedCount} points were`} outside the audio range.`
                : `Finished playing graph. From x equals negative 5 to positive 5, y ${trendWord} from ${firstY} to ${lastY}.`;
            speakResponse(summary, "READY");
          });
        });
      } else {
        speakResponse(
          res.spokenResponse,
          pausedRef.current
            ? "PAUSED"
            : res.nextPending
              ? "CONFIRMING"
              : "READY"
        );
      }
    },
    [setSession, speakResponse, stopSpeaking]
  );
  runDirectActionRef.current = runDirectAction;

  const setLanguage = useCallback(
    (language: ResponseLanguage) => {
      setSession((prev) => ({ ...prev, responseLanguage: language }));
    },
    [setSession]
  );

  const updateAccessibility = useCallback(
    (patch: Partial<typeof session.accessibility>) => {
      setSession((prev) => ({
        ...prev,
        accessibility: { ...prev.accessibility, ...patch },
      }));
    },
    [setSession]
  );

  const resetSession = useCallback(() => {
    abortListening();
    stopSpeaking();
    stopSonification();
    activeRunIdRef.current++;
    pausedRef.current = false;
    setPendingConfirmation(null);
    setErrorMessage(null);
    setTranscripts([]);
    resetAllProgress();
    setVoiceState("READY");
    setStatusMessage("Session reset to defaults.");
  }, [abortListening, resetAllProgress, stopSpeaking]);

  return {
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
    ttsSupported,
    hindiVoiceAvailable,
    listening,
    speaking,
    startLearning,
    talk,
    conversationStarted,
    toggleMicrophone,
    interruptAndSpeak,
    stopSpeaking: stopAllOutput,
    stopSonification,
    submitTextCommand,
    runDirectAction,
    setLanguage,
    updateAccessibility,
    resetSession,
  };
}
