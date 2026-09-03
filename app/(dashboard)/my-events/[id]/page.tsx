"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { eventApi, eventCloneApi } from "@/lib/api";
import type { EventRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";
import OverviewTab from "./overview-tab";
import TicketsTab from "./tickets-tab";
import ImagesTab from "./images-tab";
import ScheduleTab from "./schedule-tab";
import FaqsTab from "./faqs-tab";
import StaffTab from "./staff-tab";
import BookingsTab from "./bookings-tab";
import { EVENT_TABS } from "@/lib/event-tabs";

function statusBadge(s: string) {
  if (s === "PUBLISHED") return "badge badge--active";
  if (s === "PENDING_APPROVAL") return "badge badge--pending";
  if (s === "SOLD_OUT") return "badge badge--pending";
  if (s === "ONGOING") return "badge badge--customer";
  if (s === "COMPLETED") return "badge badge--admin";
  if (s === "CANCELLED") return "badge badge--rejected";
  return "badge badge--default";
}

function EventManagementHubPageInner() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const eventId = Number(params.id);
  const tab = searchParams.get("tab") ?? "overview";

  const [event, setEvent] = useState<EventRes | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cloneLoading, setCloneLoading] = useState(false);
  const [cloneOpen, setCloneOpen] = useState(false);

  const fetchEvent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await eventApi.getById(eventId);
      setEvent(res.data);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load event", "error");
    } finally { setLoading(false); }
  }, [eventId, toast]);

  useEffect(() => { fetchEvent(); }, [fetchEvent]);

  async function handlePublish() {
    try {
      await eventApi.publish(eventId);
      toast("Event published", "success");
      fetchEvent();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed to publish", "error"); }
  }

  async function handleCancel() {
    if (!cancelReason.trim()) { toast("A reason is required", "error"); return; }
    setCancelLoading(true);
    try {
      await eventApi.cancel(eventId, { reason: cancelReason });
      toast("Event cancelled", "success");
      setCancelOpen(false);
      fetchEvent();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setCancelLoading(false); }
  }

  async function handleClone() {
    setCloneOpen(false);
    setCloneLoading(true);
    try {
      const res = await eventCloneApi.clone(eventId);
      toast("Event cloned successfully! Redirecting to the new draft…", "success");
      setTimeout(() => router.push(`/my-events/${res.data}`), 1200);
    } catch {
      toast("Failed to clone event", "error");
    } finally {
      setCloneLoading(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this draft event? This cannot be undone.")) return;
    try {
      await eventApi.delete(eventId);
      toast("Event deleted", "success");
      router.push("/my-events");
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
  }

  if (loading) {
    return <div className="page"><div className="skeleton" style={{ height: 200 }} /></div>;
  }
  if (!event) {
    return <div className="page"><div className="empty-state"><Icon name="calendar" size={40} className="empty-state__icon" /><p className="empty-state__text">Event not found</p></div></div>;
  }

  const isTerminal = event.status === "CANCELLED" || event.status === "COMPLETED";
  const withinOneDay = (() => {
    const start = new Date(`${event.startDate}T${event.startTime}`);
    return Date.now() + 24 * 60 * 60 * 1000 > start.getTime();
  })();

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <button className="btn btn--outline btn--sm" style={{ marginBottom: 12 }} onClick={() => router.push("/my-events")}>
            <Icon name="chevron-left" size={14} /> Back to My Events
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h1 className="page__title">{event.title}</h1>
            <span className={statusBadge(event.status)}>{event.status.replace(/_/g, " ")}</span>
          </div>
          <p className="page__subtitle">/{event.slug}</p>
        </div>
        <div className="page__actions">
          {event.status === "DRAFT" && (
            <>
              <button className={`btn btn--outline ${cloneLoading ? "btn--loading" : ""}`} disabled={cloneLoading} onClick={() => setCloneOpen(true)}><Icon name="copy" size={16} /> Clone Event</button>
              <button className="btn btn--success" onClick={handlePublish}><Icon name="check" size={16} /> Submit for Approval</button>
            </>
          )}
          {event.status === "PENDING_APPROVAL" && (
            <span style={{ fontSize: 13, color: "var(--text-secondary)", padding: "6px 12px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)" }}>
              Awaiting admin approval
            </span>
          )}
          {event.status === "DRAFT" && event.rejectionReason && (
            <span style={{ fontSize: 12, color: "var(--error)", padding: "6px 12px", background: "var(--error-light, #fef2f2)", borderRadius: "var(--radius-sm)", maxWidth: 280 }}>
              Rejected: {event.rejectionReason}
            </span>
          )}
          {!isTerminal && (
            <button className="btn btn--outline" style={{ color: "var(--error)", borderColor: "var(--error)" }} onClick={() => setCancelOpen(true)}>
              <Icon name="x" size={16} /> Cancel Event
            </button>
          )}
          {event.status === "DRAFT" && (
            <button className="btn btn--outline" style={{ color: "var(--error)", borderColor: "var(--error)" }} onClick={handleDelete}>
              <Icon name="trash" size={16} /> Delete
            </button>
          )}
        </div>
      </div>

      <div className="tabs" style={{ flexWrap: "wrap" }}>
        {EVENT_TABS.filter((t) => !(t.hideWhenFree && event.free)).map((t) => (
          <button
            key={t.key}
            className={`tabs__tab ${tab === t.key ? "tabs__tab--active" : ""}`}
            onClick={() => router.push(`/my-events/${eventId}?tab=${t.key}`)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && <OverviewTab event={event} onUpdated={fetchEvent} />}
      {tab === "tickets" && <TicketsTab eventId={eventId} isFree={event.free} maxCapacity={event.maxCapacity} eventCurrencyId={event.currencyId} eventStartDate={event.startDate} eventStartTime={event.startTime} eventEndDate={event.endDate} eventEndTime={event.endTime} />}
      {tab === "bookings" && <BookingsTab eventId={eventId} />}
      {tab === "images" && <ImagesTab eventId={eventId} />}
      {tab === "schedule" && <ScheduleTab eventId={eventId} />}
      {tab === "faqs" && <FaqsTab eventId={eventId} />}
      {tab === "staff" && <StaffTab eventId={eventId} />}

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel Event">
        <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 16 }}>Cancel <strong>{event.title}</strong>? This cannot be undone.</p>
        <div className="form-group">
          <label>Reason</label>
          <textarea className="form-input" rows={3} placeholder="Reason for cancellation…" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} style={{ resize: "vertical" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button className="btn btn--outline" onClick={() => setCancelOpen(false)}>Back</button>
          <button className={`btn btn--danger ${cancelLoading ? "btn--loading" : ""}`} disabled={cancelLoading || !cancelReason.trim()} onClick={handleCancel}>Cancel Event</button>
        </div>
      </Modal>

      <Modal open={cloneOpen} onClose={() => setCloneOpen(false)} title="Clone Event">
        <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 20 }}>
          Clone <strong>{event.title}</strong>? A draft copy will be created with all tickets, schedule, and FAQs.
        </p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button className="btn btn--outline" onClick={() => setCloneOpen(false)}>Cancel</button>
          <button className={`btn btn--primary ${cloneLoading ? "btn--loading" : ""}`} disabled={cloneLoading} onClick={handleClone}>Clone Event</button>
        </div>
      </Modal>
    </div>
  );
}

export default function EventManagementHubPage() {
  return (
    <Suspense fallback={null}>
      <EventManagementHubPageInner />
    </Suspense>
  );
}
