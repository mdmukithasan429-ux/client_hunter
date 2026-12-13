"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { chatApi } from "@/lib/api";
import { FeatureIcon } from "./brand-icon";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * Nova AI copilot drawer: talks to POST /chat (Gemini). When the backend has
 * no GEMINI_API_KEY, the API's own error message is shown in-chat.
 */
export function NovaChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Hi, I’m Nova. Ask me about leads, intent signals, or outreach drafts — or drop your email and I’ll save it as a lead.",
    },
  ]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    // History sent to the API excludes the message being sent now — the
    // backend passes it separately as `message` to startChat/sendMessage.
    const priorHistory = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages([...messages, { role: "user" as const, content: text }]);
    setDraft("");
    setSending(true);
    try {
      const reply = await chatApi.send(text, priorHistory);
      setMessages((current) => [...current, { role: "assistant", content: reply || "I couldn’t generate a reply just now." }]);
    } catch (cause) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: cause instanceof Error ? cause.message : "Nova is unavailable right now. Please try again shortly.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Close Nova AI chat" : "Open Nova AI chat"}
        className="fixed bottom-5 right-5 z-[60] inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-brand-orange text-white shadow-lift transition hover:scale-105 active:scale-95"
      >
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-6 w-6"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <path d="M8 9h8" />
          <path d="M8 13h5" />
        </svg>
      </button>

      {open && (
        <section
          aria-label="Nova AI chat"
          className="glass-panel animate-view-enter fixed bottom-24 right-5 z-[60] flex h-[min(520px,calc(100dvh-8rem))] w-[min(92vw,384px)] flex-col overflow-hidden"
          style={{ background: "var(--app-card-solid)" }}
        >
          <header className="flex items-center gap-3 border-b p-4" style={{ borderColor: "var(--app-border)" }}>
            <span className="grid h-10 w-10 place-items-center rounded-xl border" style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}>
              <FeatureIcon name="NovaCopilot" className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-base font-extrabold text-ink-primary">Nova Copilot</h2>
              <p className="text-xs text-ink-muted">AI assistant · replies via /chat</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary !px-3 !py-2" aria-label="Close chat">
              ✕
            </button>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <p
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    message.role === "user"
                      ? "rounded-br-md bg-gradient-to-br from-accent to-violet-600 text-white"
                      : "rounded-bl-md border text-ink-secondary"
                  }`}
                  style={message.role === "assistant" ? { borderColor: "var(--app-border)", background: "var(--app-elevated)" } : undefined}
                >
                  {message.content}
                </p>
              </div>
            ))}
            {sending && <p className="text-sm text-ink-muted">Nova is thinking…</p>}
          </div>

          <form onSubmit={onSubmit} className="flex gap-2 border-t p-3" style={{ borderColor: "var(--app-border)" }}>
            <label htmlFor="nova-input" className="sr-only">Message Nova</label>
            <input
              id="nova-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask Nova anything…"
              className="field-input !py-2.5"
            />
            <button type="submit" disabled={sending || !draft.trim()} className="btn-primary shrink-0 !px-4">
              {sending ? "…" : "Send"}
            </button>
          </form>
        </section>
      )}
    </>
  );
}
