"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ChatMessageRes } from "@/lib/types";
import Icon from "./icon";

interface Props {
  messages: ChatMessageRes[];
  connected: boolean;
  loading: boolean;
  isMine: (m: ChatMessageRes) => boolean;
  onSend: (content: string) => boolean;
  onLoadOlder: () => Promise<number>;
}

function fmtTime(d: string) {
  return new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function ChatPanel({ messages, connected, loading, isMine, onSend, onLoadOlder }: Props) {
  const [draft, setDraft] = useState("");
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const prevCount = useRef(0);

  useEffect(() => {
    if (messages.length > prevCount.current) {
      bottomRef.current?.scrollIntoView({ behavior: prevCount.current === 0 ? "auto" : "smooth" });
    }
    prevCount.current = messages.length;
  }, [messages.length]);

  async function handleLoadOlder() {
    setLoadingOlder(true);
    const container = listRef.current;
    const prevHeight = container?.scrollHeight ?? 0;
    try {
      const added = await onLoadOlder();
      if (added === 0) setHasMore(false);
      requestAnimationFrame(() => {
        if (container) container.scrollTop = container.scrollHeight - prevHeight;
      });
    } finally {
      setLoadingOlder(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (onSend(trimmed)) setDraft("");
  }

  return (
    <div className="card" style={{ display: "flex", flexDirection: "column", height: 560 }}>
      <div className="card__header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
          <Icon name="message-circle" size={16} /> Team Chat
        </h3>
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: connected ? "var(--success)" : "var(--text-tertiary)" }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: connected ? "var(--success)" : "var(--text-tertiary)", display: "inline-block" }} />
          {connected ? "Live" : "Reconnecting…"}
        </span>
      </div>

      <div ref={listRef} style={{ flex: 1, overflowY: "auto", padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
        {loading ? (
          <div className="skeleton" style={{ height: "100%" }} />
        ) : (
          <>
            {hasMore && messages.length > 0 && (
              <div style={{ textAlign: "center" }}>
                <button className="btn btn--outline btn--sm" disabled={loadingOlder} onClick={handleLoadOlder}>
                  {loadingOlder ? "Loading…" : "Load older messages"}
                </button>
              </div>
            )}
            {messages.length === 0 && (
              <div className="empty-state" style={{ margin: "auto" }}>
                <Icon name="message-circle" size={32} className="empty-state__icon" />
                <p className="empty-state__text">No messages yet. Say hello to the team.</p>
              </div>
            )}
            {messages.map((m) => {
              if (m.senderType === "SYSTEM") {
                return (
                  <div key={m.id} style={{ textAlign: "center", fontSize: 12, color: "var(--text-tertiary)" }}>
                    {m.content}
                  </div>
                );
              }
              const mine = isMine(m);
              return (
                <div key={m.id} style={{ display: "flex", flexDirection: "column", alignItems: mine ? "flex-end" : "flex-start" }}>
                  <div
                    style={{
                      maxWidth: "75%",
                      padding: "8px 12px",
                      borderRadius: "var(--radius)",
                      background: mine ? "var(--accent)" : "var(--bg-subtle)",
                      color: mine ? "#fff" : "var(--text)",
                      fontSize: 13.5,
                      lineHeight: 1.4,
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-word",
                    }}
                  >
                    {!mine && <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 2, opacity: 0.75 }}>{m.senderName}</div>}
                    {m.content}
                  </div>
                  <div style={{ fontSize: 10, color: "var(--text-tertiary)", marginTop: 2 }}>{fmtTime(m.createdDate)}</div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8, padding: 12, borderTop: "1px solid var(--border)" }}>
        <input
          className="form-input"
          style={{ flex: 1 }}
          placeholder={connected ? "Message the team…" : "Reconnecting…"}
          value={draft}
          maxLength={2000}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="btn btn--primary" disabled={!connected || !draft.trim()}>
          <Icon name="send" size={16} />
        </button>
      </form>
    </div>
  );
}
