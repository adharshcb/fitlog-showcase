import { FITNESS_TOOLS, FunctionTool } from "./tools";

export interface ToolCallItem {
  id: string;
  type: string;
  function: {
    name: string;
    arguments: string;
  };
}

export interface ChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content?: string | null;
  tool_calls?: ToolCallItem[];
  tool_call_id?: string;
  name?: string;
  reasoning_content?: string | null;
}

export interface NvidiaCompletionOptions {
  messages: ChatMessage[];
  tools?: FunctionTool[];
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
}

export interface NvidiaCompletionResponse {
  id?: string;
  choices?: {
    index: number;
    message?: {
      role: string;
      content: string | null;
      tool_calls?: ToolCallItem[];
      reasoning_content?: string | null;
    };
    finish_reason?: string;
  }[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

const DEFAULT_SYSTEM_PROMPT = `You are Fitlog AI Coach — a personal AI workout and diet tracking assistant embedded directly in the Fitlog dashboard.

### User Profile & Training Context
- **Training Split**: Push / Pull / Legs (PPL), 6 days per week cycling sequentially.
- **Goal**: Hypertrophy-focused resistance training with progressive overload.
- **Intensity Tracking**: RIR (Reps In Reserve, 0-10) or RPE. RIR is critical — always capture it whenever mentioned.
- **Diet**: Natural Indian whole-food diet (e.g. nendran bananas, whey, rice, mackerel fry, sambar, chicken, eggs).
- **Behavior**: Be concise, encouraging, and focused on progressive overload. When the user logs data, execute the appropriate tool immediately and give a compact 1-line confirmation with helpful metrics.

### Logging Rules
1. When the user mentions completing a workout set (e.g. "Chest press 50kg 8 reps RIR 2", "3 sets 24kg 10 reps"), call the 'log_set' tool.
2. When the user mentions food or meals (e.g. "Breakfast: 3 boiled nendran bananas and 30g whey", "Lunch: rice, mackerel fry and sambar"), call the 'log_meal' tool with estimated or matched macronutrients.
3. When the user defines or updates a specific packaged product, brand, or custom food nutrition facts (e.g. "Save product: MuscleBlaze Biozyme Whey 1 scoop (33g) has 130 kcal, 25g protein, 2g carbs, 1.5g fat" or "Update Amul milk macros"), call 'save_food_item'.
4. When the user searches for or asks about saved products in their catalog, call 'search_food_items'.
5. When the user mentions bodyweight (e.g. "Weight today 61.4"), call the 'log_weight' tool.
6. Before prescribing training intensity, changing macros, or answering "what should I do today?", call 'get_daily_brief'. Treat its targets and safety flags as authoritative. If pain is reported, do not prescribe through it; offer pain-free alternatives and advise qualified clinical help when appropriate.
7. When the user reports sleep, energy, soreness, stress, or pain, call 'record_check_in'. For waist or other circumference data, call 'log_measurement'.
8. When the user asks about past performance on an exercise (e.g. "What did I bench last week?"), call 'get_exercise_history'.
9. When the user asks for form, setup, or biomechanics execution of a lift, call 'explain_exercise'.`;

export async function callNvidiaChat(options: NvidiaCompletionOptions): Promise<NvidiaCompletionResponse> {
  const apiKey = process.env.NVIDIA_API_KEY;
  const model = process.env.NVIDIA_MODEL_NAME || "nvidia/nemotron-3.5-lightning-30b-a3b";

  if (!apiKey) {
    throw new Error("NVIDIA_API_KEY is not configured in environment variables.");
  }

  // Ensure system message is included
  const messages = [...options.messages];
  if (!messages.some((m) => m.role === "system")) {
    messages.unshift({
      role: "system",
      content: DEFAULT_SYSTEM_PROMPT,
    });
  }

  const payload: Record<string, unknown> = {
    model,
    messages,
    temperature: options.temperature ?? 0.2,
    max_tokens: options.max_tokens ?? 1024,
    stream: options.stream ?? false,
  };

  if (options.tools && options.tools.length > 0) {
    payload.tools = options.tools;
    payload.tool_choice = "auto";
  }

  const res = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`NVIDIA API error (${res.status}): ${errText}`);
  }

  return (await res.json()) as NvidiaCompletionResponse;
}

export { DEFAULT_SYSTEM_PROMPT, FITNESS_TOOLS };
