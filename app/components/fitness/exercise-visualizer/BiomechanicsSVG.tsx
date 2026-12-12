"use client";

import React from "react";

export type ExercisePattern =
  | "incline_press"
  | "flat_press"
  | "lateral_raise"
  | "pec_deck"
  | "overhead_press"
  | "lat_pulldown"
  | "row"
  | "bicep_curl"
  | "tricep_pushdown"
  | "squat"
  | "rdl"
  | "calf_raise"
  | "generic";

interface BiomechanicsSVGProps {
  pattern: ExercisePattern;
  isPlaying?: boolean;
  phase?: number; // 0 to 1 scrub position if paused
}

export default function BiomechanicsSVG({
  pattern,
  isPlaying = true,
}: BiomechanicsSVGProps) {
  const animClass = isPlaying ? "biomech-animated" : "biomech-paused";

  switch (pattern) {
    case "incline_press":
      return (
        <svg viewBox="0 0 200 160" className={`biomech-svg ${animClass}`} aria-label="Incline Dumbbell Press Biomechanics">
          {/* Bench at 30 deg incline */}
          <line x1="40" y1="130" x2="140" y2="50" stroke="#444" strokeWidth="6" strokeLinecap="round" />
          <line x1="60" y1="130" x2="60" y2="150" stroke="#333" strokeWidth="4" />
          <line x1="120" y1="70" x2="120" y2="150" stroke="#333" strokeWidth="4" />
          
          {/* Angle Callout */}
          <path d="M70 110 A25 25 0 0 1 85 95" fill="none" stroke="var(--gold)" strokeWidth="1.5" strokeDasharray="2 2" />
          <text x="88" y="105" fill="var(--gold)" fontSize="10" fontFamily="monospace">30°</text>

          {/* Torso lying on bench */}
          <line x1="55" y1="120" x2="125" y2="60" stroke="#777" strokeWidth="10" strokeLinecap="round" />
          {/* Head */}
          <circle cx="132" cy="52" r="9" fill="#888" />

          {/* Animated Arm & Weight Path */}
          <g className="biomech-incline-arm">
            {/* Shoulder to elbow */}
            <line x1="110" y1="75" x2="95" y2="90" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" />
            {/* Elbow to hand */}
            <line x1="95" y1="90" x2="112" y2="68" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
            {/* Dumbbell */}
            <rect x="104" y="60" width="16" height="8" rx="2" fill="var(--gold)" />
          </g>

          {/* Movement Trajectory Arrow */}
          <path d="M98 90 Q 112 55 125 35" fill="none" stroke="rgba(168, 197, 160, 0.5)" strokeWidth="2" strokeDasharray="3 3" />
          <polygon points="125,32 121,39 128,37" fill="var(--accent)" />
          <text x="135" y="38" fill="var(--text-dim)" fontSize="9" fontFamily="sans-serif">Concentric Arc</text>
        </svg>
      );

    case "lateral_raise":
      return (
        <svg viewBox="0 0 200 160" className={`biomech-svg ${animClass}`} aria-label="Lateral Raise Biomechanics">
          {/* Torso & Head */}
          <line x1="100" y1="40" x2="100" y2="120" stroke="#666" strokeWidth="14" strokeLinecap="round" />
          <circle cx="100" cy="22" r="10" fill="#888" />
          {/* Legs */}
          <line x1="94" y1="120" x2="85" y2="155" stroke="#555" strokeWidth="6" strokeLinecap="round" />
          <line x1="106" y1="120" x2="115" y2="155" stroke="#555" strokeWidth="6" strokeLinecap="round" />

          {/* Animated Arms */}
          <g className="biomech-lateral-left">
            <line x1="90" y1="45" x2="50" y2="48" stroke="var(--accent)" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="46" cy="48" r="5" fill="var(--gold)" />
          </g>
          <g className="biomech-lateral-right">
            <line x1="110" y1="45" x2="150" y2="48" stroke="var(--accent)" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="154" cy="48" r="5" fill="var(--gold)" />
          </g>

          {/* Scapular Plane Arc Indicator */}
          <path d="M50 100 Q 40 70 50 48" fill="none" stroke="rgba(196, 168, 79, 0.6)" strokeWidth="1.5" strokeDasharray="3 3" />
          <path d="M150 100 Q 160 70 150 48" fill="none" stroke="rgba(196, 168, 79, 0.6)" strokeWidth="1.5" strokeDasharray="3 3" />
          <text x="70" y="145" fill="var(--gold)" fontSize="9" fontFamily="monospace">Scapular Plane (30°)</text>
        </svg>
      );

    case "lat_pulldown":
      return (
        <svg viewBox="0 0 200 160" className={`biomech-svg ${animClass}`} aria-label="Lat Pulldown Biomechanics">
          {/* Machine frame */}
          <line x1="100" y1="10" x2="100" y2="25" stroke="#444" strokeWidth="3" />
          <line x1="50" y1="25" x2="150" y2="25" stroke="#555" strokeWidth="4" strokeLinecap="round" />

          {/* Seated Torso */}
          <line x1="100" y1="65" x2="100" y2="125" stroke="#777" strokeWidth="12" strokeLinecap="round" />
          <circle cx="100" cy="50" r="9" fill="#888" />
          <rect x="70" y="125" width="60" height="8" rx="2" fill="#333" />

          {/* Animated Pulldown Bar & Arms */}
          <g className="biomech-lat-pull">
            <line x1="60" y1="30" x2="140" y2="30" stroke="var(--gold)" strokeWidth="5" strokeLinecap="round" />
            {/* Left arm */}
            <line x1="94" y1="65" x2="68" y2="32" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
            {/* Right arm */}
            <line x1="106" y1="65" x2="132" y2="32" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
          </g>

          {/* Elbow drive arrows */}
          <path d="M68 40 L 74 65" fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="2 2" />
          <path d="M132 40 L 126 65" fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="2 2" />
          <text x="65" y="150" fill="var(--accent)" fontSize="9" fontFamily="sans-serif">Drive Elbows to Ribs</text>
        </svg>
      );

    case "squat":
      return (
        <svg viewBox="0 0 200 160" className={`biomech-svg ${animClass}`} aria-label="Barbell Squat Biomechanics">
          {/* Animated Squatter */}
          <g className="biomech-squat-group">
            {/* Head */}
            <circle cx="100" cy="35" r="8" fill="#888" />
            {/* Barbell across upper back */}
            <line x1="70" y1="42" x2="130" y2="42" stroke="var(--gold)" strokeWidth="6" strokeLinecap="round" />
            <circle cx="70" cy="42" r="6" fill="#c4a84f" />
            <circle cx="130" cy="42" r="6" fill="#c4a84f" />

            {/* Torso */}
            <line x1="100" y1="45" x2="95" y2="85" stroke="#777" strokeWidth="12" strokeLinecap="round" />
            {/* Thigh (Femur) */}
            <line x1="95" y1="85" x2="115" y2="115" stroke="var(--accent)" strokeWidth="7" strokeLinecap="round" />
            {/* Shin (Tibia) */}
            <line x1="115" y1="115" x2="110" y2="150" stroke="#555" strokeWidth="6" strokeLinecap="round" />
          </g>

          {/* Depth / Parallel Line */}
          <line x1="60" y1="115" x2="140" y2="115" stroke="rgba(255,255,255,0.2)" strokeWidth="1" strokeDasharray="3 3" />
          <text x="145" y="118" fill="var(--text-dim)" fontSize="8" fontFamily="monospace">Parallel</text>

          {/* Bar Path Vertical Indicator */}
          <line x1="100" y1="20" x2="100" y2="100" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="2 2" />
          <text x="50" y="152" fill="var(--accent)" fontSize="9" fontFamily="sans-serif">Mid-Foot Vertical Bar Path</text>
        </svg>
      );

    case "rdl":
      return (
        <svg viewBox="0 0 200 160" className={`biomech-svg ${animClass}`} aria-label="Romanian Deadlift Biomechanics">
          {/* Animated Hinge */}
          <g className="biomech-rdl-group">
            {/* Head & Spine */}
            <circle cx="135" cy="55" r="8" fill="#888" />
            <line x1="90" y1="90" x2="130" y2="60" stroke="#777" strokeWidth="10" strokeLinecap="round" />
            {/* Arms hanging holding barbell */}
            <line x1="120" y1="65" x2="115" y2="105" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
            <circle cx="115" cy="105" r="6" fill="var(--gold)" />

            {/* Legs with slight soft knee bend */}
            <line x1="90" y1="90" x2="98" y2="120" stroke="var(--accent)" strokeWidth="7" strokeLinecap="round" />
            <line x1="98" y1="120" x2="95" y2="152" stroke="#555" strokeWidth="6" strokeLinecap="round" />
          </g>

          {/* Hip Hinge Arrow */}
          <path d="M85 85 Q 70 80 65 95" fill="none" stroke="var(--gold)" strokeWidth="2" strokeDasharray="2 2" />
          <polygon points="65,95 62,88 68,90" fill="var(--gold)" />
          <text x="40" y="80" fill="var(--gold)" fontSize="9" fontFamily="monospace">Push Hips Back</text>
          <text x="55" y="152" fill="var(--text-dim)" fontSize="9" fontFamily="sans-serif">Neutral Spine • Deep Hamstring Stretch</text>
        </svg>
      );

    case "bicep_curl":
      return (
        <svg viewBox="0 0 200 160" className={`biomech-svg ${animClass}`} aria-label="Bicep Curl Biomechanics">
          {/* Standing Torso */}
          <line x1="100" y1="40" x2="100" y2="115" stroke="#777" strokeWidth="12" strokeLinecap="round" />
          <circle cx="100" cy="24" r="9" fill="#888" />
          <line x1="95" y1="115" x2="92" y2="152" stroke="#555" strokeWidth="6" strokeLinecap="round" />
          <line x1="105" y1="115" x2="108" y2="152" stroke="#555" strokeWidth="6" strokeLinecap="round" />

          {/* Upper Arm (Pinned at side) */}
          <line x1="100" y1="45" x2="102" y2="80" stroke="#888" strokeWidth="5" strokeLinecap="round" />

          {/* Animated Forearm Flexion Arc */}
          <g className="biomech-curl-arm">
            <line x1="102" y1="80" x2="125" y2="55" stroke="var(--accent)" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="127" cy="53" r="6" fill="var(--gold)" />
          </g>

          {/* Curl Arc */}
          <path d="M110 105 A 25 25 0 0 1 125 55" fill="none" stroke="rgba(168, 197, 160, 0.5)" strokeWidth="1.5" strokeDasharray="2 2" />
          <text x="75" y="150" fill="var(--accent)" fontSize="9" fontFamily="sans-serif">Elbows Pinned • Supinate at Peak</text>
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 200 160" className={`biomech-svg ${animClass}`} aria-label="Exercise Biomechanics Guide">
          {/* Generic Barbell Lift Animation */}
          <line x1="100" y1="45" x2="100" y2="120" stroke="#777" strokeWidth="12" strokeLinecap="round" />
          <circle cx="100" cy="26" r="9" fill="#888" />
          <line x1="94" y1="120" x2="88" y2="152" stroke="#555" strokeWidth="6" strokeLinecap="round" />
          <line x1="106" y1="120" x2="112" y2="152" stroke="#555" strokeWidth="6" strokeLinecap="round" />

          <g className="biomech-generic-lift">
            <line x1="60" y1="80" x2="140" y2="80" stroke="var(--gold)" strokeWidth="6" strokeLinecap="round" />
            <circle cx="60" cy="80" r="7" fill="var(--gold)" />
            <circle cx="140" cy="80" r="7" fill="var(--gold)" />
            <line x1="96" y1="50" x2="80" y2="80" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
            <line x1="104" y1="50" x2="120" y2="80" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
          </g>

          <text x="65" y="150" fill="var(--accent)" fontSize="9" fontFamily="sans-serif">Progressive Overload &amp; Control</text>
        </svg>
      );
  }
}
