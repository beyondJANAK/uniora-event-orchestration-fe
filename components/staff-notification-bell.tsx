"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { staffNotificationApi, getStaffIdentity } from "@/lib/api";
import type { NotificationLogRes } from "@/lib/types";
import Icon from "./icon";

function fmtRelative(d: string) {
  const diffMs = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// Mirrors components/notification-bell.tsx, but scoped to the staff session (no auth-service
// userId - see lib/api.ts staffNotificationApi). Rendered globally in app/staff/layout.tsx so
// volunteers/gatekeepers see new event-chat messages even without the chat tab open.
export default function StaffNotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationLogRes[]>([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const unreadCount = items.filter((n) => n.status === "SENT").length;

  const fetchNotifications = useCallback(async () => {
    if (!getStaffIdentity()) return;
    setLoading(true);
    try {
      const res = await staffNotificationApi.getMyNotifications({ type: "IN_APP", size: 15 });
      setItems(res.data.content || []);
    } catch {
      // silent — bell shouldn't surface errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  async function handleMarkRead(n: NotificationLogRes) {
    if (n.status !== "SENT") return;
    try {
      await staffNotificationApi.markAsRead(n.id);
      setItems((prev) => prev.map((it) => (it.id === n.id ? { ...it, status: "READ" } : it)));
    } catch {
      // ignore
    }
  }

  async function handleMarkAllRead() {
    try {
      await staffNotificationApi.markAllAsRead();
      setItems((prev) => prev.map((it) => ({ ...it, status: "READ" })));
    } catch {
      // ignore
    }
  }

  if (!getStaffIdentity()) return null;

  return (
    <div ref={ref} style={{ position: "fixed", top: 16, right: 16, zIndex: 999 }}>
      <button
        onClick={() => setOpen(!open)}
        aria-label="Notifications"
        style={{
          position: "relative", width: 40, height: 40, borderRadius: "50%", border: "1px solid var(--border)",
          background: "var(--surface)", boxShadow: "var(--shadow-sm)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
        }}
      >
        <Icon name="bell" size={18} />
        {unreadCount > 0 && (
          <span
            style={{
              position: "absolute", top: 2, right: 2, minWidth: 16, height: 16, padding: "0 3px",
              borderRadius: 8, background: "var(--error)", color: "#fff", fontSize: 10, fontWeight: 600,
              display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1,
            }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="topbar__dropdown" style={{ width: 320 }}>
          <div className="topbar__dropdown-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <p className="topbar__dropdown-name">Notifications</p>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                style={{ fontSize: 12, color: "var(--accent)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
              >
                Mark all as read
              </button>
            )}
          </div>
          <div className="topbar__dropdown-divider" />
          <div style={{ maxHeight: 360, overflowY: "auto" }}>
            {loading && items.length === 0 ? (
              <p style={{ padding: 16, fontSize: 13, color: "var(--text-tertiary)", textAlign: "center" }}>Loading…</p>
            ) : items.length === 0 ? (
              <p style={{ padding: 16, fontSize: 13, color: "var(--text-tertiary)", textAlign: "center" }}>No notifications yet</p>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  onClick={() => handleMarkRead(n)}
                  style={{
                    display: "block", width: "100%", textAlign: "left", background: n.status === "SENT" ? "var(--bg-subtle)" : "transparent",
                    border: "none", borderBottom: "1px solid var(--border)", padding: "10px 16px", cursor: n.status === "SENT" ? "pointer" : "default",
                  }}
                >
                  <div style={{ fontSize: 13, color: "var(--text)", marginBottom: 2 }}>{n.body?.replace(/<[^>]*>/g, "")}</div>
                  <div style={{ fontSize: 11, color: "var(--text-tertiary)" }}>{fmtRelative(n.createdDate)}</div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
