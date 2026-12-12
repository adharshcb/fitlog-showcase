"use client";

import React, { useState } from "react";
import ToolExecutionPill from "./ToolExecutionPill";

export interface ExecutedActionItem {
  tool: string;
  input?: Record<string, unknown>;
  result: { success?: boolean; message?: string; data?: unknown; action?: string };
}

export interface ChatMessageUI {
  id: string;
  role: "user" | "assistant";
  content: string;
  executedActions?: ExecutedActionItem[];
  reasoning?: string | null;
  timestamp: string;
}

interface ChatMessageItemProps {
  message: ChatMessageUI;
  onEditPrompt?: (content: string) => void;
  onRetry?: (content: string) => void;
}

// Lightweight standard markdown parser
function formatMarkdown(text: string) {
  if (!text) return "";

  const parts = text.split(/(```[\s\S]*?```)/g);

  return parts.map((part, pIdx) => {
    if (part.startsWith("```") && part.endsWith("```")) {
      const lines = part.slice(3, -3).trim().split("\n");
      const lang = lines[0].trim();
      const code = lines.slice(lang ? 1 : 0).join("\n");

      return (
        <pre key={pIdx} className="standard-code-block">
          {lang && <span className="standard-code-lang">{lang}</span>}
          <code>{code}</code>
        </pre>
      );
    }

    const paragraphs = part.split(/\n\n+/);

    return paragraphs.map((para, paraIdx) => {
      const rawLines = para.trim().split("\n");

      // Check if it's a markdown table
      const isTable =
        rawLines.length >= 2 &&
        rawLines.some((l) => l.trim().startsWith("|")) &&
        rawLines.some((l) => /^[|\s-:]+$/.test(l.trim()));

      if (isTable) {
        const rows = rawLines
          .map((l) => l.trim())
          .filter((l) => l.startsWith("|") && !/^[|\s-:]+$/.test(l));

        if (rows.length > 0) {
          const headerRow = rows[0].split("|").slice(1, -1).map((c) => c.trim());
          const bodyRows = rows.slice(1).map((r) => r.split("|").slice(1, -1).map((c) => c.trim()));

          return (
            <div key={`${pIdx}-${paraIdx}`} className="standard-table-wrap">
              <table className="standard-markdown-table">
                <thead>
                  <tr>
                    {headerRow.map((col, cIdx) => (
                      <th key={cIdx}>{renderInline(col)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bodyRows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>{renderInline(cell)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
      }

      const isList = rawLines.every((l) => l.trim().startsWith("- ") || l.trim().startsWith("* ") || /^\d+\.\s/.test(l.trim()));

      if (isList) {
        return (
          <ul key={`${pIdx}-${paraIdx}`} className="standard-markdown-list">
            {rawLines.map((l, lIdx) => {
              const cleaned = l.replace(/^[-*]\s+|\d+\.\s+/, "");
              return <li key={lIdx}>{renderInline(cleaned)}</li>;
            })}
          </ul>
        );
      }

      return (
        <p key={`${pIdx}-${paraIdx}`} className="standard-markdown-p">
          {rawLines.map((l, lIdx) => (
            <React.Fragment key={lIdx}>
              {renderInline(l)}
              {lIdx < rawLines.length - 1 && <br />}
            </React.Fragment>
          ))}
        </p>
      );
    });
  });
}

function renderInline(text: string): React.ReactNode {
  // First split by <br> or <br/> tags
  const brParts = text.split(/<br\s*\/?>/gi);
  if (brParts.length > 1) {
    return brParts.map((sub, sIdx) => (
      <React.Fragment key={sIdx}>
        {renderInline(sub)}
        {sIdx < brParts.length - 1 && <br />}
      </React.Fragment>
    ));
  }

  const tokens = text.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);

  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**")) {
      return <strong key={idx} className="standard-markdown-strong">{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith("*") && token.endsWith("*") && !token.startsWith("**")) {
      return <em key={idx} className="standard-markdown-em">{token.slice(1, -1)}</em>;
    }
    if (token.startsWith("`") && token.endsWith("`")) {
      return <code key={idx} className="standard-inline-code">{token.slice(1, -1)}</code>;
    }
    return token;
  });
}

export default function ChatMessageItem({
  message,
  onEditPrompt,
  onRetry,
}: ChatMessageItemProps) {
  const [copied, setCopied] = useState(false);
  const [showReasoning, setShowReasoning] = useState(false);

  const isUser = message.role === "user";

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={`standard-message-row ${isUser ? "standard-msg-user" : "standard-msg-assistant"}`}
      id={`msg-${message.id}`}
    >
      <div className="standard-message-body">
        {/* Assistant Avatar & Header */}
        {!isUser && (
          <div className="standard-assistant-header">
            <div className="standard-avatar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: "13px", height: "13px" }}>
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
            </div>
            <span className="standard-assistant-name">Fitlog AI Coach</span>
          </div>
        )}

        {/* Collapsible Reasoning Disclosure */}
        {!isUser && message.reasoning && (
          <div className="standard-reasoning-wrap">
            <button
              type="button"
              className="standard-reasoning-btn"
              onClick={() => setShowReasoning((prev) => !prev)}
            >
              <span>Agentic Reasoning Trace</span>
              <span style={{ fontSize: "9px" }}>{showReasoning ? "▲" : "▼"}</span>
            </button>
            {showReasoning && (
              <div className="standard-reasoning-content">
                {message.reasoning}
              </div>
            )}
          </div>
        )}

        {/* Message Markdown Content */}
        <div className={`standard-message-text ${isUser ? "user-bubble-text" : "assistant-body-text"}`}>
          {formatMarkdown(message.content)}
        </div>

        {/* Compact Tool / Execution Pills */}
        {!isUser && message.executedActions && message.executedActions.length > 0 && (
          <div className="standard-tools-stack">
            {message.executedActions.map((action, idx) => (
              <ToolExecutionPill
                key={idx}
                tool={action.tool}
                actionData={action.result?.data}
                inputArgs={action.input}
              />
            ))}
          </div>
        )}

        {/* Message Action Toolbar */}
        <div className="standard-message-footer">
          <span className="standard-timestamp">{message.timestamp}</span>

          <div className="standard-action-toolbar">
            <button
              type="button"
              onClick={handleCopy}
              className="standard-action-btn"
              title="Copy message"
            >
              {copied ? "Copied" : "Copy"}
            </button>

            {isUser && onEditPrompt && (
              <button
                type="button"
                onClick={() => onEditPrompt(message.content)}
                className="standard-action-btn"
                title="Edit message"
              >
                Edit
              </button>
            )}

            {!isUser && onRetry && (
              <button
                type="button"
                onClick={() => onRetry(message.content)}
                className="standard-action-btn"
                title="Retry response"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
