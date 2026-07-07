"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { adminEventApi } from "@/lib/api";
import type { EventListRes, EventRes, PaginatedRes, ForceStatusChangeReq } from "@/lib/types";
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
  if (s === "PENDING_APPROVAL") return "badge badge--pending";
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

export default function AdminEventsPage() {
  const { toast } = useToast();
  const [events, setEvents] = useState<EventListRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [detailModal, setDetailModal] = useState<EventRes | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statusModal, setStatusModal] = useState<EventListRes | null>(null);
  const [rejectModal, setRejectModal] = useState<EventListRes | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [approving, setApproving] = useState(false);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminEventApi.listAll({ searchValue: search, status: statusFilter || undefined, page, size: pageSize });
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

  function handleTabChange(val: string | null) { setStatusFilter(val); setPage(1); }

  async function openDetail(id: number) {
    setDetailLoading(true);
    try {
      const res = await adminEventApi.getById(id);
      setDetailModal(res.data);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load event", "error");
    } finally { setDetailLoading(false); }
  }

  async function handleApprove(e: EventListRes) {
    setApproving(true);
    try {
      await adminEventApi.approveEvent(e.id);
      toast(`${e.title} approved and published`, "success");
      fetchEvents();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setApproving(false); }
  }

  async function handleReject() {
    if (!rejectModal || !rejectReason.trim()) { toast("Rejection reason is required", "error"); return; }
    setApproving(true);
    try {
      await adminEventApi.rejectEvent(rejectModal.id, rejectReason);
      toast(`${rejectModal.title} rejected`, "success");
      setRejectModal(null);
      setRejectReason("");
      fetchEvents();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setApproving(false); }
  }

  async function handleToggleFeatured(e: EventListRes) {
    try {
      await adminEventApi.toggleFeatured(e.id);
      toast(`${e.title} ${e.featured ? "unfeatured" : "featured"}`, "success");
      fetchEvents();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
  }

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">Events</h1>
          <p className="page__subtitle">Oversee all events across the platform</p>
        </div>
      </div>

      <div className="tabs" style={{ flexWrap: "wrap" }}>
        {STATUS_TABS.map((tab) => (
          <button key={tab.label} className={`tabs__tab ${statusFilter === tab.value ? "tabs__tab--active" : ""}`}
            onClick={() => handleTabChange(tab.value)}>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="card">
        <div style={{ padding: "14px 16px" }}>
          <div className="toolbar">
            <div className="search-bar">
              <div className="search-bar__icon"><Icon name="search" size={18} /></div>
              <input type="text" className="form-input" placeholder="Search events…" defaultValue={search} onChange={(e) => handleSearch(e.target.value)} />
            </div>
            <div className="toolbar__right">
              <button className="btn btn--outline btn--sm" onClick={fetchEvents}><Icon name="refresh" size={16} /> Refresh</button>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Event</th><th>Venue</th><th>Dates</th><th>Status</th><th>Booked</th><th style={{ width: 130 }}></th></tr></thead>
            <tbody>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 6 }).map((_, j) => (<td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>))}</tr>
              )) : events.length === 0 ? (
                <tr><td colSpan={6}><div className="empty-state"><Icon name="calendar" size={40} className="empty-state__icon" /><p className="empty-state__text">No events found</p></div></td></tr>
              ) : events.map((e) => (
                <tr key={e.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 14 }}>{e.title}</div>
                        <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>{e.eventTypeName || "—"} · {e.categoryName || "—"}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ fontSize: 13 }}>{e.venueName || "—"}{e.city ? `, ${e.city}` : ""}</td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{fmtDate(e.startDate)} – {fmtDate(e.endDate)}</td>
                  <td><span className={statusBadge(e.status)}>{e.status.replace(/_/g, " ")}</span></td>
                  <td style={{ fontSize: 13 }}>{e.totalBooked}{e.maxCapacity ? ` / ${e.maxCapacity}` : ""}</td>
                  <td>
                    <div className="td--actions">
                      <button className="btn btn--outline btn--sm" onClick={() => openDetail(e.id)} title="View details"><Icon name="eye" size={14} /></button>
                      {e.status === "PENDING_APPROVAL" ? (
                        <>
                          <button className="btn btn--success btn--sm" disabled={approving} onClick={() => handleApprove(e)} title="Approve"><Icon name="check" size={14} /></button>
                          <button className="btn btn--outline btn--sm" style={{ color: "var(--error)" }} onClick={() => { setRejectModal(e); setRejectReason(""); }} title="Reject"><Icon name="x" size={14} /></button>
                        </>
                      ) : (
                        <>
                          <button className="btn btn--outline btn--sm" onClick={() => handleToggleFeatured(e)} title={e.featured ? "Remove from featured" : "Mark as featured"} style={e.featured ? { color: "var(--warning)" } : undefined}><Icon name="star" size={14} filled={e.featured} /></button>
                          <button className="btn btn--outline btn--sm" onClick={() => setStatusModal(e)} title="Force status change"><Icon name="edit" size={14} /></button>
                        </>
                      )}
                    </div>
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

      <Modal open={!!detailModal || detailLoading} onClose={() => setDetailModal(null)} title="Event Details" width="600px">
        {detailLoading ? (
          <div className="skeleton" style={{ height: 200 }} />
        ) : detailModal && (
          <div style={{ display: "grid", gap: 12 }}>
            {([
              ["Title", detailModal.title],
              ["Slug", detailModal.slug],
              ["Status", detailModal.status.replace(/_/g, " ")],
              ["Type", detailModal.eventTypeName || "—"],
              ["Category", detailModal.categoryName || "—"],
              ["Venue", detailModal.venueName || "—"],
              ["Start", `${fmtDate(detailModal.startDate)} ${detailModal.startTime || ""}`],
              ["End", `${fmtDate(detailModal.endDate)} ${detailModal.endTime || ""}`],
              ["Timezone", detailModal.timezone || "—"],
              ["Max Capacity", detailModal.maxCapacity?.toString() || "Unlimited"],
              ["Total Booked", detailModal.totalBooked.toString()],
              ["Total Checked In", detailModal.totalCheckedIn.toString()],
              ["Featured", detailModal.featured ? "Yes" : "No"],
              ["Free", detailModal.free ? "Yes" : "No"],
              ["Public", detailModal.public ? "Yes" : "No"],
              ["Organizer ID", detailModal.organizerId.toString()],
              ["Created", fmtDate(detailModal.createdDate)],
              ...(detailModal.cancellationReason ? [["Cancellation Reason", detailModal.cancellationReason] as [string, string]] : []),
            ] as [string, string][]).map(([l, v]) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: 14, gap: 16 }}>
                <span style={{ color: "var(--text-tertiary)", flexShrink: 0 }}>{l}</span>
                <span style={{ fontWeight: 500, textAlign: "right" }}>{v}</span>
              </div>
            ))}
            {(detailModal.tags ?? []).length > 0 && (
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>Tags</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {(detailModal.tags ?? []).map((t) => <span key={t} className="badge badge--default">{t}</span>)}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ForceStatusModal event={statusModal} onClose={() => setStatusModal(null)} onSuccess={() => { setStatusModal(null); fetchEvents(); }} />

      <Modal open={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject Event">
        <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 16 }}>
          Reject <strong>{rejectModal?.title}</strong> and return it to DRAFT with a reason. The organizer will see your reason and can fix issues before re-submitting.
        </p>
        <div className="form-group">
          <label>Rejection Reason</label>
          <textarea className="form-input" rows={3} placeholder="Explain what needs to be fixed…" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} style={{ resize: "vertical" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button className="btn btn--outline" onClick={() => setRejectModal(null)}>Cancel</button>
          <button className={`btn btn--danger ${approving ? "btn--loading" : ""}`} disabled={approving || !rejectReason.trim()} onClick={handleReject}>Reject Event</button>
        </div>
      </Modal>
    </div>
  );
}

function ForceStatusModal({ event, onClose, onSuccess }: { event: EventListRes | null; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState<ForceStatusChangeReq>({ status: "PUBLISHED", reason: "" });
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (event) setForm({ status: event.status, reason: "" }); }, [event]);

  async function submit() {
    if (!event) return;
    if (!form.reason.trim()) { toast("A reason is required", "error"); return; }
    setLoading(true);
    try {
      await adminEventApi.forceStatus(event.id, form);
      toast(`${event.title} status updated to ${form.status.replace(/_/g, " ")}`, "success");
      onSuccess();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }

  return (
    <Modal open={!!event} onClose={onClose} title="Force Status Change">
      <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 16 }}>
        Override the status of <strong>{event?.title}</strong>. This bypasses the normal event lifecycle — use with care.
      </p>
      <div className="form-group">
        <label>New Status</label>
        <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
          {EVENT_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </select>
      </div>
      <div className="form-group">
        <label>Reason</label>
        <textarea className="form-input" rows={3} placeholder="Reason for this override…" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} style={{ resize: "vertical" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading || !form.reason.trim()} onClick={submit}>Update Status</button>
      </div>
    </Modal>
  );
}
