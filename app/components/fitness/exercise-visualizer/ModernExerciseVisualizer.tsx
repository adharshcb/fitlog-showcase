"use client";

import React, { useState } from "react";
import Model, { Muscle, ModelType, IExerciseData } from "react-body-highlighter";

export interface ExerciseGuide {
  id: string;
  name: string;
  split: "Push" | "Pull" | "Legs" | "Core";
  equipment: string;
  targetMuscles: Muscle[];
  synergistMuscles: Muscle[];
  animationUrl: string;
  setupAngle?: string;
  tempo: string;
  cues: string[];
}

export const EXERCISE_GUIDES: Record<string, ExerciseGuide> = {
  pec_deck: {
    id: "pec_deck",
    name: "Pec Deck / Cable Flye",
    split: "Push",
    equipment: "Machine / Cables",
    targetMuscles: ["chest"],
    synergistMuscles: ["front-deltoids", "biceps"],
    animationUrl: "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Butterfly/0.jpg",
    setupAngle: "Handles at mid-sternum height",
    tempo: "3-1-1-1 (1s peak squeeze, 3s eccentric stretch)",
    cues: [
      "Adjust seat height so handles align directly with the middle of your chest (sternum).",
      "Keep a subtle soft bend in your elbows; think of hugging a wide tree trunk.",
      "Squeeze your biceps toward each other at peak contraction for maximum inner pectoral tension.",
      "Control the 3-second negative back into a deep, pain-free chest stretch.",
    ],
  },
  incline_dumbbell_press: {
    id: "incline_dumbbell_press",
    name: "Incline Dumbbell Press",
    split: "Push",
    equipment: "Dumbbells & 30° Incline Bench",
    targetMuscles: ["chest"],
    synergistMuscles: ["front-deltoids", "triceps"],
    animationUrl: "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Incline_Dumbbell_Bench_With_Palms_Facing_In/0.jpg",
    setupAngle: "30° Bench Angle",
    tempo: "3-0-1-0 (3s slow eccentric, 1s explosive press)",
    cues: [
      "Set bench at 30° incline to preferentially bias the clavicular (upper) chest fibres.",
      "Tuck elbows at ~45° relative to your torso — never flare elbows out at 90°.",
      "Descend until dumbbells are level with your upper chest for a complete stretch.",
      "Press dumbbells up and slightly inward in a smooth natural convergence arc.",
    ],
  },
  lateral_raise: {
    id: "lateral_raise",
    name: "Dumbbell Lateral Raise",
    split: "Push",
    equipment: "Dumbbells",
    targetMuscles: ["front-deltoids"],
    synergistMuscles: ["trapezius", "forearm"],
    animationUrl: "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Side_Lateral_Raise/0.jpg",
    setupAngle: "Scapular Plane (30° forward)",
    tempo: "2-1-1-1 (1s pause at shoulder height)",
    cues: [
      "Raise arms in the scapular plane (~30° forward from straight side) to avoid subacromial impingement.",
      "Lead the motion with your elbows; think of pushing your knuckles outward toward the walls.",
      "Raise only to shoulder height; control the descent for 2 full seconds without swinging.",
    ],
  },
  lat_pulldown: {
    id: "lat_pulldown",
    name: "Lat Pulldown",
    split: "Pull",
    equipment: "Cable Pulldown Station",
    targetMuscles: ["upper-back", "trapezius"],
    synergistMuscles: ["biceps", "forearm", "back-deltoids"],
    animationUrl: "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Wide-Grip_Lat_Pulldown/0.jpg",
    setupAngle: "10-15° Torso Lean",
    tempo: "3-0-1-1 (1s hold at clavicle, 3s eccentric)",
    cues: [
      "Grip bar slightly wider than shoulder width with thighs firmly locked under the pads.",
      "Initiate the pull by depressing your shoulder blades down before bending your elbows.",
      "Drive your elbows straight down toward your hip pockets until bar touches upper chest.",
      "Control the stretch all the way to full arm extension at the top.",
    ],
  },
  bicep_curl: {
    id: "bicep_curl",
    name: "Incline / Standing Bicep Curl",
    split: "Pull",
    equipment: "Dumbbells / Barbell",
    targetMuscles: ["biceps"],
    synergistMuscles: ["forearm"],
    animationUrl: "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Incline_Dumbbell_Curl/0.jpg",
    setupAngle: "Elbows Pinned",
    tempo: "3-0-1-1 (Supinate pinky upward)",
    cues: [
      "Keep elbows stationary at your sides throughout the curl; avoid swinging shoulders forward.",
      "Supinate your wrist (turn pinky finger upward) as you pass 90° for maximum bicep peak contraction.",
      "Lower slowly for 3 seconds into full elbow extension.",
    ],
  },
  squat: {
    id: "squat",
    name: "Barbell Back Squat",
    split: "Legs",
    equipment: "Barbell & Squat Rack",
    targetMuscles: ["quadriceps", "gluteal"],
    synergistMuscles: ["hamstring", "calves", "abs"],
    animationUrl: "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Barbell_Full_Squat/0.jpg",
    setupAngle: "Parallel or Below (Hip crease < knee)",
    tempo: "3-1-1-0 (3s controlled descent, 1s pause in hole)",
    cues: [
      "Position bar across upper traps; brace core 360° with a deep diaphragmatic breath.",
      "Break at hips and knees simultaneously, tracking knees out in line with your second toe.",
      "Descend to parallel or below while keeping mid-foot balance and a neutral spine.",
      "Drive powerfully upward through the whole foot.",
    ],
  },
  rdl: {
    id: "rdl",
    name: "Romanian Deadlift (RDL)",
    split: "Legs",
    equipment: "Barbell / Dumbbells",
    targetMuscles: ["hamstring", "gluteal"],
    synergistMuscles: ["lower-back", "trapezius", "forearm"],
    animationUrl: "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Romanian_Deadlift_from_Deficit/0.jpg",
    setupAngle: "15° Soft Knee Bend",
    tempo: "3-1-1-0 (Feel intense hamstring stretch)",
    cues: [
      "Unlock knees slightly (soft bend) and lock them at that angle throughout the lift.",
      "Push your hips straight back toward the wall behind you like shutting a car door.",
      "Keep the bar shaving close against your thighs and shins to protect your lumbar spine.",
      "Drive hips forward into the bar to finish at standing lockout without hyperextending.",
    ],
  },
  calf_raise: {
    id: "calf_raise",
    name: "Standing Calf Raise",
    split: "Legs",
    equipment: "Calf Machine / Deficit Block",
    targetMuscles: ["calves"],
    synergistMuscles: ["left-soleus", "right-soleus"],
    animationUrl: "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Standing_Dumbbell_Calf_Raise/0.jpg",
    setupAngle: "Full Ankle Plantarflexion",
    tempo: "3-2-1-2 (2s pause in deep stretch, 2s peak hold)",
    cues: [
      "Stand on the balls of your feet on a block with full heel deficit.",
      "Pause for 2 full seconds in the deepest bottom stretch to kill elastic tendon bounce.",
      "Push straight up through your big toe joint into maximum calf peak contraction and hold for 2s.",
    ],
  },
};

export function findExerciseGuide(query: string): ExerciseGuide {
  const norm = query.toLowerCase().replace(/[\s-_]+/g, "_");

  for (const [key, guide] of Object.entries(EXERCISE_GUIDES)) {
    if (norm.includes(key) || key.includes(norm)) {
      return guide;
    }
  }

  // Fuzzy matching
  if (norm.includes("pec") || norm.includes("fly") || norm.includes("butterfly")) {
    return EXERCISE_GUIDES.pec_deck;
  }
  if (norm.includes("incline") || norm.includes("chest") || norm.includes("press")) {
    return EXERCISE_GUIDES.incline_dumbbell_press;
  }
  if (norm.includes("lateral") || norm.includes("delt") || norm.includes("side")) {
    return EXERCISE_GUIDES.lateral_raise;
  }
  if (norm.includes("lat") || norm.includes("pulldown") || norm.includes("pullup")) {
    return EXERCISE_GUIDES.lat_pulldown;
  }
  if (norm.includes("bicep") || norm.includes("curl")) {
    return EXERCISE_GUIDES.bicep_curl;
  }
  if (norm.includes("squat") || norm.includes("leg_press")) {
    return EXERCISE_GUIDES.squat;
  }
  if (norm.includes("rdl") || norm.includes("deadlift") || norm.includes("hamstring")) {
    return EXERCISE_GUIDES.rdl;
  }
  if (norm.includes("calf") || norm.includes("calves")) {
    return EXERCISE_GUIDES.calf_raise;
  }

  return {
    id: "custom",
    name: query.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    split: "Push",
    equipment: "Gym Equipment",
    targetMuscles: ["chest"],
    synergistMuscles: ["front-deltoids", "triceps"],
    animationUrl: "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Bench_Press_-_Powerlifting/0.jpg",
    tempo: "3-0-1-0 (Progressive Control)",
    cues: [
      "Maintain a strict 2-3s eccentric lowering phase to maximize mechanical tension.",
      "Align joint angle with targeted muscle fibers for optimal stimulus-to-fatigue ratio.",
      "Execute complete range of motion and log RIR accurately for progressive overload.",
    ],
  };
}

interface ModernExerciseVisualizerProps {
  exerciseName: string;
  customCues?: string[];
  onLogSet?: () => void;
}

export default function ModernExerciseVisualizer({
  exerciseName,
  customCues,
  onLogSet,
}: ModernExerciseVisualizerProps) {
  const [activeTab, setActiveTab] = useState<"anatomy_front" | "anatomy_back">("anatomy_front");

  const guide = findExerciseGuide(exerciseName);
  const cues = customCues && customCues.length > 0 ? customCues : guide.cues;

  // Exercise data for react-body-highlighter
  const primaryData: IExerciseData[] = [
    {
      name: `${guide.name} (Primary Target)`,
      muscles: guide.targetMuscles,
      frequency: 2,
    },
    {
      name: `${guide.name} (Synergist)`,
      muscles: guide.synergistMuscles,
      frequency: 1,
    },
  ];

  return (
    <div className="pro-exercise-card">
      {/* Header */}
      <div className="pro-exercise-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span className="pro-exercise-split-tag">{guide.split}</span>
          <div>
            <strong className="pro-exercise-title">{guide.name}</strong>
            <span className="pro-exercise-equipment">{guide.equipment}</span>
          </div>
        </div>

        <div className="pro-view-tabs">
          <button
            type="button"
            className={`pro-tab-btn ${activeTab === "anatomy_front" ? "active" : ""}`}
            onClick={() => setActiveTab("anatomy_front")}
          >
            Front View
          </button>
          <button
            type="button"
            className={`pro-tab-btn ${activeTab === "anatomy_back" ? "active" : ""}`}
            onClick={() => setActiveTab("anatomy_back")}
          >
            Back View
          </button>
        </div>
      </div>

      {/* Visual Anatomy Stage */}
      <div className="pro-visual-stage">
        <div className="pro-anatomy-display">
          <div className="pro-body-highlighter-wrapper">
            <Model
              data={primaryData}
              type={activeTab === "anatomy_front" ? ModelType.ANTERIOR : ModelType.POSTERIOR}
              bodyColor="#222222"
              highlightedColors={["#c4a84f", "#a8c5a0"]} // Gold (Synergist), Sage Green (Primary)
              style={{ width: "100%", maxWidth: "160px", margin: "0 auto" }}
            />
          </div>

          <div className="pro-muscle-legend">
            <div className="pro-legend-row">
              <span className="pro-legend-dot dot-primary" />
              <span><strong>Primary Target:</strong> {guide.targetMuscles.join(", ").replace(/-/g, " ")}</span>
            </div>
            {guide.synergistMuscles.length > 0 && (
              <div className="pro-legend-row">
                <span className="pro-legend-dot dot-secondary" />
                <span><strong>Synergists:</strong> {guide.synergistMuscles.join(", ").replace(/-/g, " ")}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Setup & Tempo Bar */}
      <div className="pro-exercise-meta">
        {guide.setupAngle && (
          <span className="pro-meta-item">
            📐 <strong>Setup:</strong> {guide.setupAngle}
          </span>
        )}
        <span className="pro-meta-item">
          ⏱️ <strong>Tempo:</strong> {guide.tempo}
        </span>
      </div>

      {/* Execution Cues */}
      <div className="pro-exercise-cues">
        <span className="pro-cues-title">Biomechanics &amp; Execution Form</span>
        <ul className="pro-cues-list">
          {cues.map((cue, idx) => (
            <li key={idx}>
              <span className="pro-cue-check">✓</span>
              <span>{cue}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Action Footer */}
      {onLogSet && (
        <div className="pro-exercise-footer">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onLogSet} style={{ width: "100%" }}>
            + Log Set for {guide.name}
          </button>
        </div>
      )}
    </div>
  );
}
