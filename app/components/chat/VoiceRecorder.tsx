"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import AudioWaveform from "./AudioWaveform";

interface VoiceRecorderProps {
  onTranscript: (text: string) => void;
  onInterim?: (text: string) => void;
  onListeningChange?: (isListening: boolean) => void;
  disabled?: boolean;
}

// Speech recognition constructor interface
interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: (event: {
    resultIndex: number;
    results: Array<{ isFinal: boolean; 0: { transcript: string } }>;
  }) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

interface IWindowSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export default function VoiceRecorder({
  onTranscript,
  onInterim,
  onListeningChange,
  disabled,
}: VoiceRecorderProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef<{
    start: () => void;
    stop: () => void;
  } | null>(null);

  const accumulatedRef = useRef("");
  const interimRef = useRef("");

  useEffect(() => {
    const win = typeof window !== "undefined" ? (window as unknown as IWindowSpeech) : null;
    const SpeechRecognition = win?.SpeechRecognition || win?.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      const timer = setTimeout(() => setIsSupported(false), 0);
      return () => clearTimeout(timer);
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-IN";

      recognition.onresult = (event: {
        resultIndex: number;
        results: Array<{ isFinal: boolean; 0: { transcript: string } }>;
      }) => {
        let finalChunk = "";
        let interimChunk = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const item = event.results[i];
          if (item.isFinal) {
            finalChunk += item[0].transcript;
          } else {
            interimChunk += item[0].transcript;
          }
        }

        if (finalChunk) {
          accumulatedRef.current = (accumulatedRef.current + " " + finalChunk).trim();
          interimRef.current = "";
          onTranscript(accumulatedRef.current);
        } else if (interimChunk) {
          interimRef.current = interimChunk;
          const liveText = (accumulatedRef.current + " " + interimChunk).trim();
          onTranscript(liveText);
        }

        if (onInterim) {
          onInterim(interimChunk);
        }
      };

      recognition.onerror = () => {
        const fullText = (accumulatedRef.current + " " + interimRef.current).trim();
        if (fullText) onTranscript(fullText);
        setIsListening(false);
        if (onListeningChange) onListeningChange(false);
        if (onInterim) onInterim("");
      };

      recognition.onend = () => {
        const fullText = (accumulatedRef.current + " " + interimRef.current).trim();
        if (fullText) onTranscript(fullText);
        setIsListening(false);
        if (onListeningChange) onListeningChange(false);
        if (onInterim) onInterim("");
      };

      recognitionRef.current = recognition;
    } catch {
      const timer = setTimeout(() => setIsSupported(false), 0);
      return () => clearTimeout(timer);
    }
  }, [onTranscript, onInterim, onListeningChange]);

  const toggleListening = useCallback(() => {
    if (!recognitionRef.current || disabled) return;

    if (isListening) {
      try {
        recognitionRef.current.stop();
      } catch {}
      // Instant 0ms commit of all spoken words into input box
      const fullText = (accumulatedRef.current + " " + interimRef.current).trim();
      if (fullText) {
        onTranscript(fullText);
      }
      setIsListening(false);
      if (onListeningChange) onListeningChange(false);
      if (onInterim) onInterim("");
    } else {
      accumulatedRef.current = "";
      interimRef.current = "";
      try {
        recognitionRef.current.start();
        setIsListening(true);
        if (onListeningChange) onListeningChange(true);
      } catch (err) {
        console.error("Failed to start speech recognition:", err);
      }
    }
  }, [isListening, disabled, onListeningChange, onInterim, onTranscript]);

  if (!isSupported) {
    return null; // Graceful fallback if browser doesn't support Web Speech API
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
      <button
        type="button"
        onClick={toggleListening}
        disabled={disabled}
        title={isListening ? "Listening... Tap to stop & send" : "Tap to speak (hands-free logging)"}
        className={`voice-record-btn ${isListening ? "voice-recording-active" : ""}`}
      >
        {isListening ? (
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
            <rect x="6" y="6" width="12" height="12" rx="2" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ width: "16px", height: "16px" }}
          >
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="22" />
          </svg>
        )}
      </button>

      {/* Audio Waveform Spectrum */}
      <AudioWaveform isListening={isListening} />
    </div>
  );
}
