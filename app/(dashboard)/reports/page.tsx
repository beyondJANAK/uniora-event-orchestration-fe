"use client";

import { useState, useEffect } from "react";
import { reportApi } from "@/lib/api";
import type {
  PlatformOverviewRes, MonthlyRevenueRes, TopEventRes,
  CategoryBreakdownRes, BookingStatusBreakdownRes
} from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

function RevenueTrendChart({ data }: { data: MonthlyRevenueRes[] }) {
  if (data.length === 0) return <div className="empty-state"><p className="empty-state__text">No revenue data yet</p></div>;

  const maxRevenue = Math.max(...data.map((d) => d.grossRevenue), 1);
  const BAR_W = 36;
  const GAP = 10;
  const H = 140;
  const totalW = data.length * (BAR_W + GAP);

  return (
    <div style={{ overflowX: "auto" }}>
      <svg width={Math.max(totalW, 500)} height={H + 60} style={{ display: "block" }}>
        {data.map((point, i) => {
          const grossH = Math.round((point.grossRevenue / maxRevenue) * H);
          const feeH = Math.round((point.platformFees / maxRevenue) * H);
          const x = i * (BAR_W + GAP);

          return (
            <g key={point.month}>
              <title>{point.month}: {point.bookingCount} bookings, NPR {point.grossRevenue.toFixed(2)} gross</title>
              <rect x={x} y={H - grossH} width={BAR_W} height={grossH} rx={2} fill="var(--accent)" opacity={0.7} />
              <rect x={x} y={H - feeH} width={BAR_W} height={feeH} rx={2} fill="var(--accent)" />
              <text x={x + BAR_W / 2} y={H + 16} textAnchor="middle" fontSize={9} fill="var(--text-secondary)">{point.month.slice(5)}/{point.month.slice(2, 4)}</text>
              <text x={x + BAR_W / 2} y={H + 30} textAnchor="middle" fontSize={8} fill="var(--text-tertiary)">{point.bookingCount}bk</text>
            </g>
          );
        })}
        <line x1={0} y1={H} x2={Math.max(totalW, 500)} y2={H} stroke="var(--border)" strokeWidth={1} />
      </svg>
      <div style={{ display: "flex", gap: 16, marginTop: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
          <div style={{ width: 12, height: 12, background: "var(--accent)", opacity: 0.7, borderRadius: 2 }} /> Gross revenue
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
          <div style={{ width: 12, height: 12, background: "var(--accent)", borderRadius: 2 }} /> Platform fees (overlap)
        </div>
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const { toast } = useToast();
  const [overview, setOverview] = useState<PlatformOverviewRes | null>(null);
  const [trend, setTrend] = useState<MonthlyRevenueRes[]>([]);
  const [topEvents, setTopEvents] = useState<TopEventRes[]>([]);
  const [categories, setCategories] = useState<CategoryBreakdownRes[]>([]);
  const [statusBreakdown, setStatusBreakdown] = useState<BookingStatusBreakdownRes[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      reportApi.getOverview(),
      reportApi.getRevenueTrend(),
      reportApi.getTopEvents(),
      reportApi.getCategoryBreakdown(),
      reportApi.getBookingStatusBreakdown(),
    ]).then(([ov, tr, te, cat, sb]) => {
      setOverview(ov.data);
      setTrend(tr.data || []);
      setTopEvents(te.data || []);
      setCategories(cat.data || []);
      setStatusBreakdown(sb.data || []);
    }).catch((err) => {
      toast(err instanceof Error ? err.message : "Failed to load reports", "error");
    }).finally(() => setLoading(false));
  }, [toast]);

  const totalBookingsForPct = statusBreakdown.reduce((s, r) => s + r.count, 0) || 1;

  return (
    <div className="page">
      <div className="page__header">
        <h1 className="page__title">Reports</h1>
        <p className="page__subtitle">Platform-wide analytics and revenue insights</p>
      </div>

      {loading ? (
        <div style={{ display: "grid", gap: 20 }}>
          <div className="skeleton" style={{ height: 120, borderRadius: 8 }} />
          <div className="skeleton" style={{ height: 240, borderRadius: 8 }} />
        </div>
      ) : !overview ? (
        <div className="card"><div className="card__body">
          <div className="empty-state"><Icon name="bar-chart" size={40} className="empty-state__icon" /><p className="empty-state__text">Could not load report data</p></div>
        </div></div>
      ) : (
        <>
          {/* Overview stats */}
          <div className="stats-grid" style={{ marginBottom: 24 }}>
            <div className="stat-card">
              <div className="stat-card__label">Total Events</div>
              <div className="stat-card__value">{overview.totalEvents}</div>
              <div className="stat-card__sub">{overview.publishedEvents} published · {overview.completedEvents} completed</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Total Bookings</div>
              <div className="stat-card__value">{overview.totalBookings}</div>
              <div className="stat-card__sub">{overview.confirmedBookings} confirmed</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Gross Revenue</div>
              <div className="stat-card__value">NPR {overview.totalGrossRevenue.toFixed(0)}</div>
              <div className="stat-card__sub">NPR {overview.totalPlatformFees.toFixed(0)} platform fees</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Pending Organizer Earnings</div>
              <div className="stat-card__value">NPR {overview.pendingOrganizerEarnings.toFixed(0)}</div>
              <div className="stat-card__sub">{overview.totalPayouts} payout(s) recorded</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Cancellations</div>
              <div className="stat-card__value">{overview.cancelledBookings}</div>
              <div className="stat-card__sub">{overview.refundedBookings} refunded</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Total Paid Out</div>
              <div className="stat-card__value">NPR {overview.totalOrganizerPayouts.toFixed(0)}</div>
              <div className="stat-card__sub">to organizers</div>
            </div>
          </div>

          {/* Revenue trend */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card__header"><h2 className="card__title">Monthly Revenue (Last 12 Months)</h2></div>
            <div className="card__body">
              <RevenueTrendChart data={trend} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 24 }}>
            {/* Booking status breakdown */}
            <div className="card">
              <div className="card__header"><h2 className="card__title">Booking Status Breakdown</h2></div>
              <div className="card__body">
                {statusBreakdown.map((row) => (
                  <div key={row.status} style={{ marginBottom: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                      <span style={{ textTransform: "capitalize" }}>{row.status.replace(/_/g, " ").toLowerCase()}</span>
                      <span style={{ fontWeight: 600 }}>{row.count}</span>
                    </div>
                    <div style={{ height: 6, background: "var(--bg-subtle)", borderRadius: 3 }}>
                      <div style={{ height: 6, background: "var(--accent)", borderRadius: 3, width: `${(row.count / totalBookingsForPct) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Category breakdown */}
            <div className="card">
              <div className="card__header"><h2 className="card__title">Revenue by Category</h2></div>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Category</th><th>Events</th><th>Bookings</th><th>Revenue</th></tr></thead>
                  <tbody>
                    {categories.length === 0 ? (
                      <tr><td colSpan={4}><div className="empty-state"><p className="empty-state__text">No data</p></div></td></tr>
                    ) : categories.map((cat) => (
                      <tr key={cat.categoryName}>
                        <td style={{ fontWeight: 500, fontSize: 13 }}>{cat.categoryName}</td>
                        <td style={{ fontSize: 13 }}>{cat.eventCount}</td>
                        <td style={{ fontSize: 13 }}>{cat.bookingCount}</td>
                        <td style={{ fontSize: 13 }}>{cat.revenue.toFixed(0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Top events */}
          <div className="card">
            <div className="card__header"><h2 className="card__title">Top Events by Revenue</h2></div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Event</th><th>Confirmed Bookings</th><th>Gross Revenue</th><th>Platform Fees</th></tr></thead>
                <tbody>
                  {topEvents.length === 0 ? (
                    <tr><td colSpan={4}><div className="empty-state"><Icon name="calendar" size={32} className="empty-state__icon" /><p className="empty-state__text">No booking data yet</p></div></td></tr>
                  ) : topEvents.map((e, i) => (
                    <tr key={e.eventId}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontSize: 12, color: "var(--text-tertiary)", minWidth: 18 }}>#{i + 1}</span>
                          <span style={{ fontWeight: 500, fontSize: 14 }}>{e.eventTitle}</span>
                        </div>
                      </td>
                      <td style={{ fontSize: 13 }}>{e.confirmedBookings}</td>
                      <td style={{ fontSize: 13, fontWeight: 500 }}>NPR {e.grossRevenue.toFixed(0)}</td>
                      <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>NPR {e.platformFees.toFixed(0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
