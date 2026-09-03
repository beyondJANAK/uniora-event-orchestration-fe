"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { ChatMessageRes } from "@/lib/types";
import { storageApi } from "@/lib/api";
import { useToast } from "./toast";
import Modal from "./modal";
import Icon from "./icon";

interface MessageAttachment { id: number; name: string; type: string; size: number }
interface SendOpts { replyToId?: number; attachment?: MessageAttachment }

interface Props {
  messages: ChatMessageRes[];
  connected: boolean;
  loading: boolean;
  isMine: (m: ChatMessageRes) => boolean;
  selfKey: string;
  seenUpToId: number;
  onSend: (content: string, opts?: SendOpts) => boolean;
  onLoadOlder: () => Promise<number>;
  onEdit: (id: number, content: string) => void;
  onDelete: (id: number) => void;
  onReact: (id: number, emoji: string) => void;
}

const REACTION_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

// The backend serializes createdDate as a plain LocalDateTime (server clock, which runs in UTC
// in Docker) with no timezone suffix, e.g. "2026-09-02T06:25:08". `new Date(...)` on a string
// with no zone indicator parses it as browser-local time instead of converting from UTC, so
// without this it renders the raw UTC clock time instead of the viewer's actual local time.
function toDate(d: string) {
  return new Date(/[zZ]|[+-]\d{2}:\d{2}$/.test(d) ? d : `${d}Z`);
}

function fmtTime(d: string) {
  return toDate(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Fetches the attachment's preview URL lazily (once) and renders an inline image or a
// download chip, matching the pattern already used for event images (images-tab.tsx).
function ChatAttachment({ id, name, type, mine }: { id: number; name: string; type: string | null | undefined; mine: boolean }) {
  const [file, setFile] = useState<{ url: string; mimeType: string; filename: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    storageApi.getDocumentFile(id).then((r) => { if (!cancelled) setFile(r); }).catch(() => {});
    return () => { cancelled = true; };
  }, [id]);

  const isImage = (type || file?.mimeType || "").startsWith("image/");

  if (isImage) {
    if (!file) return <div className="skeleton" style={{ width: 180, height: 120, borderRadius: "var(--radius-sm)", marginBottom: 4 }} />;
    return (
      <a
        href={file.url}
        download={file.filename || name}
        target="_blank"
        rel="noreferrer"
        title="Download image"
        style={{ position: "relative", display: "block", marginBottom: 4, lineHeight: 0 }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={file.url} alt={name} style={{ maxWidth: "100%", maxHeight: 220, borderRadius: "var(--radius-sm)", display: "block" }} />
        <span
          style={{
            position: "absolute", top: 6, right: 6, width: 26, height: 26, borderRadius: "50%",
            background: "rgba(0,0,0,0.55)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          <Icon name="download" size={14} />
        </span>
      </a>
    );
  }

  return (
    <a
      href={file?.url}
      download={file?.filename || name}
      target="_blank"
      rel="noreferrer"
      title="Download file"
      style={{
        display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", marginBottom: 4,
        borderRadius: "var(--radius-sm)", textDecoration: "none",
        background: mine ? "rgba(255,255,255,0.15)" : "var(--bg)",
        color: mine ? "#fff" : "var(--text)",
        border: mine ? "none" : "1px solid var(--border)",
        pointerEvents: file ? "auto" : "none",
      }}
    >
      <Icon name="file-text" size={16} />
      <span style={{ fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{name}</span>
      <Icon name="download" size={14} />
    </a>
  );
}

// Instagram-style ghost icon button - no border/box, just a circular hover tint.
function ChatIconButton({ title, icon, onClick, color }: { title: string; icon: string; onClick: () => void; color?: string }) {
  const [hovering, setHovering] = useState(false);
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      style={{
        width: 26, height: 26, borderRadius: "50%", border: "none", cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        background: hovering ? "var(--bg-subtle)" : "transparent",
        color: color || "var(--text-secondary)",
      }}
    >
      <Icon name={icon} size={13} />
    </button>
  );
}

export default function ChatPanel({ messages, connected, loading, isMine, selfKey, seenUpToId, onSend, onLoadOlder, onEdit, onDelete, onReact }: Props) {
  const { toast } = useToast();
  const [draft, setDraft] = useState("");
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [revealedId, setRevealedId] = useState<number | null>(null);
  const [reactingId, setReactingId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
  const [replyTarget, setReplyTarget] = useState<ChatMessageRes | null>(null);
  const [pendingAttachment, setPendingAttachment] = useState<MessageAttachment | null>(null);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const prevCount = useRef(0);

  useEffect(() => {
    if (messages.length > prevCount.current) {
      bottomRef.current?.scrollIntoView({ behavior: prevCount.current === 0 ? "auto" : "smooth" });
    }
    prevCount.current = messages.length;
  }, [messages.length]);

  const lastMineId = [...messages].reverse().find((m) => isMine(m) && !m.deleted)?.id;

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
    if (!trimmed && !pendingAttachment) return;
    const opts: SendOpts = {};
    if (replyTarget) opts.replyToId = replyTarget.id;
    if (pendingAttachment) opts.attachment = pendingAttachment;
    if (onSend(trimmed, opts)) {
      setDraft("");
      setReplyTarget(null);
      setPendingAttachment(null);
    }
  }

  async function handleFilePick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      toast("File is too large (max 10 MB)", "error");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setUploadingAttachment(true);
    try {
      const isImage = file.type.startsWith("image/");
      const res = await storageApi.uploadFile(file, isImage ? "IMAGE" : "DOCUMENT");
      const uploaded = res.data[0];
      setPendingAttachment({ id: uploaded.id, name: file.name, type: file.type, size: file.size });
    } catch (err) {
      toast(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploadingAttachment(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function startEdit(m: ChatMessageRes) {
    setEditingId(m.id);
    setEditDraft(m.content);
    setReactingId(null);
  }

  function saveEdit(id: number) {
    const trimmed = editDraft.trim();
    if (trimmed) onEdit(id, trimmed);
    setEditingId(null);
  }

  return (
    <div id="team-chat-panel" className="card" style={{ display: "flex", flexDirection: "column", height: 560 }}>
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
              const isEditing = editingId === m.id;
              const showTimestamp = revealedId === m.id && !isEditing;
              const showSeen = mine && m.id === lastMineId && seenUpToId >= m.id;
              const actionsVisible = hoveredId === m.id && !m.deleted && !isEditing;

              return (
                <div
                  key={m.id}
                  style={{ display: "flex", flexDirection: "column", alignItems: mine ? "flex-end" : "flex-start" }}
                  onMouseEnter={() => setHoveredId(m.id)}
                  onMouseLeave={() => setHoveredId((h) => (h === m.id ? null : h))}
                >
                  <div style={{ display: "flex", gap: 4, alignItems: "flex-end", flexDirection: mine ? "row-reverse" : "row", maxWidth: "100%" }}>
                    <div
                      onClick={() => !isEditing && !m.deleted && setRevealedId((id) => (id === m.id ? null : m.id))}
                      style={{
                        maxWidth: 320,
                        padding: "8px 12px",
                        borderRadius: "var(--radius)",
                        background: mine ? "var(--accent)" : "var(--bg-subtle)",
                        color: mine ? "#fff" : "var(--text)",
                        fontSize: 13.5,
                        lineHeight: 1.4,
                        whiteSpace: "pre-wrap",
                        wordBreak: "break-word",
                        cursor: m.deleted || isEditing ? "default" : "pointer",
                      }}
                    >
                      {!mine && !m.deleted && <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 2, opacity: 0.75 }}>{m.senderName}</div>}

                      {m.deleted ? (
                        <em style={{ opacity: 0.75 }}>This message was deleted</em>
                      ) : isEditing ? (
                        <div style={{ minWidth: 200 }}>
                          <textarea
                            className="form-input"
                            value={editDraft}
                            maxLength={2000}
                            rows={2}
                            style={{ width: "100%", resize: "vertical", color: "var(--text)" }}
                            onChange={(e) => setEditDraft(e.target.value)}
                            autoFocus
                          />
                          <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                            <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditingId(null)}>Cancel</button>
                            <button type="button" className="btn btn--primary btn--sm" onClick={() => saveEdit(m.id)}>Save</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {m.replyToId && (
                            <div
                              style={{
                                borderLeft: `2px solid ${mine ? "rgba(255,255,255,0.6)" : "var(--accent)"}`,
                                paddingLeft: 6,
                                marginBottom: 4,
                                fontSize: 11.5,
                                opacity: 0.85,
                              }}
                            >
                              <div style={{ fontWeight: 600 }}>{m.replyToSenderName}</div>
                              <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.replyToContent}</div>
                            </div>
                          )}
                          {m.attachmentId != null && (
                            <ChatAttachment id={m.attachmentId} name={m.attachmentName || "Attachment"} type={m.attachmentType} mine={mine} />
                          )}
                          {m.content && <div>{m.content}</div>}
                        </>
                      )}
                    </div>

                    {!m.deleted && !isEditing && (
                      <div
                        style={{
                          display: "flex", gap: 1,
                          opacity: actionsVisible ? 1 : 0,
                          pointerEvents: actionsVisible ? "auto" : "none",
                          transition: "opacity 120ms ease",
                        }}
                      >
                        <ChatIconButton title="Reply" icon="reply" onClick={() => { setReplyTarget(m); setReactingId(null); }} />
                        <ChatIconButton title="React" icon="smile" onClick={() => setReactingId((id) => (id === m.id ? null : m.id))} />
                        {mine && (
                          <>
                            <ChatIconButton title="Edit" icon="edit" onClick={() => startEdit(m)} />
                            <ChatIconButton title="Delete" icon="trash" color="var(--error)" onClick={() => setDeleteTargetId(m.id)} />
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {reactingId === m.id && (
                    <div style={{ display: "flex", gap: 4, background: "var(--bg-subtle)", border: "1px solid var(--border)", borderRadius: 10, padding: 4, marginTop: 4 }}>
                      {REACTION_EMOJIS.map((emoji) => (
                        <button key={emoji} type="button" onClick={() => { onReact(m.id, emoji); setReactingId(null); }}
                          style={{ background: "none", border: "none", cursor: "pointer", fontSize: 16, lineHeight: 1 }}>
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  {!!m.reactions?.length && (
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>
                      {m.reactions.map((r) => {
                        const mineReaction = r.reactorKeys.includes(selfKey);
                        return (
                          <button
                            key={r.emoji}
                            type="button"
                            onClick={() => onReact(m.id, r.emoji)}
                            style={{
                              fontSize: 11, padding: "1px 6px", borderRadius: 10, cursor: "pointer", lineHeight: 1.6,
                              border: `1px solid ${mineReaction ? "var(--accent)" : "var(--border)"}`,
                              background: mineReaction ? "var(--bg-subtle)" : "transparent",
                            }}
                          >
                            {r.emoji} {r.count}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {(showTimestamp || showSeen) && (
                    <div style={{ fontSize: 10, color: "var(--text-tertiary)", marginTop: 2 }}>
                      {showTimestamp && fmtTime(m.createdDate)}
                      {showTimestamp && m.edited && !m.deleted && " · edited"}
                      {showTimestamp && showSeen && " · "}
                      {showSeen && "Seen"}
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      <div style={{ borderTop: "1px solid var(--border)" }}>
        {replyTarget && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "6px 12px", background: "var(--bg-subtle)", fontSize: 12 }}>
            <div style={{ overflow: "hidden" }}>
              <span style={{ color: "var(--text-tertiary)" }}>Replying to </span>
              <strong>{replyTarget.senderName}</strong>
              <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", opacity: 0.8 }}>{replyTarget.content || replyTarget.attachmentName}</div>
            </div>
            <button type="button" onClick={() => setReplyTarget(null)} style={{ background: "none", border: "none", cursor: "pointer", flexShrink: 0 }}>
              <Icon name="x" size={14} />
            </button>
          </div>
        )}
        {(pendingAttachment || uploadingAttachment) && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "6px 12px", background: "var(--bg-subtle)", fontSize: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, overflow: "hidden" }}>
              <Icon name="paperclip" size={14} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {uploadingAttachment ? "Uploading…" : `${pendingAttachment!.name} (${fmtSize(pendingAttachment!.size)})`}
              </span>
            </div>
            {!uploadingAttachment && (
              <button type="button" onClick={() => setPendingAttachment(null)} style={{ background: "none", border: "none", cursor: "pointer", flexShrink: 0 }}>
                <Icon name="x" size={14} />
              </button>
            )}
          </div>
        )}
        <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8, padding: 12 }}>
          <label className="btn btn--outline btn--sm" style={{ cursor: "pointer", padding: "0 10px", display: "flex", alignItems: "center" }} title="Attach a file">
            <Icon name="paperclip" size={16} />
            <input ref={fileRef} type="file" onChange={handleFilePick} disabled={uploadingAttachment} style={{ display: "none" }} />
          </label>
          <input
            className="form-input"
            style={{ flex: 1 }}
            placeholder={connected ? "Message the team…" : "Reconnecting…"}
            value={draft}
            maxLength={2000}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" className="btn btn--primary" disabled={!connected || uploadingAttachment || (!draft.trim() && !pendingAttachment)}>
            <Icon name="send" size={16} />
          </button>
        </form>
      </div>

      <Modal open={deleteTargetId != null} onClose={() => setDeleteTargetId(null)} title="Delete Message">
        <div className="confirm-dialog__message">Delete this message for everyone? This cannot be undone.</div>
        <div className="confirm-dialog__actions">
          <button className="btn btn--outline" onClick={() => setDeleteTargetId(null)}>Cancel</button>
          <button className="btn btn--danger" onClick={() => { if (deleteTargetId != null) onDelete(deleteTargetId); setDeleteTargetId(null); }}>Delete</button>
        </div>
      </Modal>
    </div>
  );
}
