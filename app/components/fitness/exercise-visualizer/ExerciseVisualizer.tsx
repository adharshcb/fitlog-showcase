"use client";

import Image from "next/image";
import React, { useState, useEffect } from "react";
import Model, { Muscle, ModelType, IExerciseData } from "react-body-highlighter";

export interface ExerciseMetadata {
  id: string;
  name: string;
  split: "Push" | "Pull" | "Legs" | "Core";
  equipment: string;
  targetMuscles: Muscle[];
  synergistMuscles: Muscle[];
  frames: [string, string]; // [Start / Stretch, Peak / Contraction]
  setupAngle?: string;
  tempo: string;
  cues: string[];
}

export const EXERCISE_DATABASE: Record<string, ExerciseMetadata> = {
  leg_press: {
    id: "leg_press",
    name: "Leg Press (45° Sled Machine)",
    split: "Legs",
    equipment: "45° Sled Leg Press Machine",
    targetMuscles: ["quadriceps", "gluteal"],
    synergistMuscles: ["hamstring", "calves"],
    frames: [
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Leg_Press/0.jpg",
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Leg_Press/1.jpg",
    ],
    setupAngle: "Feet shoulder-width on platform, 90° knee depth",
    tempo: "3-1-1-0 (3s controlled descent, never lock knees at top)",
    cues: [
      "Keep your lower back and glutes pinned firmly to the backrest — never allow your pelvis to curl up (butt-wink).",
      "Lower the sled until your knees reach 90° or slightly deeper without hip lift.",
      "Drive through your mid-foot and heels; stop just short of locking your knees to maintain continuous tension.",
      "Keep knees tracking directly in line with your second toe throughout the movement.",
    ],
  },
  pec_deck: {
    id: "pec_deck",
    name: "Pec Deck / Cable Flye",
    split: "Push",
    equipment: "Pec Fly Machine / Cables",
    targetMuscles: ["chest"],
    synergistMuscles: ["front-deltoids", "biceps"],
    frames: [
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Butterfly/0.jpg",
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Butterfly/1.jpg",
    ],
    setupAngle: "Handles aligned with mid-sternum",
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
    frames: [
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Incline_Dumbbell_Bench_With_Palms_Facing_In/0.jpg",
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Incline_Dumbbell_Bench_With_Palms_Facing_In/1.jpg",
    ],
    setupAngle: "30° Bench Angle",
    tempo: "3-0-1-0 (3s slow eccentric, 1s explosive press)",
    cues: [
      "Set bench at 30° incline to preferentially bias the clavicular (upper) chest fibres.",
      "Tuck elbows at ~45° relative to your torso — never flare elbows out at 90°.",
      "Descend until dumbbells are level with your upper chest for a complete stretch.",
      "Press dumbbells up and slightly inward in a smooth natural convergence arc.",
    ],
  },
  incline_press: {
    id: "incline_press",
    name: "Incline Barbell Bench Press",
    split: "Push",
    equipment: "Barbell & 30° Incline Bench",
    targetMuscles: ["chest"],
    synergistMuscles: ["front-deltoids", "triceps"],
    frames: [
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Barbell_Incline_Bench_Press/0.jpg",
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Barbell_Incline_Bench_Press/1.jpg",
    ],
    setupAngle: "30° Bench Angle",
    tempo: "3-1-1-0",
    cues: [
      "Lower barbell to clavicle/upper chest with locked wrist position.",
      "Maintain active leg drive and arch upper thoracic spine while keeping glutes pinned.",
    ],
  },
  lateral_raise: {
    id: "lateral_raise",
    name: "Dumbbell Lateral Raise",
    split: "Push",
    equipment: "Dumbbells",
    targetMuscles: ["front-deltoids"],
    synergistMuscles: ["trapezius", "forearm"],
    frames: [
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Side_Lateral_Raise/0.jpg",
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Side_Lateral_Raise/1.jpg",
    ],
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
    frames: [
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Wide-Grip_Lat_Pulldown/0.jpg",
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Wide-Grip_Lat_Pulldown/1.jpg",
    ],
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
    frames: [
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Incline_Dumbbell_Curl/0.jpg",
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Incline_Dumbbell_Curl/1.jpg",
    ],
    setupAngle: "Elbows Pinned at Sides",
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
    frames: [
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Barbell_Full_Squat/0.jpg",
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Barbell_Full_Squat/1.jpg",
    ],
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
    frames: [
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Romanian_Deadlift_from_Deficit/0.jpg",
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Romanian_Deadlift_from_Deficit/1.jpg",
    ],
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
    frames: [
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Standing_Dumbbell_Calf_Raise/0.jpg",
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Standing_Dumbbell_Calf_Raise/1.jpg",
    ],
    setupAngle: "Full Ankle Plantarflexion",
    tempo: "3-2-1-2 (2s pause in deep stretch, 2s peak hold)",
    cues: [
      "Stand on the balls of your feet on a block with full heel deficit.",
      "Pause for 2 full seconds in the deepest bottom stretch to kill elastic tendon bounce.",
      "Push straight up through your big toe joint into maximum calf peak contraction and hold for 2s.",
    ],
  },
};

export function lookupExercise(query: string): ExerciseMetadata {
  const norm = query.toLowerCase().replace(/[\s-_]+/g, "_");

  // 1. Precise check
  for (const [key, guide] of Object.entries(EXERCISE_DATABASE)) {
    if (norm === key || norm.includes(key)) {
      return guide;
    }
  }

  // 2. Specific compound checks (BEFORE generic press / fly)
  if (norm.includes("leg_press") || norm.includes("legpress") || (norm.includes("leg") && norm.includes("press"))) {
    return EXERCISE_DATABASE.leg_press;
  }
  if (norm.includes("pec") || norm.includes("fly") || norm.includes("butterfly")) {
    return EXERCISE_DATABASE.pec_deck;
  }
  if (norm.includes("incline") && (norm.includes("bench") || norm.includes("barbell"))) {
    return EXERCISE_DATABASE.incline_press;
  }
  if (norm.includes("incline") || norm.includes("chest") || norm.includes("bench")) {
    return EXERCISE_DATABASE.incline_dumbbell_press;
  }
  if (norm.includes("lateral") || norm.includes("delt") || norm.includes("side_raise")) {
    return EXERCISE_DATABASE.lateral_raise;
  }
  if (norm.includes("lat") || norm.includes("pulldown") || norm.includes("pullup")) {
    return EXERCISE_DATABASE.lat_pulldown;
  }
  if (norm.includes("bicep") || norm.includes("curl")) {
    return EXERCISE_DATABASE.bicep_curl;
  }
  if (norm.includes("squat") || norm.includes("hack_squat")) {
    return EXERCISE_DATABASE.squat;
  }
  if (norm.includes("rdl") || norm.includes("deadlift") || norm.includes("hamstring")) {
    return EXERCISE_DATABASE.rdl;
  }
  if (norm.includes("calf") || norm.includes("calves")) {
    return EXERCISE_DATABASE.calf_raise;
  }

  return {
    id: "custom",
    name: query.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    split: "Push",
    equipment: "Gym Equipment",
    targetMuscles: ["chest"],
    synergistMuscles: ["front-deltoids", "triceps"],
    frames: [
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Barbell_Incline_Bench_Press/0.jpg",
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Barbell_Incline_Bench_Press/1.jpg",
    ],
    tempo: "3-0-1-0 (Progressive Control)",
    cues: [
      "Maintain a strict 2-3s eccentric lowering phase to maximize mechanical tension.",
      "Align joint angle with targeted muscle fibers for optimal stimulus-to-fatigue ratio.",
      "Execute complete range of motion and log RIR accurately for progressive overload.",
    ],
  };
}

interface ExerciseVisualizerProps {
  exerciseName: string;
  customCues?: string[];
  onLogSet?: () => void;
}

export default function ExerciseVisualizer({
  exerciseName,
  customCues,
  onLogSet,
}: ExerciseVisualizerProps) {
  const [viewMode, setViewMode] = useState<"motion" | "anatomy">("motion");
  const [activeSide, setActiveSide] = useState<"front" | "back">("front");
  const [currentFrame, setCurrentFrame] = useState<0 | 1>(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const meta = lookupExercise(exerciseName);
  const cues = customCues && customCues.length > 0 ? customCues : meta.cues;

  // Frame animation loop: alternates smoothly between Stretch (0) and Peak (1)
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setCurrentFrame((prev) => (prev === 0 ? 1 : 0));
    }, 1400);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const modelData: IExerciseData[] = [
    {
      name: `${meta.name} (Primary)`,
      muscles: meta.targetMuscles,
      frequency: 2,
    },
    {
      name: `${meta.name} (Synergist)`,
      muscles: meta.synergistMuscles,
      frequency: 1,
    },
  ];

  return (
    <div className="exercise-visualizer-card">
      {/* Header */}
      <div className="exercise-vis-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span className="exercise-vis-badge">{meta.split}</span>
          <div>
            <strong className="exercise-vis-title">{meta.name}</strong>
            <span className="exercise-vis-subtitle">{meta.equipment}</span>
          </div>
        </div>

        <div className="exercise-vis-tabs">
          <button
            type="button"
            className={`exercise-vis-tab-btn ${viewMode === "motion" ? "active" : ""}`}
            onClick={() => setViewMode("motion")}
          >
            🎬 Animation
          </button>
          <button
            type="button"
            className={`exercise-vis-tab-btn ${viewMode === "anatomy" ? "active" : ""}`}
            onClick={() => setViewMode("anatomy")}
          >
            🧬 Anatomy
          </button>
        </div>
      </div>

      {/* Main Visual Stage */}
      <div className="exercise-vis-canvas" style={{ minHeight: "220px", padding: "12px", background: "#0a0a0a" }}>
        {viewMode === "motion" ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", position: "relative" }}>
            {/* Animated Motion Frame Player */}
            <div style={{ position: "relative", width: "100%", maxWidth: "320px", height: "180px", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "8px", overflow: "hidden", background: "#141414" }}>
              <Image
                fill
                unoptimized
                src={meta.frames[currentFrame]}
                alt={`${meta.name} ${currentFrame === 0 ? "Eccentric Stretch" : "Concentric Peak"}`}
                style={{
                  maxHeight: "100%",
                  maxWidth: "100%",
                  objectFit: "contain",
                  borderRadius: "6px",
                  transition: "opacity 0.25s ease-in-out",
                }}
              />

              {/* Movement Phase Tag */}
              <span
                style={{
                  position: "absolute",
                  top: "8px",
                  left: "8px",
                  fontSize: "10px",
                  fontWeight: 700,
                  fontFamily: "var(--font-mono)",
                  padding: "3px 8px",
                  borderRadius: "4px",
                  background: currentFrame === 0 ? "rgba(196, 168, 79, 0.85)" : "rgba(168, 197, 160, 0.85)",
                  color: "#1a2e18",
                }}
              >
                {currentFrame === 0 ? "Phase 1: Stretch & Descent" : "Phase 2: Peak Contraction"}
              </span>

              {/* Play / Pause Toggle */}
              <button
                type="button"
                className="exercise-vis-play-btn"
                onClick={() => setIsPlaying((prev) => !prev)}
                title={isPlaying ? "Pause animation" : "Play animation"}
              >
                {isPlaying ? "⏸" : "▶"}
              </button>
            </div>
          </div>
        ) : (
          /* Anatomical Body Map with Front / Back Switch */
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", gap: "8px" }}>
            <div style={{ display: "flex", gap: "6px", marginBottom: "4px" }}>
              <button
                type="button"
                className={`exercise-vis-tab-btn ${activeSide === "front" ? "active" : ""}`}
                onClick={() => setActiveSide("front")}
                style={{ fontSize: "10px", padding: "2px 8px" }}
              >
                Anterior (Front)
              </button>
              <button
                type="button"
                className={`exercise-vis-tab-btn ${activeSide === "back" ? "active" : ""}`}
                onClick={() => setActiveSide("back")}
                style={{ fontSize: "10px", padding: "2px 8px" }}
              >
                Posterior (Back)
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "20px", width: "100%" }}>
              <div style={{ width: "110px", display: "flex", justifyContent: "center" }}>
                <Model
                  data={modelData}
                  type={activeSide === "front" ? ModelType.ANTERIOR : ModelType.POSTERIOR}
                  bodyColor="#222222"
                  highlightedColors={["#c4a84f", "#a8c5a0"]} // Gold (Synergists), Sage Green (Primary)
                  style={{ width: "100%", maxWidth: "110px" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxWidth: "180px" }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: "6px", fontSize: "11px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#a8c5a0", marginTop: "3px", flexShrink: 0 }} />
                  <div>
                    <strong style={{ color: "#ffffff", display: "block" }}>Target Muscles</strong>
                    <span style={{ color: "var(--accent)", textTransform: "capitalize" }}>
                      {meta.targetMuscles.join(", ").replace(/-/g, " ")}
                    </span>
                  </div>
                </div>

                {meta.synergistMuscles.length > 0 && (
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "6px", fontSize: "11px" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#c4a84f", marginTop: "3px", flexShrink: 0 }} />
                    <div>
                      <strong style={{ color: "#ffffff", display: "block" }}>Synergists</strong>
                      <span style={{ color: "var(--gold)", textTransform: "capitalize" }}>
                        {meta.synergistMuscles.join(", ").replace(/-/g, " ")}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Setup & Tempo Bar */}
      <div className="exercise-vis-meta-bar">
        {meta.setupAngle && (
          <span className="exercise-meta-pill">
            📐 <strong>Setup:</strong> {meta.setupAngle}
          </span>
        )}
        <span className="exercise-meta-pill">
          ⏱️ <strong>Tempo:</strong> {meta.tempo}
        </span>
      </div>

      {/* Execution Cues */}
      <div className="exercise-vis-cues">
        <span className="exercise-cues-heading">Key Execution Cues</span>
        <ul className="exercise-cues-list">
          {cues.map((cue, idx) => (
            <li key={idx}>
              <span className="cue-dot">✓</span>
              <span>{cue}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Action Footer */}
      {onLogSet && (
        <div className="exercise-vis-footer">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onLogSet} style={{ width: "100%" }}>
            + Log Set for {meta.name}
          </button>
        </div>
      )}
    </div>
  );
}
