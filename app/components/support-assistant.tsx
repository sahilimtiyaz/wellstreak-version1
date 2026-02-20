"use client";

import { Send, X } from "lucide-react";
import { useMemo, useState } from "react";

type ChatMessage = {
  id: string;
  role: "assistant" | "user";
  text: string;
};

function makeId() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const starterPrompts = [
  "Train me to launch my first AI employee",
  "Give onboarding checklist for new users",
  "How to train support agent with FAQs and tone?",
  "Help me connect WhatsApp, Instagram, and Facebook",
];

export function SupportAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: makeId(),
      role: "assistant",
      text: "Hi, I am Well Streak AI Guide. I can train you to use this platform end-to-end and solve setup issues with exact step-by-step actions.",
    },
  ]);

  const disabled = useMemo(() => sending || input.trim().length === 0, [sending, input]);

  const askSupport = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }

    const userMessage: ChatMessage = {
      id: makeId(),
      role: "user",
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setSending(true);

    try {
      const response = await fetch("/api/support/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: trimmed,
          path: typeof window !== "undefined" ? window.location.pathname : "",
        }),
      });

      if (!response.ok) {
        const fallback: ChatMessage = {
          id: makeId(),
          role: "assistant",
          text: "I could not process that right now. Please retry, or open /support to create a support ticket.",
        };
        setMessages((prev) => [...prev, fallback]);
        return;
      }

      const payload = (await response.json().catch(() => null)) as
        | { data?: { reply?: string } }
        | null;
      const answer = payload?.data?.reply?.trim() || "Please share exact error text and current page URL for a precise fix.";

      const assistantMessage: ChatMessage = {
        id: makeId(),
        role: "assistant",
        text: answer,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="support-assistant-shell">
      {open ? (
        <section className="support-assistant-panel" aria-live="polite">
          <header className="support-assistant-header">
            <div>
              <p className="support-assistant-kicker">Support AI Employee</p>
              <p className="support-assistant-title">Well Streak AI Guide</p>
            </div>
            <button
              type="button"
              className="support-assistant-close"
              onClick={() => setOpen(false)}
              aria-label="Close support chat"
            >
              <X size={16} />
            </button>
          </header>

          <div className="support-assistant-messages">
            {messages.map((message) => (
              <article
                key={message.id}
                className={`support-assistant-bubble ${
                  message.role === "user" ? "support-assistant-bubble-user" : "support-assistant-bubble-assistant"
                }`}
              >
                {message.text}
              </article>
            ))}
            {sending ? (
              <div className="support-assistant-typing">
                <span />
                <span />
                <span />
              </div>
            ) : null}
          </div>

          <div className="support-assistant-prompts">
            {starterPrompts.map((prompt) => (
              <button
                type="button"
                key={prompt}
                className="support-assistant-chip"
                onClick={() => void askSupport(prompt)}
                disabled={sending}
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            className="support-assistant-input-wrap"
            onSubmit={(event) => {
              event.preventDefault();
              void askSupport(input);
            }}
          >
            <input
              className="support-assistant-input"
              placeholder="Ask how to use any Well Streak feature..."
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={1200}
            />
            <button type="submit" className="support-assistant-send" disabled={disabled} aria-label="Send">
              <Send size={14} />
            </button>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        className="support-assistant-fab"
        onClick={() => setOpen((value) => !value)}
        aria-label="Open support assistant"
      >
        <span className="support-bot-3d" aria-hidden>
          <span className="support-bot-shell" />
          <span className="support-bot-eye support-bot-eye-left" />
          <span className="support-bot-eye support-bot-eye-right" />
          <span className="support-bot-laser-ring" />
          <span className="support-bot-laser-ring support-bot-laser-ring-b" />
        </span>
        <span className="support-assistant-fab-text">
          <strong>AI Guide</strong>
          <small>Live Support</small>
        </span>
      </button>
    </div>
  );
}
