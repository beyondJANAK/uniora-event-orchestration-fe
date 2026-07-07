"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { waitlistApi } from "@/lib/api";
import type { WaitlistEntryRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

const STATUS_LABELS: Record<string, string> = {
  WAITING: "Waiting",
  NOTIFIED: "Spot Available!",
  CONVERTED: "Booked",
  CANCELLED: "Left",
};

export default function WaitlistPage() {
  const { toast } = useToast();
  const [entries, setEntries] = useState<WaitlistEntryRes[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    waitlistApi.getMyEntries().then((r) => setEntries(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  async function handleLeave(eventId: number) {
    if (!window.confirm("Leave this waitlist?")) return;
    try {
      await waitlistApi.leave(eventId);
      setEntries((prev) => prev.map((e) => e.eventId === eventId ? { ...e, status: "CANCELLED" as const } : e));
      toast("Left waitlist", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to leave waitlist", "error");
    }
  }

  const active = entries.filter((e) => e.status !== "CANCELLED" && e.status !== "CONVERTED");
  const past = entries.filter((e) => e.status === "CANCELLED" || e.status === "CONVERTED");

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">My Waitlist</h1>
          <p className="page__subtitle">Events you are waiting to get a spot for</p>
        </div>
      </div>

      {loading ? (
        <div className="card"><div className="card__body">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 60, marginBottom: 12 }} />)}</div></div>
      ) : active.length === 0 && past.length === 0 ? (
        <div className="card">
          <div className="card__body">
            <div className="empty-state">
              <Icon name="clock" size={40} className="empty-state__icon" />
              <p className="empty-state__text">You are not on any waitlists</p>
              <p className="empty-state__hint">When an event sells out, you can join its waitlist and be notified when a spot opens up.</p>
            </div>
          </div>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <div className="card" style={{ marginBottom: 24 }}>
              <div className="card__header"><h3 style={{ fontSize: 15, fontWeight: 600 }}>Active</h3></div>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Event</th><th>Position</th><th>Status</th><th>Joined</th><th></th></tr></thead>
                  <tbody>
                    {active.map((e) => (
                      <tr key={e.id}>
                        <td>
                          {e.eventSlug ? (
                            <Link href={`/events/${e.eventSlug}`} style={{ fontWeight: 600 }}>{e.eventTitle}</Link>
                          ) : <span style={{ fontWeight: 600 }}>{e.eventTitle}</span>}
                        </td>
                        <td>#{e.position}</td>
                        <td>
                          <span className={`badge ${e.status === "NOTIFIED" ? "badge--pending" : "badge--default"}`}>
                            {STATUS_LABELS[e.status] || e.status}
                          </span>
                          {e.status === "NOTIFIED" && (
                            <p style={{ fontSize: 11, color: "var(--accent)", marginTop: 2 }}>A spot opened! Book now before it fills up.</p>
                          )}
                        </td>
                        <td style={{ fontSize: 13 }}>{new Date(e.createdDate).toLocaleDateString()}</td>
                        <td>
                          {e.status === "WAITING" && (
                            <button className="btn btn--outline btn--sm" style={{ color: "var(--error)" }} onClick={() => handleLeave(e.eventId)}>Leave</button>
                          )}
                          {e.status === "NOTIFIED" && e.eventSlug && (
                            <Link href={`/events/${e.eventSlug}`} className="btn btn--primary btn--sm">Book Now</Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {past.length > 0 && (
            <div className="card">
              <div className="card__header"><h3 style={{ fontSize: 15, fontWeight: 600, color: "var(--text-secondary)" }}>History</h3></div>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Event</th><th>Status</th><th>Joined</th></tr></thead>
                  <tbody>
                    {past.map((e) => (
                      <tr key={e.id}>
                        <td>{e.eventTitle}</td>
                        <td><span className="badge badge--inactive">{STATUS_LABELS[e.status] || e.status}</span></td>
                        <td style={{ fontSize: 13 }}>{new Date(e.createdDate).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
