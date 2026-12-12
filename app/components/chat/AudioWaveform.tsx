"use client";

import React from "react";

interface AudioWaveformProps {
  isListening: boolean;
}

export default function AudioWaveform({ isListening }: AudioWaveformProps) {
  if (!isListening) return null;

  return (
    <div className="audio-waveform-container" aria-label="Listening audio visualizer">
      <span className="wave-bar wave-bar-1" />
      <span className="wave-bar wave-bar-2" />
      <span className="wave-bar wave-bar-3" />
      <span className="wave-bar wave-bar-4" />
      <span className="wave-bar wave-bar-5" />
      <span className="wave-bar wave-bar-6" />
      <span className="wave-bar wave-bar-7" />
      <span className="wave-bar wave-bar-8" />
    </div>
  );
}
