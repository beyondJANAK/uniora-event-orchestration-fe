"use client";

import { useState, useEffect, useCallback } from "react";
import { eventAnalyticsApi } from "@/lib/api";
import type { EventAnalyticsSummaryRes, CheckinStatsRes, SalesTrendPointRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

function SalesTrendChart({ data }: { data: SalesTrendPointRes[] }) {
  if (data.length === 0) {
    return (
      <div className="empty-state" style={{ padding: "32px 0" }}>
        <Icon name="bar-chart" size={32} className="empty-state__icon" />
        <p className="empty-state__text">No sales data yet</p>
      </div>
    );
  }

  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);
  const BAR_W = 22;
  const GAP = 6;
  const H = 80;
  const totalW = data.length * (BAR_W + GAP);

  return (
    <div style={{ overflowX: "auto" }}>
      <svg width={Math.max(totalW, 400)} height={H + 48} style={{ display: "block" }}>
        {data.map((point, i) => {
          const barH = Math.round((point.revenue / maxRevenue) * H);
          const x = i * (BAR_W + GAP);
          const y = H - barH;
          const label = point.date.slice(5); // MM-DD
          return (
            <g key={point.date}>
              <title>{point.date}: {point.ticketsSold} tickets, NPR {point.revenue.toFixed(2)}</title>
              <rect x={x} y={y} width={BAR_W} height={barH} rx={3} fill="var(--accent)" opacity={0.85} />
              <text x={x + BAR_W / 2} y={H + 14} textAnchor="middle" fontSize={9} fill="var(--text-secondary)">{label}</text>
              {barH > 16 && (
                <text x={x + BAR_W / 2} y={y + 12} textAnchor="middle" fontSize={9} fill="#fff">{point.ticketsSold}</text>
              )}
            </g>
          );
        })}
        <line x1={0} y1={H} x2={Math.max(totalW, 400)} y2={H} stroke="var(--border)" strokeWidth={1} />
      </svg>
      <p style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 4 }}>
        Bar height = revenue · number inside bar = tickets sold · hover for details
      </p>
    </div>
  );
}

export default function AnalyticsTab({ eventId }: { eventId: number }) {
  const { toast } = useToast();
  const [summary, setSummary] = useState<EventAnalyticsSummaryRes | null>(null);
  const [checkin, setCheckin] = useState<CheckinStatsRes | null>(null);
  const [trend, setTrend] = useState<SalesTrendPointRes[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [s, c, t] = await Promise.all([
        eventAnalyticsApi.getSummary(eventId),
        eventAnalyticsApi.getCheckinStats(eventId),
        eventAnalyticsApi.getSalesTrend(eventId),
      ]);
      setSummary(s.data);
      setCheckin(c.data);
      setTrend(t.data || []);
    } catch (err) { toast(err instanceof Error ? err.message : "Failed to load analytics", "error"); }
    finally { setLoading(false); }
  }, [eventId, toast]);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  if (loading) return <div className="card"><div className="card__body"><div className="skeleton" style={{ height: 200 }} /></div></div>;
  if (!summary) return <div className="card"><div className="card__body"><div className="empty-state"><Icon name="bar-chart" size={40} className="empty-state__icon" /><p className="empty-state__text">No analytics available</p></div></div></div>;

  return (
    <div>
      <div className="stats-grid stats-grid--compact">
        <div className="stat-card stat-card--compact">
          <div className="stat-card__label">Total Capacity</div>
          <div className="stat-card__value">{summary.totalCapacity}</div>
        </div>
        <div className="stat-card stat-card--compact">
          <div className="stat-card__label">Tickets Booked</div>
          <div className="stat-card__value">{summary.totalBooked}</div>
        </div>
        <div className="stat-card stat-card--compact">
          <div className="stat-card__label">Checked In</div>
          <div className="stat-card__value">{summary.totalCheckedIn}</div>
          <div className="stat-card__sub">{checkin ? `${(checkin.checkinRate * 100).toFixed(0)}% rate` : ""}</div>
        </div>
        <div className="stat-card stat-card--compact">
          <div className="stat-card__label">Revenue</div>
          <div className="stat-card__value">{summary.totalRevenue.toFixed(2)}</div>
        </div>
        <div className="stat-card stat-card--compact">
          <div className="stat-card__label">Staff</div>
          <div className="stat-card__value">{summary.staffCount}</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="card__header" style={{ padding: "10px 14px" }}><h3 style={{ fontSize: 13, fontWeight: 600 }}>Daily Sales Trend</h3></div>
        <div className="card__body" style={{ padding: 14 }}>
          <SalesTrendChart data={trend} />
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="card__header" style={{ padding: "10px 14px" }}><h3 style={{ fontSize: 13, fontWeight: 600 }}>Ticket Breakdown</h3></div>
        <div className="table-wrap">
          <table className="table" style={{ fontSize: 12.5 }}>
            <thead><tr><th>Ticket Type</th><th>Category</th><th>Price</th><th>Sold</th><th>Total</th><th>Revenue</th></tr></thead>
            <tbody>
              {summary.ticketBreakdown.length === 0 ? (
                <tr><td colSpan={6}><div className="empty-state"><p className="empty-state__text">No ticket types yet</p></div></td></tr>
              ) : summary.ticketBreakdown.map((t, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 500 }}>{t.ticketTypeName}</td>
                  <td>{t.category || "—"}</td>
                  <td>{t.price === 0 ? "Free" : t.price.toFixed(2)}</td>
                  <td>{t.sold}</td>
                  <td>{t.total}</td>
                  <td>{t.revenue.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {checkin && checkin.byTicketType.length > 0 && (
        <div className="card" style={{ marginTop: 14 }}>
          <div className="card__header" style={{ padding: "10px 14px" }}><h3 style={{ fontSize: 13, fontWeight: 600 }}>Check-in by Ticket Type</h3></div>
          <div className="table-wrap">
            <table className="table" style={{ fontSize: 12.5 }}>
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
    </div>
  );
}
