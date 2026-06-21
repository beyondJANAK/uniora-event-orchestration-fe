"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { eventApi } from "@/lib/api";
import type { EventListRes, PaginatedRes, CancelEventReq } from "@/lib/types";
import { EVENT_STATUSES } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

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
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [cancelModal, setCancelModal] = useState<EventListRes | null>(null);
  const [deleteModal, setDeleteModal] = useState<EventListRes | null>(null);
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpenMenu(null); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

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

  const searchTimer = useRef<ReturnType<typeof setTimeout>>();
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
    setOpenMenu(null);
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

      <div className="card">
        <div style={{ padding: "14px 16px" }}>
          <div className="toolbar">
            <div className="search-bar">
              <div className="search-bar__icon"><Icon name="search" size={18} /></div>
              <input type="text" className="form-input" placeholder="Search your events…" defaultValue={search} onChange={(e) => handleSearch(e.target.value)} />
            </div>
            <div className="toolbar__right">
              <button className="btn btn--outline btn--sm" onClick={fetchEvents}><Icon name="refresh" size={16} /> Refresh</button>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Event</th><th>Venue</th><th>Dates</th><th>Status</th><th>Booked</th><th style={{ width: 60 }}></th></tr></thead>
            <tbody>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 6 }).map((_, j) => (<td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>))}</tr>
              )) : events.length === 0 ? (
                <tr><td colSpan={6}>
                  <div className="empty-state">
                    <Icon name="calendar" size={40} className="empty-state__icon" />
                    <p className="empty-state__text">No events yet</p>
                    <p className="empty-state__hint">Create your first event to get started</p>
                  </div>
                </td></tr>
              ) : events.map((e) => (
                <tr key={e.id} style={{ cursor: "pointer" }} onClick={() => router.push(`/my-events/${e.id}`)}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {e.featured && <Icon name="star" size={14} />}
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 14 }}>{e.title}</div>
                        <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>{e.eventTypeName || "—"} · {e.categoryName || "—"}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ fontSize: 13 }}>{e.venueName || "—"}</td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{fmtDate(e.startDate)} – {fmtDate(e.endDate)}</td>
                  <td><span className={statusBadge(e.status)}>{e.status.replace(/_/g, " ")}</span></td>
                  <td style={{ fontSize: 13 }}>{e.totalBooked}{e.maxCapacity ? ` / ${e.maxCapacity}` : ""}</td>
                  <td className="actions-cell" ref={openMenu === e.id ? menuRef : null} onClick={(ev) => ev.stopPropagation()}>
                    <button className="actions-trigger" onClick={() => setOpenMenu(openMenu === e.id ? null : e.id)}>
                      <Icon name="more-vertical" size={18} />
                    </button>
                    {openMenu === e.id && (
                      <div className="actions-menu">
                        <button className="actions-menu__item" onClick={() => router.push(`/my-events/${e.id}`)}><Icon name="eye" size={15} /> Manage</button>
                        {e.status === "DRAFT" && (
                          <button className="actions-menu__item" onClick={() => handlePublish(e)}><Icon name="check" size={15} /> Publish</button>
                        )}
                        {e.status !== "CANCELLED" && e.status !== "COMPLETED" && (
                          <button className="actions-menu__item actions-menu__item--danger" onClick={() => { setCancelModal(e); setOpenMenu(null); }}><Icon name="x" size={15} /> Cancel</button>
                        )}
                        {e.status === "DRAFT" && (
                          <>
                            <div className="actions-menu__divider" />
                            <button className="actions-menu__item actions-menu__item--danger" onClick={() => { setDeleteModal(e); setOpenMenu(null); }}><Icon name="trash" size={15} /> Delete</button>
                          </>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && events.length > 0 && (
          <div className="pagination">
            <span>Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, totalElements)} of {totalElements}</span>
            <div className="pagination__controls">
              <button className="pagination__btn" disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon name="chevron-left" size={16} /></button>
              <span style={{ padding: "0 8px", fontSize: 13 }}>{page} / {totalPages}</span>
              <button className="pagination__btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}><Icon name="chevron-right" size={16} /></button>
            </div>
          </div>
        )}
      </div>

      <CancelEventModal event={cancelModal} onClose={() => setCancelModal(null)} onSuccess={() => { setCancelModal(null); fetchEvents(); }} />

      <Modal open={!!deleteModal} onClose={() => setDeleteModal(null)} title="Delete Event">
        <div className="confirm-dialog__message">Are you sure you want to delete <strong>{deleteModal?.title}</strong>? This is only possible for draft events.</div>
        <div className="confirm-dialog__actions">
          <button className="btn btn--outline" onClick={() => setDeleteModal(null)}>Cancel</button>
          <button className="btn btn--danger" onClick={handleDelete}>Delete</button>
        </div>
      </Modal>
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
