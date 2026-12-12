// ── OpenAI-Compatible Tool Definitions for NVIDIA Nemotron ─────────────

export interface FunctionTool {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, unknown>;
      required?: string[];
    };
  };
}

export const FITNESS_TOOLS: FunctionTool[] = [
  {
    type: "function",
    function: {
      name: "log_set",
      description:
        "Log a completed workout set. Automatically creates an active workout session if none exists. Always capture RIR (Reps in Reserve) whenever provided by the user.",
      parameters: {
        type: "object",
        properties: {
          exercise: {
            type: "string",
            description: "Name of the exercise (e.g., 'Chest Press', 'Incline Dumbbell Press', 'Lat Pulldown', 'Barbell Squat').",
          },
          weight_kg: {
            type: "number",
            description: "Weight lifted in kilograms. Pass null or omit if it was bodyweight only.",
          },
          reps: {
            type: "integer",
            description: "Number of completed repetitions (1 to 500).",
          },
          rir: {
            type: "integer",
            description: "Reps In Reserve (0 to 10). 0 = to failure, 1 = 1 rep left in tank, etc.",
          },
          rpe: {
            type: "number",
            description: "Rating of Perceived Exertion (1 to 10).",
          },
          workout_type: {
            type: "string",
            description: "Split category: 'Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Full Body', 'Cardio'.",
          },
          notes: {
            type: "string",
            description: "Optional notes about form, tempo, drop set, or discomfort.",
          },
          raw_input: {
            type: "string",
            description: "The exact user utterance, e.g. 'Incline bench 60kg 8 reps RIR 2'.",
          },
        },
        required: ["exercise", "reps"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "log_meal",
      description:
        "Log a meal with structured food items and estimated macronutrients. Provide your best reasonable estimation of calories and macros for Indian whole foods.",
      parameters: {
        type: "object",
        properties: {
          meal_type: {
            type: "string",
            enum: ["breakfast", "lunch", "dinner", "snack", "pre_workout", "post_workout"],
            description: "Meal timing or category.",
          },
          raw_input: {
            type: "string",
            description: "The exact phrase spoken or typed by the user, e.g. '3 boiled nendran bananas and 30g whey'.",
          },
          foods: {
            type: "array",
            description: "List of individual food items in the meal with macronutrient breakdown.",
            items: {
              type: "object",
              properties: {
                food_name: {
                  type: "string",
                  description: "Name of the food (e.g., 'Boiled Nendran Banana', 'Whey Protein Scoop', 'Cooked White Rice', 'Mackerel Fry', 'Sambar').",
                },
                quantity: {
                  type: "number",
                  description: "Estimated or specified quantity.",
                },
                unit: {
                  type: "string",
                  description: "Unit of measurement (piece, g, bowl, cup, serving, scoop, ml).",
                },
                calories: {
                  type: "number",
                  description: "Estimated total calories (kcal) for this item.",
                },
                protein_g: {
                  type: "number",
                  description: "Estimated protein in grams.",
                },
                carbs_g: {
                  type: "number",
                  description: "Estimated carbohydrates in grams.",
                },
                fat_g: {
                  type: "number",
                  description: "Estimated fat in grams.",
                },
                fibre_g: {
                  type: "number",
                  description: "Estimated dietary fiber in grams.",
                },
                is_estimated: {
                  type: "boolean",
                  description: "True if macros are estimated by AI, false if provided explicitly by user or label.",
                },
              },
              required: ["food_name", "calories", "protein_g", "carbs_g", "fat_g"],
            },
          },
        },
        required: ["meal_type", "foods"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "log_weight",
      description: "Log today's bodyweight reading.",
      parameters: {
        type: "object",
        properties: {
          value: {
            type: "number",
            description: "Bodyweight in kilograms (e.g. 61.4). Valid range 20 to 350 kg.",
          },
          notes: {
            type: "string",
            description: "Optional context, e.g., 'Morning fasted', 'Post-workout'.",
          },
        },
        required: ["value"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "start_session",
      description: "Explicitly begin a new workout session with a specific split type.",
      parameters: {
        type: "object",
        properties: {
          workout_type: {
            type: "string",
            description: "The workout split type: 'Push', 'Pull', 'Legs', etc.",
          },
          notes: {
            type: "string",
            description: "Optional notes about energy, focus, or session goals.",
          },
        },
        required: ["workout_type"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "end_session",
      description: "Mark the active workout session as complete.",
      parameters: {
        type: "object",
        properties: {
          session_id: {
            type: "string",
            description: "Optional UUID of the session to end. If omitted, ends the currently active session.",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_active_session",
      description: "Retrieve the current active workout session before resuming a workout or resolving ambiguity.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "undo_last_set",
      description: "Undo the most recently logged set in the active session. Use immediately after the athlete identifies an accidental set entry.",
      parameters: { type: "object", properties: { session_id: { type: "string" } } },
    },
  },
  {
    type: "function",
    function: {
      name: "get_workout_summary",
      description: "Retrieve the completed or active workout summary: exercises, sets, volume, reps, RIR, and failures.",
      parameters: { type: "object", properties: { session_id: { type: "string" } }, required: ["session_id"] },
    },
  },
  {
    type: "function",
    function: {
      name: "get_coaching_context",
      description:
        "Retrieve comprehensive training and nutrition context for the user: today's workout sets, total macros, latest bodyweight, 7-day weight trend, and next expected workout in the PPL sequence.",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_daily_brief",
      description: "Retrieve the compact authoritative coaching brief before prescribing training or nutrition. Includes profile targets, recovery flags, remaining macros, training context, and a safe next recommendation.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "update_athlete_profile",
      description: "Save the athlete's coaching goal, macro targets, equipment, dietary preferences, limitations, or timezone. Use verified user-provided values only.",
      parameters: {
        type: "object",
        properties: {
          goal: { type: "string" },
          calorie_target: { type: "integer" },
          protein_target_g: { type: "number" },
          carbs_target_g: { type: "number" },
          fat_target_g: { type: "number" },
          training_days_per_week: { type: "integer" },
          equipment_notes: { type: "string" },
          dietary_preferences: { type: "array", items: { type: "string" } },
          injuries_or_limitations: { type: "string" },
          timezone: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "record_check_in",
      description: "Record today's recovery check-in before deciding training intensity. Capture pain exactly; do not prescribe through pain.",
      parameters: {
        type: "object",
        properties: {
          check_in_date: { type: "string", description: "Local date in YYYY-MM-DD." },
          sleep_hours: { type: "number", description: "Sleep duration, 0-24 hours." },
          energy: { type: "integer", description: "Energy from 1 (very low) to 5 (excellent)." },
          soreness: { type: "integer", description: "Soreness from 1 (none) to 5 (severe)." },
          stress: { type: "integer", description: "Stress from 1 (low) to 5 (high)." },
          pain_notes: { type: "string", description: "Pain or injury details. Never minimize pain." },
          notes: { type: "string" },
        },
        required: ["check_in_date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "log_measurement",
      description: "Log a body measurement such as waist_cm, chest_cm, thigh_cm, or height_cm.",
      parameters: {
        type: "object",
        properties: {
          metric_type: { type: "string", description: "Canonical metric, for example waist_cm." },
          value: { type: "number" },
          notes: { type: "string" },
          measured_at: { type: "string", description: "ISO-8601 timestamp with timezone offset." },
        },
        required: ["metric_type", "value"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_exercise_history",
      description: "Look up previous working sets and progression history for a specific exercise to advise on progressive overload.",
      parameters: {
        type: "object",
        properties: {
          exercise: {
            type: "string",
            description: "Name of the exercise (e.g. 'Incline Dumbbell Press', 'Lat Pulldown').",
          },
          limit: {
            type: "integer",
            description: "Number of past sets to retrieve (default 20).",
          },
        },
        required: ["exercise"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "explain_exercise",
      description: "Display an interactive animated SVG biomechanics guide, target muscle activation map, and form execution cues for any exercise (e.g., 'Incline Dumbbell Press', 'Barbell Squat', 'Romanian Deadlift', 'Pec Deck', 'Lateral Raise', 'Lat Pulldown', 'Bicep Curl', 'Calf Raise').",
      parameters: {
        type: "object",
        properties: {
          exercise: {
            type: "string",
            description: "Name of the exercise to demonstrate.",
          },
          cues: {
            type: "array",
            items: { type: "string" },
            description: "Key form and setup cues for progressive overload.",
          },
        },
        required: ["exercise"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "save_food_item",
      description:
        "Save or update a specific packaged food item, brand, or custom ingredient in the user's master product catalog with exact verified nutrition facts. Use this whenever the user introduces a new product or updates nutritional info per serving.",
      parameters: {
        type: "object",
        properties: {
          name: {
            type: "string",
            description: "Full name of the product or food (e.g., 'MyProtein Impact Whey Vanilla', 'Amul Gold Milk', 'MuscleBlaze Biozyme Whey').",
          },
          brand: {
            type: "string",
            description: "Brand or manufacturer (e.g., 'MyProtein', 'Amul', 'MuscleBlaze').",
          },
          serving_size: {
            type: "number",
            description: "Serving size amount (e.g., 25, 30, 100, 250). Default is 100.",
          },
          serving_unit: {
            type: "string",
            description: "Unit of serving: 'g', 'ml', 'scoop', 'piece', 'cup', 'serving'. Default is 'g'.",
          },
          calories_per_serving: {
            type: "number",
            description: "Calories per single serving in kcal.",
          },
          protein_per_serving: {
            type: "number",
            description: "Protein in grams per single serving.",
          },
          carbs_per_serving: {
            type: "number",
            description: "Carbohydrates in grams per single serving.",
          },
          fat_per_serving: {
            type: "number",
            description: "Fats in grams per single serving.",
          },
          fibre_per_serving: {
            type: "number",
            description: "Dietary fibre in grams per single serving.",
          },
          aliases: {
            type: "array",
            items: { type: "string" },
            description: "Alternative names, nicknames, or common shorthands for this item (e.g., ['whey', 'vanilla whey', 'myprotein']).",
          },
          notes: {
            type: "string",
            description: "Optional notes about purchase source, flavor, or barcode.",
          },
        },
        required: ["name", "calories_per_serving"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_food_items",
      description:
        "Search the user's master product catalog for existing food items, brands, and saved nutrition profiles.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search keyword or food name.",
          },
        },
      },
    },
  },
];
