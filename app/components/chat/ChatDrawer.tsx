"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import VoiceRecorder from "./VoiceRecorder";
import SlashCommandMenu, { SlashCommand, SLASH_COMMANDS } from "./SlashCommandMenu";
import ChatMessageItem, { ChatMessageUI, ExecutedActionItem } from "./ChatMessageItem";
import { useChat } from "@/app/context/ChatContext";

let messageCounter = 0;
function createMessageId(): string {
  messageCounter += 1;
  return `msg_${Date.now()}_${messageCounter}_${Math.random().toString(36).substring(2, 6)}`;
}

export default function ChatDrawer() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isChatOpen,
    isDocked,
    isMobileChatActive,
    setIsMobileChatActive,
    messages,
    setMessages,
    clearMessages,
  } = useChat();

  const [inputText, setInputText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashIndex, setSlashIndex] = useState(0);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Auto-scroll to bottom
  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  }, []);

  // Handle scroll detection for "scroll to bottom" button
  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 120;
    setShowScrollBottom(!isNearBottom);
  };

  useEffect(() => {
    if ((isChatOpen || isDocked || isMobileChatActive) && pathname !== "/login") {
      scrollToBottom();
      setTimeout(() => textareaRef.current?.focus(), 150);
    }
  }, [isChatOpen, isDocked, isMobileChatActive, scrollToBottom, pathname]);

  // Scroll down whenever messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, scrollToBottom]);

  // Adjust textarea height dynamically
  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      const newHeight = Math.min(textareaRef.current.scrollHeight, 140);
      textareaRef.current.style.height = `${Math.max(42, newHeight)}px`;
    }
  };

  useEffect(() => {
    adjustTextareaHeight();
  }, [inputText]);

  // Hide chatbot completely on login screen and standalone expenses screen
  if (pathname === "/login" || pathname.startsWith("/expenses")) {
    return null;
  }

  // Suggestion prompt chips with clean, standardized labels
  const getDynamicChips = () => {
    const lastAssistantMsg = [...messages].reverse().find((m) => m.role === "assistant");
    const lastActions = lastAssistantMsg?.executedActions || [];

    if (lastActions.some((a) => a.tool === "log_set" || a.tool === "update_set")) {
      const setAction = lastActions.find((a) => a.tool === "log_set");
      const input = setAction?.input;
      const exName = (input?.exercise as string) || "exercise";
      const weight = input?.weight_kg;
      const reps = input?.reps;
      const rir = input?.rir ?? 1;

      return [
        {
          label: `Log Set 2: ${weight ? `${weight}kg ` : ""}${reps ? `${reps} reps ` : ""}(RIR ${rir})`,
          prompt: `${exName} ${weight ? `${weight}kg ` : ""}${reps ? `${reps} reps ` : ""}RIR ${rir}`,
        },
        {
          label: `Show Form Guide for ${exName}`,
          prompt: `Show me the biomechanics and form guide for ${exName}`,
        },
        {
          label: "+ Add 2.5kg for next set",
          prompt: `${exName} ${weight ? `${Number(weight) + 2.5}kg ` : ""}${reps ? `${reps} reps ` : ""}RIR ${rir}`,
        },
        {
          label: "Today's Workout Summary",
          prompt: "Show summary of all sets logged today",
        },
      ];
    }

    if (lastActions.some((a) => a.tool === "log_meal")) {
      return [
        {
          label: "Remaining Macros Today",
          prompt: "How much calories and protein do I have remaining for today?",
        },
        {
          label: "Log Snack",
          prompt: "Snack: 1 scoop whey protein and 1 apple",
        },
        { label: "Recovery Check-in", prompt: "Check-in today: slept 7.5 hours, energy 4/5, soreness 2/5, stress 2/5, no pain" },
      ];
    }

    // Default top prompt chips
    return [
      { label: "Log Working Set", prompt: "Incline dumbbell press 24kg 10 reps RIR 2" },
      { label: "Form: Incline Press", prompt: "Explain biomechanics and form for Incline Dumbbell Press" },
      { label: "Form: RDL", prompt: "Show form guide for Romanian Deadlift" },
      { label: "Log Meal", prompt: "Lunch: 1 bowl rice, mackerel fry, sambar" },
      { label: "Log Weight", prompt: "Weight today 61.4 kg" },
      { label: "Today's Brief", prompt: "What should I do today? Give me my coaching brief." },
    ];
  };

  const dynamicChips = getDynamicChips();

  // Send message handler
  const handleSend = async (textToSend?: string) => {
    const text = (textToSend ?? inputText).trim();
    if (!text || isLoading) return;

    if (text === "/clear" || text === "__CLEAR_CHAT__") {
      clearMessages();
      setInputText("");
      setShowSlashMenu(false);
      return;
    }

    const userMsgId = createMessageId();
    const newMsg: ChatMessageUI = {
      id: userMsgId,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, newMsg]);
    setInputText("");
    setInterimText("");
    setShowSlashMenu(false);
    setIsLoading(true);

    if (textareaRef.current) {
      textareaRef.current.style.height = "42px";
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const chatPayload = messages
        .filter((m) => m.id !== "welcome")
        .concat(newMsg)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: chatPayload }),
        signal: controller.signal,
      });

      if (res.status === 401) {
        router.push("/login");
        throw new Error("Session expired. Redirecting to login…");
      }

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to communicate with AI Coach.");
      }

      const data = await res.json();
      const assistantMsg: ChatMessageUI = {
        id: createMessageId(),
        role: "assistant",
        content: data.reply || "Done! Stored in your tracking log.",
        executedActions: (data.executed_actions as ExecutedActionItem[]) || [],
        reasoning: data.reasoning || null,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        return; // User intentionally stopped response generation
      }
      const errorText = err instanceof Error ? err.message : "Error communicating with AI.";
      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId(),
          role: "assistant",
          content: `⚠️ ${errorText}`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
  };

  // Keyboard navigation for slash commands & textarea
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (showSlashMenu) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSlashIndex((prev) => (prev + 1) % SLASH_COMMANDS.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSlashIndex((prev) => (prev - 1 + SLASH_COMMANDS.length) % SLASH_COMMANDS.length);
        return;
      }
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        const cmd = SLASH_COMMANDS[slashIndex % SLASH_COMMANDS.length];
        if (cmd) {
          handleSelectSlashCommand(cmd);
        }
        return;
      }
      if (e.key === "Escape") {
        setShowSlashMenu(false);
        return;
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setInputText(val);

    if (val.startsWith("/")) {
      setShowSlashMenu(true);
    } else {
      setShowSlashMenu(false);
    }
  };

  const handleSelectSlashCommand = (cmd: SlashCommand) => {
    setShowSlashMenu(false);
    if (cmd.key === "clear") {
      clearMessages();
      setInputText("");
      return;
    }
    setInputText(cmd.template);
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const handleVoiceTranscript = (transcript: string) => {
    setInputText(transcript);
    setTimeout(() => {
      textareaRef.current?.focus();
      adjustTextareaHeight();
    }, 10);
  };

  const handleEditPrompt = (content: string) => {
    setInputText(content);
    setTimeout(() => {
      textareaRef.current?.focus();
      adjustTextareaHeight();
    }, 50);
  };

  const handleNewChat = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setInputText("");
    setInterimText("");
    setIsListening(false);
    setShowSlashMenu(false);
    clearMessages();
    setTimeout(() => {
      textareaRef.current?.focus();
      adjustTextareaHeight();
    }, 50);
  };

  const renderChatContent = (isMobileScreen: boolean = false) => (
    <div className={`standard-chat-pane ${isDocked ? "standard-chat-docked" : ""}`}>
      {/* ── Standardized Header ── */}
      <div className="standard-chat-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "nowrap" }}>
          {isMobileScreen && (
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={() => setIsMobileChatActive(false)}
              title="Back to Dashboard"
              style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "30px", height: "30px", padding: 0 }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          )}

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div className="standard-avatar">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span className="standard-header-title">Fitlog AI Coach</span>
                <span className="badge badge-lime" style={{ fontSize: "9px", padding: "1px 5px" }}>
                  ONLINE
                </span>
              </div>
              <span className="standard-header-subtitle">Hypertrophy &amp; Biomechanics</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={handleNewChat}
            title="Start New Conversation"
            style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "30px", height: "30px", padding: 0 }}
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>

          {isMobileScreen && (
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => setIsMobileChatActive(false)}
              title="Close Assistant"
              style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "30px", height: "30px", padding: 0 }}
            >
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* ── Standard Prompt Chips Strip ── */}
      <div className="standard-chips-strip">
        {dynamicChips.map((chip, idx) => (
          <button
            key={idx}
            type="button"
            className="standard-chip-btn"
            onClick={() => handleSend(chip.prompt)}
            disabled={isLoading}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* ── Messages Scroll Area ── */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="standard-messages-scroll"
      >
        {messages.map((m) => (
          <ChatMessageItem
            key={m.id}
            message={m}
            onEditPrompt={handleEditPrompt}
            onRetry={handleSend}
          />
        ))}

        {isLoading && (
          <div className="standard-message-row standard-msg-assistant">
            <div className="standard-message-body">
              <div className="standard-loading-row">
                <div className="standard-pulse-dots">
                  <span className="dot" />
                  <span className="dot" />
                  <span className="dot" />
                </div>
                <span style={{ fontSize: "12px", color: "var(--text-dim)", fontWeight: 500 }}>
                  Thinking &amp; analyzing biomechanics…
                </span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Scroll to Bottom Button */}
      {showScrollBottom && (
        <button
          type="button"
          onClick={() => scrollToBottom("smooth")}
          className="standard-scroll-down-btn"
          title="Scroll to latest messages"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="4" x2="12" y2="20" />
            <polyline points="19 13 12 20 5 13" />
          </svg>
        </button>
      )}

      {/* ── Live Interim Speech Banner ── */}
      {isListening && (
        <div className="standard-interim-box">
          <span className="interim-pulse-dot" />
          <span className="interim-text">
            {interimText || "Listening… speak workout sets, meals, or ask for exercise form guides."}
          </span>
        </div>
      )}

      {/* ── Standard Composer Input & Voice Bar ── */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="standard-composer-bar"
      >
        {/* Slash Command Palette Dropdown */}
        {showSlashMenu && (
          <SlashCommandMenu
            filterText={inputText}
            selectedIndex={slashIndex}
            onSelect={handleSelectSlashCommand}
            onClose={() => setShowSlashMenu(false)}
          />
        )}

        <VoiceRecorder
          onTranscript={handleVoiceTranscript}
          onInterim={setInterimText}
          onListeningChange={setIsListening}
          disabled={isLoading}
        />

        <div className={`standard-composer-input-wrap ${isListening ? "listening-active" : ""}`}>
          <textarea
            ref={textareaRef}
            value={inputText}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={
              isListening
                ? "🎙️ Listening… speak sets or meals"
                : "Ask AI Coach, type / for commands, or log sets & meals..."
            }
            disabled={isLoading}
            rows={1}
            className="standard-composer-textarea"
          />
          {isListening && (
            <span className="voice-pulse-recording-dot" title="Listening active" />
          )}
        </div>

        {isLoading ? (
          <button
            type="button"
            onClick={handleStopGeneration}
            className="standard-stop-btn"
            title="Stop response generation"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
              <rect x="5" y="5" width="14" height="14" rx="2.5" />
            </svg>
          </button>
        ) : (
          <button
            type="submit"
            disabled={!inputText.trim() && !interimText}
            className="standard-send-btn"
            title="Send message"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ width: "15px", height: "15px" }}>
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        )}
      </form>
    </div>
  );

  if (pathname === "/login") {
    return null;
  }

  if (isMobileChatActive) {
    return (
      <div className="mobile-chat-fullscreen-view">
        {renderChatContent(true)}
      </div>
    );
  }

  return (
    <aside className="chat-docked-wrapper">
      {renderChatContent(false)}
    </aside>
  );
}
