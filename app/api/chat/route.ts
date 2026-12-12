import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient as createServerClient } from "@/utils/supabase/server";
import { routeAction } from "@/lib/services/ai/action-router";
import { callNvidiaChat, ChatMessage, FITNESS_TOOLS } from "@/lib/services/ai/nvidia";

interface ExecutedActionRecord {
  tool: string;
  input: Record<string, unknown>;
  result: unknown;
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("Authorization");
    const configuredApiKey = process.env.FITNESS_API_KEY;

    let supabase;
    let userId: string | null = null;

    // 1. Check for valid Bearer API Key (for external GPT Actions / API clients)
    if (authHeader && authHeader.startsWith("Bearer ") && configuredApiKey) {
      const token = authHeader.replace("Bearer ", "").trim();
      if (token === configuredApiKey && process.env.FITNESS_DEFAULT_USER_ID) {
        supabase = createAdminClient();
        userId = process.env.FITNESS_DEFAULT_USER_ID;
      }
    }

    // 2. Check for authenticated cookie session (for browser users)
    if (!userId) {
      const serverSupabase = await createServerClient();
      const {
        data: { user },
      } = await serverSupabase.auth.getUser();

      if (user) {
        supabase = serverSupabase;
        userId = user.id;
      }
    }

    // 3. Strict authentication enforcement — reject unauthenticated requests
    if (!supabase || !userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized — please sign in to use the AI Coach." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const incomingMessages: ChatMessage[] = body.messages || [];

    if (incomingMessages.length === 0) {
      return NextResponse.json(
        { success: false, error: "No messages provided." },
        { status: 400 }
      );
    }

    // 1. First Call: Send messages with tool definitions
    const completion = await callNvidiaChat({
      messages: incomingMessages,
      tools: FITNESS_TOOLS,
      temperature: 0.2,
      max_tokens: 1024,
    });

    const choice = completion.choices?.[0];
    const assistantMessage = choice?.message;

    if (!assistantMessage) {
      throw new Error("No response returned from NVIDIA model.");
    }

    const executedActions: ExecutedActionRecord[] = [];
    const conversationHistory: ChatMessage[] = [
      ...incomingMessages,
      {
        role: "assistant",
        content: assistantMessage.content,
        tool_calls: assistantMessage.tool_calls,
        reasoning_content: assistantMessage.reasoning_content,
      },
    ];

    // 2. Check if the model requested tool calls
    if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
      for (const toolCall of assistantMessage.tool_calls) {
        const functionName = toolCall.function.name;
        let functionArgs: Record<string, unknown> = {};

        try {
          functionArgs =
            typeof toolCall.function.arguments === "string"
              ? JSON.parse(toolCall.function.arguments)
              : (toolCall.function.arguments as Record<string, unknown>);
        } catch {
          functionArgs = {};
        }

        // Execute action through our validated action router
        const actionPayload = {
          action: functionName,
          ...functionArgs,
        };

        const result = await routeAction(supabase, userId, actionPayload);
        executedActions.push({
          tool: functionName,
          input: functionArgs,
          result,
        });

        // Append tool result message for roundtrip completion
        conversationHistory.push({
          role: "tool",
          tool_call_id: toolCall.id,
          name: functionName,
          content: JSON.stringify(result),
        });
      }

      // 3. Second Call: Feed tool execution results back to model for final conversational reply
      const followUpCompletion = await callNvidiaChat({
        messages: conversationHistory,
        temperature: 0.3,
        max_tokens: 512,
      });

      const finalReply = followUpCompletion.choices?.[0]?.message?.content || "";

      return NextResponse.json({
        success: true,
        reply: finalReply,
        executed_actions: executedActions,
        reasoning: assistantMessage.reasoning_content || null,
      });
    }

    // No tool calls needed (pure conversation/coaching query)
    return NextResponse.json({
      success: true,
      reply: assistantMessage.content || "I'm ready to log your workout, diet, or weight!",
      executed_actions: [],
      reasoning: assistantMessage.reasoning_content || null,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to process chat.";
    return NextResponse.json({ success: false, error: errorMsg }, { status: 500 });
  }
}
