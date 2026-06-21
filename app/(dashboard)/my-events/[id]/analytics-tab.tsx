"use client";

import { useState, useEffect, useCallback } from "react";
import { eventAnalyticsApi } from "@/lib/api";
import type { EventAnalyticsSummaryRes, CheckinStatsRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

export default function AnalyticsTab({ eventId }: { eventId: number }) {
  const { toast } = useToast();
  const [summary, setSummary] = useState<EventAnalyticsSummaryRes | null>(null);
  const [checkin, setCheckin] = useState<CheckinStatsRes | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [s, c] = await Promise.all([eventAnalyticsApi.getSummary(eventId), eventAnalyticsApi.getCheckinStats(eventId)]);
      setSummary(s.data);
      setCheckin(c.data);
    } catch (err) { toast(err instanceof Error ? err.message : "Failed to load analytics", "error"); }
    finally { setLoading(false); }
  }, [eventId, toast]);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  if (loading) return <div className="card"><div className="card__body"><div className="skeleton" style={{ height: 200 }} /></div></div>;
  if (!summary) return <div className="card"><div className="card__body"><div className="empty-state"><Icon name="bar-chart" size={40} className="empty-state__icon" /><p className="empty-state__text">No analytics available</p></div></div></div>;

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card__label">Total Capacity</div>
          <div className="stat-card__value">{summary.totalCapacity}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Tickets Booked</div>
          <div className="stat-card__value">{summary.totalBooked}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Checked In</div>
          <div className="stat-card__value">{summary.totalCheckedIn}</div>
          <div className="stat-card__sub">{checkin ? `${(checkin.checkinRate * 100).toFixed(0)}% check-in rate` : ""}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Total Revenue</div>
          <div className="stat-card__value">{summary.totalRevenue.toFixed(2)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Staff Assigned</div>
          <div className="stat-card__value">{summary.staffCount}</div>
        </div>
      </div>

      <div className="card">
        <div className="card__header"><h3 style={{ fontSize: 15, fontWeight: 600 }}>Ticket Breakdown</h3></div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Ticket Type</th><th>Category</th><th>Price</th><th>Sold</th><th>Total</th><th>Revenue</th></tr></thead>
            <tbody>
              {summary.ticketBreakdown.length === 0 ? (
                <tr><td colSpan={6}><div className="empty-state"><p className="empty-state__text">No ticket types yet</p></div></td></tr>
              ) : summary.ticketBreakdown.map((t, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 500 }}>{t.ticketTypeName}</td>
                  <td style={{ fontSize: 13 }}>{t.category || "—"}</td>
                  <td style={{ fontSize: 13 }}>{t.price === 0 ? "Free" : t.price.toFixed(2)}</td>
                  <td style={{ fontSize: 13 }}>{t.sold}</td>
                  <td style={{ fontSize: 13 }}>{t.total}</td>
                  <td style={{ fontSize: 13 }}>{t.revenue.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {checkin && checkin.byTicketType.length > 0 && (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card__header"><h3 style={{ fontSize: 15, fontWeight: 600 }}>Check-in by Ticket Type</h3></div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Ticket Type</th><th>Checked In</th><th>Total</th></tr></thead>
              <tbody>
                {checkin.byTicketType.map((t, i) => (
                  <tr key={i}><td style={{ fontWeight: 500 }}>{t.name}</td><td>{t.checkedIn}</td><td>{t.total}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 16 }}>
        Per-day sales trends, check-in timestamps, and per-ticket-type check-in counts will appear here once booking and check-in data is available from the booking service.
      </p>
    </div>
  );
}
