"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { eventApi } from "@/lib/api";
import type { EventListRes, PaginatedRes, CancelEventReq } from "@/lib/types";
import { EVENT_STATUSES } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";
import RemoteImage from "@/components/remote-image";
import Drawer from "@/components/drawer";
import ActionsMenu from "@/components/actions-menu";
import ChatTab from "./[id]/chat-tab";
import TasksTab from "./[id]/tasks-tab";
import AnalyticsTab from "./[id]/analytics-tab";

// Opens straight into a specific tool for this event in the right drawer below - lets an
// organizer jump into Chat/Tasks/Analytics for one event without leaving the list, and without
// first landing on that event's own Overview page.
const QUICK_ACTIONS = [
  { tool: "chat", label: "Chat", icon: "message-circle" },
  { tool: "tasks", label: "Tasks", icon: "check" },
  { tool: "analytics", label: "Analytics", icon: "bar-chart" },
] as const;

type QuickActionTool = typeof QUICK_ACTIONS[number]["tool"];

const STATUS_TABS: Array<{ label: string; value: string | null }> = [
  { label: "All", value: null },
  ...EVENT_STATUSES.map((s) => ({ label: s.replace(/_/g, " "), value: s as string })),
];

function statusBadge(s: string) {
  if (s === "PUBLISHED") return "badge badge--active";
  if (s === "SOLD_OUT") return "badge badge--pending";
  if (s === "ONGOING") return "badge badge--customer";
  if (s === "COMPLETED") return "badge badge--admin";
  if (s === "CANCELLED") return "badge badge--rejected";
  return "badge badge--default";
}

function fmtDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export default function MyEventsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [events, setEvents] = useState<EventListRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(12);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [cancelModal, setCancelModal] = useState<EventListRes | null>(null);
  const [deleteModal, setDeleteModal] = useState<EventListRes | null>(null);
  const [toolDrawer, setToolDrawer] = useState<{ event: EventListRes; tool: QuickActionTool } | null>(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await eventApi.getMyEvents({ searchValue: search, status: statusFilter || undefined, page, size: pageSize });
      const data = res.data as PaginatedRes<EventListRes>;
      setEvents(data.content || []);
      setTotalPages(data.totalPages || 1);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load events", "error");
    } finally { setLoading(false); }
  }, [search, statusFilter, page, pageSize, toast]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function handleSearch(v: string) {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setSearch(v); setPage(1); }, 400);
  }

  async function handlePublish(e: EventListRes) {
    try {
      await eventApi.publish(e.id);
      toast(`${e.title} published`, "success");
      fetchEvents();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed to publish", "error"); }
  }

  async function handleDelete() {
    if (!deleteModal) return;
    try {
      await eventApi.delete(deleteModal.id);
      toast(`${deleteModal.title} deleted`, "success");
      setDeleteModal(null); fetchEvents();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
  }

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">My Events</h1>
          <p className="page__subtitle">Create and manage your events</p>
        </div>
        <div className="page__actions">
          <div className="search-bar" style={{ flex: "0 1 260px", minWidth: 200 }}>
            <div className="search-bar__icon"><Icon name="search" size={18} /></div>
            <input type="text" className="form-input" placeholder="Search your events…" defaultValue={search} onChange={(e) => handleSearch(e.target.value)} />
          </div>
          <button className="btn btn--primary" onClick={() => router.push("/my-events/new")}>
            <Icon name="plus" size={18} /> Create Event
          </button>
        </div>
      </div>

      <div className="tabs" style={{ flexWrap: "wrap" }}>
        {STATUS_TABS.map((tab) => (
          <button key={tab.label} className={`tabs__tab ${statusFilter === tab.value ? "tabs__tab--active" : ""}`}
            onClick={() => { setStatusFilter(tab.value); setPage(1); }}>
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 18 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 280, borderRadius: "var(--radius)" }} />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <Icon name="calendar" size={40} className="empty-state__icon" />
            <p className="empty-state__text">No events yet</p>
            <p className="empty-state__hint">Create your first event to get started</p>
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 18 }}>
          {events.map((e, idx) => (
            <div key={e.id} className="event-card">
              <div className="event-card__image-wrap" style={{ cursor: "pointer" }} onClick={() => router.push(`/my-events/${e.id}`)}>
                {e.coverImageId ? (
                  <RemoteImage fileId={e.coverImageId} alt={e.title} className="event-card__image" />
                ) : (
                  <div className="event-card__image-fallback"><Icon name="image" size={32} /></div>
                )}
                <span className={statusBadge(e.status)} style={{ position: "absolute", top: 10, left: 10 }}>
                  {e.status.replace(/_/g, " ")}
                </span>
                {e.featured && (
                  <span style={{ position: "absolute", top: 10, right: 10, background: "rgba(0,0,0,.35)", borderRadius: "50%", width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warning)" }}>
                    <Icon name="star" size={14} filled />
                  </span>
                )}
              </div>

              <div className="event-card__body">
                <span className="event-card__date">{fmtDate(e.startDate)} – {fmtDate(e.endDate)}</span>
                <h3 className="event-card__title" style={{ cursor: "pointer" }} onClick={() => router.push(`/my-events/${e.id}`)}>
                  {e.title}
                </h3>
                {e.venueName && (
                  <div className="event-card__meta">
                    <Icon name="map-pin" size={14} />
                    {e.venueName}{e.city ? `, ${e.city}` : ""}
                  </div>
                )}
                <div className="event-card__meta">
                  <Icon name="users" size={14} />
                  {e.totalBooked}{e.maxCapacity ? ` / ${e.maxCapacity}` : ""} booked
                </div>

                <div className="event-card__footer" style={{ gap: 6 }}>
                  <div style={{ display: "flex", gap: 4 }}>
                    {QUICK_ACTIONS.map((qa) => (
                      <button
                        key={qa.tool}
                        className="btn btn--outline btn--sm"
                        title={qa.label}
                        onClick={() => setToolDrawer({ event: e, tool: qa.tool })}
                      >
                        <Icon name={qa.icon} size={14} />
                      </button>
                    ))}
                  </div>
                  <ActionsMenu as="div" alignUp={idx >= events.length - 2}>
                    <button className="actions-menu__item" onClick={() => router.push(`/my-events/${e.id}`)}><Icon name="eye" size={15} /> Manage</button>
                    {e.status === "DRAFT" && (
                      <button className="actions-menu__item" onClick={() => handlePublish(e)}><Icon name="check" size={15} /> Publish</button>
                    )}
                    {e.status !== "CANCELLED" && e.status !== "COMPLETED" && (
                      <button className="actions-menu__item actions-menu__item--danger" onClick={() => setCancelModal(e)}><Icon name="x" size={15} /> Cancel</button>
                    )}
                    {e.status === "DRAFT" && (
                      <>
                        <div className="actions-menu__divider" />
                        <button className="actions-menu__item actions-menu__item--danger" onClick={() => setDeleteModal(e)}><Icon name="trash" size={15} /> Delete</button>
                      </>
                    )}
                  </ActionsMenu>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && events.length > 0 && (
        <div className="pagination" style={{ marginTop: 16 }}>
          <span>Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, totalElements)} of {totalElements}</span>
          <div className="pagination__controls">
            <button className="pagination__btn" disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon name="chevron-left" size={16} /></button>
            <span style={{ padding: "0 8px", fontSize: 13 }}>{page} / {totalPages}</span>
            <button className="pagination__btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}><Icon name="chevron-right" size={16} /></button>
          </div>
        </div>
      )}

      <CancelEventModal event={cancelModal} onClose={() => setCancelModal(null)} onSuccess={() => { setCancelModal(null); fetchEvents(); }} />

      <Modal open={!!deleteModal} onClose={() => setDeleteModal(null)} title="Delete Event">
        <div className="confirm-dialog__message">Are you sure you want to delete <strong>{deleteModal?.title}</strong>? This is only possible for draft events.</div>
        <div className="confirm-dialog__actions">
          <button className="btn btn--outline" onClick={() => setDeleteModal(null)}>Cancel</button>
          <button className="btn btn--danger" onClick={handleDelete}>Delete</button>
        </div>
      </Modal>

      <Drawer
        open={!!toolDrawer}
        onClose={() => setToolDrawer(null)}
        title={toolDrawer?.event.title}
        subtitle={toolDrawer ? `${fmtDate(toolDrawer.event.startDate)} – ${fmtDate(toolDrawer.event.endDate)}` : undefined}
      >
        {toolDrawer && (
          <>
            <div className="tabs" style={{ marginBottom: 16 }}>
              {QUICK_ACTIONS.map((qa) => (
                <button
                  key={qa.tool}
                  className={`tabs__tab ${toolDrawer.tool === qa.tool ? "tabs__tab--active" : ""}`}
                  onClick={() => setToolDrawer({ event: toolDrawer.event, tool: qa.tool })}
                >
                  <Icon name={qa.icon} size={14} /> {qa.label}
                </button>
              ))}
            </div>
            {toolDrawer.tool === "chat" && <ChatTab eventId={toolDrawer.event.id} />}
            {toolDrawer.tool === "tasks" && <TasksTab eventId={toolDrawer.event.id} />}
            {toolDrawer.tool === "analytics" && <AnalyticsTab eventId={toolDrawer.event.id} />}
          </>
        )}
      </Drawer>
    </div>
  );
}

function CancelEventModal({ event, onClose, onSuccess }: { event: EventListRes | null; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (!event) setReason(""); }, [event]);

  async function submit() {
    if (!event || !reason.trim()) { toast("A cancellation reason is required", "error"); return; }
    setLoading(true);
    try {
      const data: CancelEventReq = { reason };
      await eventApi.cancel(event.id, data);
      toast(`${event.title} cancelled`, "success");
      onSuccess();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }

  return (
    <Modal open={!!event} onClose={onClose} title="Cancel Event">
      <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 16 }}>
        Cancel <strong>{event?.title}</strong>? This cannot be undone.
      </p>
      <div className="form-group">
        <label>Reason</label>
        <textarea className="form-input" rows={3} placeholder="Reason for cancellation…" value={reason} onChange={(e) => setReason(e.target.value)} style={{ resize: "vertical" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <button className="btn btn--outline" onClick={onClose}>Back</button>
        <button className={`btn btn--danger ${loading ? "btn--loading" : ""}`} disabled={loading || !reason.trim()} onClick={submit}>Cancel Event</button>
      </div>
    </Modal>
  );
}
