"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { ChatMessageUI } from "@/app/components/chat/ChatMessageItem";

const createWelcomeMessage = (): ChatMessageUI => ({
  id: `welcome_${Date.now()}`,
  role: "assistant",
  content:
    "⚡ **Fitlog AI Coach Active**\n\nI can log your workouts, estimate meal macros, track bodyweight, and provide biomechanical form guides in real time.\n\n• **Workouts**: *\"Incline dumbbell press 24kg 10 reps RIR 2\"*\n• **Nutrition**: *\"Lunch: 200g chicken breast with rice and salad\"*\n• **Bodyweight**: *\"Weight today 78.4 kg\"*\n• **Biomechanics**: *\"Form guide for Romanian Deadlift\"*\n\nTap a suggestion chip below, type `/` for shortcuts, or tap the 🎙️ mic to log with your voice.",
  timestamp: "Online",
});

const DEFAULT_WELCOME_MESSAGE: ChatMessageUI = createWelcomeMessage();

const STORAGE_KEY = "fitlog_chat_history_v1";

interface ChatContextType {
  isChatOpen: boolean;
  setIsChatOpen: React.Dispatch<React.SetStateAction<boolean>>;
  toggleChat: () => void;
  isDocked: boolean;
  setIsDocked: React.Dispatch<React.SetStateAction<boolean>>;
  toggleDock: () => void;
  isMobileChatActive: boolean;
  setIsMobileChatActive: React.Dispatch<React.SetStateAction<boolean>>;
  toggleMobileChat: () => void;
  messages: ChatMessageUI[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessageUI[]>>;
  clearMessages: () => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  // Default isChatOpen to false on mobile, true on desktop
  const [isChatOpen, setIsChatOpen] = useState(() => {
    if (typeof window !== "undefined") {
      return window.innerWidth >= 1100;
    }
    return false; // Default to closed for SSR safety
  });
  const [isDocked, setIsDocked] = useState(false);
  const [isMobileChatActive, setIsMobileChatActive] = useState(false);
  const [messages, setMessages] = useState<ChatMessageUI[]>([DEFAULT_WELCOME_MESSAGE]);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate messages from localStorage on client load
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            queueMicrotask(() => setMessages(parsed));
          }
        }
      } catch {
        // ignore parse error
      }
      queueMicrotask(() => setHydrated(true));
    }
  }, []);

  // Save messages to localStorage on change
  useEffect(() => {
    if (hydrated && typeof window !== "undefined") {
      try {
        // Keep last 40 messages to avoid local storage overflow
        const toSave = messages.slice(-40);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      } catch {
        // ignore storage error
      }
    }
  }, [messages, hydrated]);

  // Window resize handler for layout adaptation
  useEffect(() => {
    if (typeof window !== "undefined") {
      const handleResize = () => {
        const isWide = window.innerWidth >= 1100;
        setIsDocked(isWide);
        // On mobile, ensure chat drawer is closed by default
        if (!isWide) {
          setIsChatOpen(false);
        }
      };
      handleResize(); // Initial check
      window.addEventListener("resize", handleResize);
      return () => window.removeEventListener("resize", handleResize);
    }
  }, []);

  const toggleChat = () => setIsChatOpen((prev) => !prev);
  const toggleDock = () => setIsDocked((prev) => !prev);
  const toggleMobileChat = () => setIsMobileChatActive((prev) => !prev);

  const clearMessages = () => {
    const freshWelcome = createWelcomeMessage();
    setMessages([freshWelcome]);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([freshWelcome]));
      } catch {
        // ignore
      }
    }
  };

  return (
    <ChatContext.Provider
      value={{
        isChatOpen,
        setIsChatOpen,
        toggleChat,
        isDocked,
        setIsDocked,
        toggleDock,
        isMobileChatActive,
        setIsMobileChatActive,
        toggleMobileChat,
        messages,
        setMessages,
        clearMessages,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
}
