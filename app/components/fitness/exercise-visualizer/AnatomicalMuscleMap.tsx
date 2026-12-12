"use client";

import React from "react";

export type MuscleGroupKey =
  | "chest_upper"
  | "chest_mid"
  | "delts_front"
  | "delts_side"
  | "delts_rear"
  | "triceps"
  | "biceps"
  | "forearms"
  | "lats"
  | "traps"
  | "rhomboids"
  | "lower_back"
  | "abs"
  | "quads"
  | "hamstrings"
  | "glutes"
  | "calves";

interface AnatomicalMuscleMapProps {
  primaryMuscles?: MuscleGroupKey[];
  secondaryMuscles?: MuscleGroupKey[];
  className?: string;
}

export default function AnatomicalMuscleMap({
  primaryMuscles = [],
  secondaryMuscles = [],
  className = "",
}: AnatomicalMuscleMapProps) {
  const isPrimary = (key: MuscleGroupKey) => primaryMuscles.includes(key);
  const isSecondary = (key: MuscleGroupKey) => secondaryMuscles.includes(key);

  const getFill = (key: MuscleGroupKey) => {
    if (isPrimary(key)) return "#a8c5a0"; // Sage Accent Primary
    if (isSecondary(key)) return "#c4a84f"; // Gold Synergist
    return "rgba(255, 255, 255, 0.08)"; // Inactive neutral
  };

  return (
    <div className={`muscle-map-container ${className}`}>
      {/* Front Body Silhouette */}
      <div className="muscle-map-view">
        <span className="muscle-map-label">Anterior (Front)</span>
        <svg viewBox="0 0 100 170" className="muscle-map-svg" aria-label="Front muscle anatomy map">
          {/* Head & Neck */}
          <circle cx="50" cy="14" r="9" fill="rgba(255,255,255,0.12)" />
          <rect x="47" y="23" width="6" height="7" rx="2" fill="rgba(255,255,255,0.1)" />

          {/* Trapezius Front */}
          <path d="M43 27 L50 25 L57 27 L55 31 L45 31 Z" fill={getFill("traps")} />

          {/* Shoulders (Front & Side Delts) */}
          <path d="M30 33 C30 30 38 28 43 31 L41 42 C36 41 31 38 30 33 Z" fill={getFill("delts_front")} />
          <path d="M70 33 C70 30 62 28 57 31 L59 42 C64 41 69 38 70 33 Z" fill={getFill("delts_front")} />
          <circle cx="28" cy="38" r="4" fill={getFill("delts_side")} />
          <circle cx="72" cy="38" r="4" fill={getFill("delts_side")} />

          {/* Chest (Upper Clavicular) */}
          <path d="M44 32 L50 33 L56 32 L55 38 L45 38 Z" fill={getFill("chest_upper")} />

          {/* Chest (Mid & Sternal) */}
          <path d="M38 39 C38 38 44 38 49 39 L49 48 C44 48 38 45 38 39 Z" fill={getFill("chest_mid")} />
          <path d="M62 39 C62 38 56 38 51 39 L51 48 C56 48 62 45 62 39 Z" fill={getFill("chest_mid")} />

          {/* Biceps */}
          <rect x="25" y="44" width="6" height="14" rx="3" fill={getFill("biceps")} />
          <rect x="69" y="44" width="6" height="14" rx="3" fill={getFill("biceps")} />

          {/* Forearms */}
          <rect x="22" y="60" width="5" height="18" rx="2.5" fill={getFill("forearms")} />
          <rect x="73" y="60" width="5" height="18" rx="2.5" fill={getFill("forearms")} />

          {/* Abs Core */}
          <rect x="44" y="50" width="12" height="22" rx="2" fill={getFill("abs")} />

          {/* Quadriceps */}
          <path d="M38 78 C38 74 48 74 48 78 L46 112 C44 115 39 115 38 112 Z" fill={getFill("quads")} />
          <path d="M62 78 C62 74 52 74 52 78 L54 112 C56 115 61 115 62 112 Z" fill={getFill("quads")} />

          {/* Knees */}
          <circle cx="42" cy="117" r="3" fill="rgba(255,255,255,0.12)" />
          <circle cx="58" cy="117" r="3" fill="rgba(255,255,255,0.12)" />

          {/* Calves (Front Tibialis / Gastrocnemius view) */}
          <rect x="39" y="122" width="6" height="26" rx="3" fill={getFill("calves")} />
          <rect x="55" y="122" width="6" height="26" rx="3" fill={getFill("calves")} />
        </svg>
      </div>

      {/* Posterior (Back) Body Silhouette */}
      <div className="muscle-map-view">
        <span className="muscle-map-label">Posterior (Back)</span>
        <svg viewBox="0 0 100 170" className="muscle-map-svg" aria-label="Back muscle anatomy map">
          {/* Head & Neck */}
          <circle cx="50" cy="14" r="9" fill="rgba(255,255,255,0.12)" />

          {/* Upper Traps */}
          <path d="M42 25 L50 22 L58 25 L50 36 Z" fill={getFill("traps")} />

          {/* Rear Deltoids */}
          <circle cx="31" cy="35" r="4.5" fill={getFill("delts_rear")} />
          <circle cx="69" cy="35" r="4.5" fill={getFill("delts_rear")} />

          {/* Triceps */}
          <rect x="24" y="43" width="6" height="15" rx="3" fill={getFill("triceps")} />
          <rect x="70" y="43" width="6" height="15" rx="3" fill={getFill("triceps")} />

          {/* Lats & Mid Back */}
          <path d="M36 38 L48 38 L46 64 C40 60 36 50 36 38 Z" fill={getFill("lats")} />
          <path d="M64 38 L52 38 L54 64 C60 60 64 50 64 38 Z" fill={getFill("lats")} />
          <path d="M47 38 L53 38 L52 56 L48 56 Z" fill={getFill("rhomboids")} />

          {/* Lower Back / Erector Spinae */}
          <rect x="46" y="58" width="8" height="15" rx="2" fill={getFill("lower_back")} />

          {/* Glutes */}
          <path d="M38 75 C38 72 49 72 49 75 L48 94 C42 94 38 88 38 75 Z" fill={getFill("glutes")} />
          <path d="M62 75 C62 72 51 72 51 75 L52 94 C58 94 62 88 62 75 Z" fill={getFill("glutes")} />

          {/* Hamstrings */}
          <rect x="38" y="96" width="9" height="20" rx="3" fill={getFill("hamstrings")} />
          <rect x="53" y="96" width="9" height="20" rx="3" fill={getFill("hamstrings")} />

          {/* Calves (Gastrocnemius & Soleus) */}
          <path d="M37 122 C37 119 46 119 46 122 L44 148 C41 148 37 140 37 122 Z" fill={getFill("calves")} />
          <path d="M63 122 C63 119 54 119 54 122 L56 148 C59 148 63 140 63 122 Z" fill={getFill("calves")} />
        </svg>
      </div>
    </div>
  );
}
