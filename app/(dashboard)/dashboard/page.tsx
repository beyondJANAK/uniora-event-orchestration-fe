"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { dashboardApi } from "@/lib/api";
import type { AdminDashboardRes, OrganizerDashboardRes, DashboardMonthlyTrend, DashboardTopEvent, DashboardStatusBreakdown } from "@/lib/types";
import Icon from "@/components/icon";
import { useToast } from "@/components/toast";

function fmtNPR(n: number) {
  return `NPR ${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function RevenueTrendChart({ data }: { data: DashboardMonthlyTrend[] }) {
  if (data.length === 0) return <div className="empty-state"><p className="empty-state__text">No data yet</p></div>;
  const maxVal = Math.max(...data.map((d) => d.grossRevenue), 1);
  const BAR_W = 32, GAP = 8, H = 120, total = data.length * (BAR_W + GAP);
  return (
    <div style={{ overflowX: "auto" }}>
      <svg width={Math.max(total, 400)} height={H + 50} style={{ display: "block" }}>
        {data.map((p, i) => {
          const barH = Math.max(4, Math.round((p.grossRevenue / maxVal) * H));
          const feeH = Math.max(0, Math.round((p.platformFees / maxVal) * H));
          const x = i * (BAR_W + GAP);
          return (
            <g key={p.month}>
              <title>{p.month}: {p.bookingCount} bookings · {fmtNPR(p.grossRevenue)}</title>
              <rect x={x} y={H - barH} width={BAR_W} height={barH} rx={3} fill="var(--accent)" opacity={0.7} />
              <rect x={x} y={H - feeH} width={BAR_W} height={feeH} rx={3} fill="var(--accent)" />
              <text x={x + BAR_W / 2} y={H + 14} textAnchor="middle" fontSize={9} fill="var(--text-secondary)">{p.month.slice(5)}/{p.month.slice(2, 4)}</text>
              <text x={x + BAR_W / 2} y={H + 26} textAnchor="middle" fontSize={8} fill="var(--text-tertiary)">{p.bookingCount}bk</text>
            </g>
          );
        })}
        <line x1={0} y1={H} x2={Math.max(total, 400)} y2={H} stroke="var(--border)" strokeWidth={1} />
      </svg>
      <div style={{ display: "flex", gap: 16, marginTop: 6 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
          <span style={{ width: 12, height: 12, background: "var(--accent)", opacity: 0.7, borderRadius: 2, display: "inline-block" }} /> Gross revenue
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
          <span style={{ width: 12, height: 12, background: "var(--accent)", borderRadius: 2, display: "inline-block" }} /> Platform fees (overlap)
        </span>
      </div>
    </div>
  );
}

function StatusChart({ data }: { data: DashboardStatusBreakdown[] }) {
  const total = data.reduce((s, r) => s + r.count, 0) || 1;
  const colors: Record<string, string> = {
    PUBLISHED: "#3b82f6", ONGOING: "#22c55e", SOLD_OUT: "#f59e0b",
    COMPLETED: "#6b7280", DRAFT: "#d1d5db", CANCELLED: "#ef4444",
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {data.map((r) => (
        <div key={r.status}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
            <span style={{ textTransform: "capitalize" }}>{r.status.replace(/_/g, " ").toLowerCase()}</span>
            <span style={{ fontWeight: 600 }}>{r.count}</span>
          </div>
          <div style={{ height: 6, background: "var(--bg-subtle)", borderRadius: 3 }}>
            <div style={{ height: 6, background: colors[r.status] || "var(--accent)", borderRadius: 3, width: `${(r.count / total) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function TopEventsTable({ data }: { data: DashboardTopEvent[] }) {
  if (data.length === 0) return <div className="empty-state"><p className="empty-state__text">No events with bookings yet</p></div>;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr><th>#</th><th>Event</th><th>Bookings</th><th>Revenue</th></tr>
        </thead>
        <tbody>
          {data.map((e, i) => (
            <tr key={e.eventId}>
              <td style={{ color: "var(--text-tertiary)", fontSize: 12 }}>{i + 1}</td>
              <td style={{ fontWeight: 500, fontSize: 14 }}>{e.eventTitle}</td>
              <td style={{ fontSize: 13 }}>{e.confirmedBookings}</td>
              <td style={{ fontSize: 13, fontWeight: 500 }}>{fmtNPR(e.grossRevenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AdminDashboard() {
  const { toast } = useToast();
  const [data, setData] = useState<AdminDashboardRes | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi.getAdminDashboard()
      .then((res) => setData(res.data))
      .catch((err) => toast(err instanceof Error ? err.message : "Failed to load dashboard", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return (
    <div style={{ display: "grid", gap: 20 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16 }}>
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 100, borderRadius: 8 }} />)}
      </div>
      <div className="skeleton" style={{ height: 220, borderRadius: 8 }} />
    </div>
  );

  if (!data) return null;

  return (
    <>
      <div className="stats-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-card__label">Total Events</div>
          <div className="stat-card__value">{data.totalEvents}</div>
          <div className="stat-card__sub">{data.activeEvents} active · {data.completedEvents} completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Total Bookings</div>
          <div className="stat-card__value">{data.totalBookings}</div>
          <div className="stat-card__sub">{data.confirmedBookings} confirmed</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Gross Revenue</div>
          <div className="stat-card__value">{fmtNPR(data.totalRevenue)}</div>
          <div className="stat-card__sub">{fmtNPR(data.platformFees)} platform fees</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Pending Payouts</div>
          <div className="stat-card__value">{fmtNPR(data.pendingPayouts)}</div>
          <div className="stat-card__sub">Organizer earnings due</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card__header"><h2 className="card__title">Monthly Revenue (Last 6 Months)</h2></div>
        <div className="card__body"><RevenueTrendChart data={data.monthlyTrend} /></div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 24 }}>
        <div className="card">
          <div className="card__header"><h2 className="card__title">Events by Status</h2></div>
          <div className="card__body">
            {data.eventsByStatus.length === 0
              ? <div className="empty-state"><p className="empty-state__text">No events yet</p></div>
              : <StatusChart data={data.eventsByStatus} />}
          </div>
        </div>
        <div className="card">
          <div className="card__header">
            <h2 className="card__title">Top Events by Revenue</h2>
          </div>
          <TopEventsTable data={data.topEvents} />
        </div>
      </div>
    </>
  );
}

function OrganizerDashboard() {
  const { toast } = useToast();
  const [data, setData] = useState<OrganizerDashboardRes | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi.getOrganizerDashboard()
      .then((res) => setData(res.data))
      .catch((err) => toast(err instanceof Error ? err.message : "Failed to load dashboard", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return (
    <div style={{ display: "grid", gap: 20 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16 }}>
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 100, borderRadius: 8 }} />)}
      </div>
      <div className="skeleton" style={{ height: 220, borderRadius: 8 }} />
    </div>
  );

  if (!data) return null;

  return (
    <>
      <div className="stats-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-card__label">My Events</div>
          <div className="stat-card__value">{data.totalEvents}</div>
          <div className="stat-card__sub">{data.activeEvents} active · {data.completedEvents} completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Total Bookings</div>
          <div className="stat-card__value">{data.totalBookings}</div>
          <div className="stat-card__sub">{data.confirmedBookings} confirmed</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Gross Revenue</div>
          <div className="stat-card__value">{fmtNPR(data.grossRevenue)}</div>
          <div className="stat-card__sub">{fmtNPR(data.platformFees)} platform fees</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Net Earnings</div>
          <div className="stat-card__value">{fmtNPR(data.netRevenue)}</div>
          <div className="stat-card__sub">{fmtNPR(data.pendingPayout)} pending payout</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card__header"><h2 className="card__title">Monthly Revenue (Last 6 Months)</h2></div>
        <div className="card__body"><RevenueTrendChart data={data.monthlyTrend} /></div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 24 }}>
        <div className="card">
          <div className="card__header"><h2 className="card__title">My Events by Status</h2></div>
          <div className="card__body">
            {data.eventsByStatus.length === 0
              ? <div className="empty-state"><p className="empty-state__text">No events yet</p></div>
              : <StatusChart data={data.eventsByStatus} />}
          </div>
        </div>
        <div className="card">
          <div className="card__header"><h2 className="card__title">Top Events by Revenue</h2></div>
          <TopEventsTable data={data.topEvents} />
        </div>
      </div>
    </>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.userType === "SUPER_ADMIN";

  return (
    <div className="page">
      <div className="page__header">
        <h1 className="page__title">Dashboard</h1>
        <p className="page__subtitle">Welcome back, {user?.fullName}</p>
      </div>
      {isAdmin ? <AdminDashboard /> : <OrganizerDashboard />}
    </div>
  );
}
