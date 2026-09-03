"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { reportApi, BASE_URL, getAccessToken } from "@/lib/api";
import type {
  EventReportRow, BookingReportRow, RevenueReportRow, PayoutReportRow,
  PlatformOverviewRes, MonthlyRevenueRes, TopEventRes, CategoryBreakdownRes, BookingStatusBreakdownRes,
} from "@/lib/types";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import { generateUuid } from "@/lib/uuid";

function fmtNPR(n: number | null | undefined) {
  if (n == null) return "NPR 0";
  return `NPR ${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function fmtDate(s: string | null | undefined) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function fmtDateTime(s: string | null | undefined) {
  if (!s) return "—";
  return new Date(s).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

// ── Export button ────────────────────────────────────────────────
function ExportButton({ tab, filter }: { tab: string; filter: { searchValue: string; status: string } }) {
  const { toast } = useToast();
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    const token = getAccessToken();
    const headers: Record<string, string> = {
      URN: generateUuid(),
      deviceId: "WEB_ADMIN_PORTAL",
      "Content-Type": "application/json",
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const REPORT_PATH = "/report/api/v1";
    let url: string;
    let body: string | null = null;
    let method = "GET";

    if (tab === "events") {
      url = `${BASE_URL}${REPORT_PATH}/reports/events/export`;
      body = JSON.stringify({ searchValue: filter.searchValue, status: filter.status || null });
      method = "POST";
    } else if (tab === "bookings") {
      url = `${BASE_URL}${REPORT_PATH}/reports/bookings/export`;
      body = JSON.stringify({ searchValue: filter.searchValue, status: filter.status || null });
      method = "POST";
    } else if (tab === "payouts") {
      url = `${BASE_URL}${REPORT_PATH}/reports/payouts/export`;
    } else {
      url = `${BASE_URL}${REPORT_PATH}/reports/revenue/export`;
    }

    try {
      const res = await fetch(url, { method, headers, body: body ?? undefined });
      if (!res.ok) throw new Error(`Export failed (${res.status})`);
      const blob = await res.blob();
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `${tab}-report.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(href);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Export failed", "error");
    } finally {
      setExporting(false);
    }
  }

  return (
    <button
      className={`btn btn--outline btn--sm${exporting ? " btn--loading" : ""}`}
      onClick={handleExport}
      disabled={exporting}
    >
      <Icon name="download" size={15} /> Export Excel
    </button>
  );
}

// ── Badge helpers ────────────────────────────────────────────────
function statusBadge(s: string) {
  switch (s) {
    case "PUBLISHED": return "active";
    case "ONGOING":   return "verified";
    case "CANCELLED": return "inactive";
    case "COMPLETED": return "pending";
    default:          return "pending";
  }
}

function bookingBadge(s: string) {
  switch (s) {
    case "CONFIRMED": return "active";
    case "CANCELLED": return "inactive";
    case "REFUNDED":  return "pending";
    case "EXPIRED":   return "inactive";
    default:          return "pending";
  }
}

// ── Overview tab (charts) ──────────────────────────────────────────
// Fixed categorical hue order (validated CVD-safe adjacent pairing) - never cycled per-render.
const CATEGORICAL_COLORS = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#4a3aa7", "#e34948"];
const OTHER_COLOR = "#898781";
const SEQUENTIAL_BLUE = "#2a78d6";

const STATUS_COLORS: Record<string, string> = {
  CONFIRMED: "var(--success)",
  CANCELLED: "var(--error)",
  REFUNDED: "var(--warning)",
  EXPIRED: "var(--text-tertiary)",
};

function fmtCompactNPR(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(Math.round(n));
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: "16px 18px", background: "var(--surface)" }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 14 }}>{title}</div>
      {children}
    </div>
  );
}

function EmptyChart({ label }: { label: string }) {
  return <div style={{ padding: "32px 0", textAlign: "center", color: "var(--text-tertiary)", fontSize: 13 }}>{label}</div>;
}

// Line + area chart for a single magnitude series over time, with a hover crosshair + tooltip.
function RevenueTrendChart({ data }: { data: MonthlyRevenueRes[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (data.length === 0) return <EmptyChart label="No revenue data yet" />;

  const W = 680, H = 220, ML = 50, MR = 12, MT = 12, MB = 28;
  const plotW = W - ML - MR, plotH = H - MT - MB;
  const maxVal = Math.max(...data.map((d) => d.grossRevenue), 1) * 1.15;
  const n = data.length;
  const x = (i: number) => ML + (n > 1 ? (i / (n - 1)) * plotW : plotW / 2);
  const y = (v: number) => MT + plotH - (v / maxVal) * plotH;

  const linePath = data.map((d, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(d.grossRevenue)}`).join(" ");
  const areaPath = `${linePath} L ${x(n - 1)} ${MT + plotH} L ${x(0)} ${MT + plotH} Z`;
  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  function handleMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    let nearest = 0, bestDist = Infinity;
    for (let i = 0; i < n; i++) {
      const dist = Math.abs(x(i) - relX);
      if (dist < bestDist) { bestDist = dist; nearest = i; }
    }
    setHoverIdx(nearest);
  }

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;
  const tooltipLeft = hoverIdx !== null && x(hoverIdx) > W - 140;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", overflow: "visible" }}
      onMouseMove={handleMove} onMouseLeave={() => setHoverIdx(null)}>
      {gridLines.map((g) => (
        <g key={g}>
          <line x1={ML} x2={W - MR} y1={MT + plotH * (1 - g)} y2={MT + plotH * (1 - g)} stroke="var(--border)" strokeWidth={1} />
          <text x={ML - 8} y={MT + plotH * (1 - g) + 4} textAnchor="end" fontSize={10} fill="var(--text-tertiary)">
            {fmtCompactNPR(maxVal * g)}
          </text>
        </g>
      ))}
      <path d={areaPath} fill={SEQUENTIAL_BLUE} opacity={0.12} stroke="none" />
      <path d={linePath} fill="none" stroke={SEQUENTIAL_BLUE} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      {data.map((d, i) => (
        <circle key={d.month} cx={x(i)} cy={y(d.grossRevenue)} r={i === hoverIdx ? 5 : 3.5}
          fill="var(--surface)" stroke={SEQUENTIAL_BLUE} strokeWidth={2} />
      ))}
      {data.map((d, i) => (
        (n <= 8 || i % Math.ceil(n / 8) === 0) && (
          <text key={d.month} x={x(i)} y={H - 8} textAnchor="middle" fontSize={10} fill="var(--text-tertiary)">{d.month}</text>
        )
      ))}
      {hoverIdx !== null && (
        <line x1={x(hoverIdx)} x2={x(hoverIdx)} y1={MT} y2={MT + plotH} stroke="var(--border-strong)" strokeWidth={1} strokeDasharray="3,3" />
      )}
      {hovered && (
        <g transform={`translate(${tooltipLeft ? x(hoverIdx!) - 132 : x(hoverIdx!) + 10}, ${MT + 4})`}>
          <rect width={122} height={44} rx={6} fill="var(--surface)" stroke="var(--border)" />
          <text x={10} y={17} fontSize={11} fontWeight={600} fill="var(--text)">{hovered.month}</text>
          <text x={10} y={33} fontSize={11} fill="var(--text-secondary)">{fmtNPR(hovered.grossRevenue)}</text>
        </g>
      )}
    </svg>
  );
}

// Ranked horizontal bar chart - single hue (magnitude/ranking, not identity).
function TopEventsChart({ data }: { data: TopEventRes[] }) {
  if (data.length === 0) return <EmptyChart label="No event revenue yet" />;
  const rows = data.slice(0, 8);
  const maxVal = Math.max(...rows.map((r) => r.grossRevenue), 1);
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {rows.map((r) => (
        <div key={r.eventId} style={{ display: "grid", gridTemplateColumns: "140px 1fr auto", gap: 10, alignItems: "center" }}>
          <span style={{ fontSize: 12, color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={r.eventTitle}>
            {r.eventTitle}
          </span>
          <div style={{ background: "var(--bg-subtle)", borderRadius: 4, height: 16, position: "relative" }}>
            <div
              style={{ width: `${(r.grossRevenue / maxVal) * 100}%`, minWidth: 4, height: "100%", background: SEQUENTIAL_BLUE, borderRadius: 4, transition: "width .2s" }}
              title={`${r.eventTitle}: ${fmtNPR(r.grossRevenue)} (${r.confirmedBookings} bookings)`}
            />
          </div>
          <span style={{ fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{fmtCompactNPR(r.grossRevenue)}</span>
        </div>
      ))}
    </div>
  );
}

// Vertical bar chart - categorical identity (each category gets a fixed, distinct hue) + legend.
function CategoryBreakdownChart({ data }: { data: CategoryBreakdownRes[] }) {
  if (data.length === 0) return <EmptyChart label="No category data yet" />;
  // Cap at 7 direct categorical slots; fold any remainder into one "Other" bucket rather than
  // silently dropping it (an 8th+ hue can't clear the CVD-safe adjacent pairing).
  let capped = data.slice(0, 7);
  const overflow = data.slice(7);
  if (overflow.length > 0) {
    capped = [...capped, {
      categoryName: "Other",
      revenue: overflow.reduce((s, c) => s + c.revenue, 0),
      eventCount: overflow.reduce((s, c) => s + c.eventCount, 0),
      bookingCount: overflow.reduce((s, c) => s + c.bookingCount, 0),
    }];
  }
  const colorFor = (i: number) => i < CATEGORICAL_COLORS.length ? CATEGORICAL_COLORS[i] : OTHER_COLOR;
  // 15% headroom (matches RevenueTrendChart) so the tallest bar's value label never crowds the
  // top edge of the viewBox, plus an explicit MT top margin reserved in the height calc itself.
  const maxVal = Math.max(...capped.map((c) => c.revenue), 1) * 1.15;
  const W = 680, H = 200, MT = 20, barGap = 14;
  const barW = (W - barGap * (capped.length + 1)) / capped.length;

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", overflow: "visible" }}>
        {capped.map((c, i) => {
          const h = (c.revenue / maxVal) * (H - 22 - MT);
          const xPos = barGap + i * (barW + barGap);
          return (
            <g key={c.categoryName}>
              <rect x={xPos} y={H - 22 - h} width={barW} height={h} rx={4} fill={colorFor(i)}>
                <title>{`${c.categoryName}: ${fmtNPR(c.revenue)} · ${c.eventCount} events · ${c.bookingCount} bookings`}</title>
              </rect>
              <text x={xPos + barW / 2} y={H - 22 - h - 6} textAnchor="middle" fontSize={10} fontWeight={600} fill="var(--text)">
                {fmtCompactNPR(c.revenue)}
              </text>
            </g>
          );
        })}
        <line x1={0} x2={W} y1={H - 22} y2={H - 22} stroke="var(--border-strong)" strokeWidth={1} />
      </svg>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px", marginTop: 10 }}>
        {capped.map((c, i) => (
          <div key={c.categoryName} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: colorFor(i), flexShrink: 0 }} />
            {c.categoryName}
          </div>
        ))}
      </div>
    </div>
  );
}

// Horizontal bar chart - status is semantic state, so colors reuse the app's existing badge palette.
function BookingStatusChart({ data }: { data: BookingStatusBreakdownRes[] }) {
  if (data.length === 0) return <EmptyChart label="No booking data yet" />;
  const total = data.reduce((sum, d) => sum + d.count, 0) || 1;
  const colorFor = (status: string, i: number) => STATUS_COLORS[status] ?? CATEGORICAL_COLORS[i % CATEGORICAL_COLORS.length];
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {data.map((d, i) => (
        <div key={d.status} style={{ display: "grid", gridTemplateColumns: "110px 1fr auto", gap: 10, alignItems: "center" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
            <span style={{ width: 9, height: 9, borderRadius: 2, background: colorFor(d.status, i), flexShrink: 0 }} />
            {d.status}
          </span>
          <div style={{ background: "var(--bg-subtle)", borderRadius: 4, height: 14 }}>
            <div style={{ width: `${(d.count / total) * 100}%`, minWidth: 4, height: "100%", background: colorFor(d.status, i), borderRadius: 4 }} />
          </div>
          <span style={{ fontSize: 12, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{d.count}</span>
        </div>
      ))}
    </div>
  );
}

function OverviewTab({ isAdmin }: { isAdmin: boolean }) {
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
    ])
      .then(([o, t, te, c, sb]) => {
        setOverview(o.data);
        setTrend(t.data || []);
        setTopEvents(te.data || []);
        setCategories(c.data || []);
        setStatusBreakdown(sb.data || []);
      })
      .catch((err) => toast(err instanceof Error ? err.message : "Failed to load overview", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  return (
    <div className="md-content">
      <div className="md-content__header">
        <h2 className="md-content__title">{isAdmin ? "Platform Overview" : "My Overview"}</h2>
      </div>

      {loading ? (
        <div style={{ padding: 16, display: "grid", gap: 16 }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 180, borderRadius: 10 }} />
          ))}
        </div>
      ) : (
        <div style={{ padding: 16, display: "grid", gap: 16 }}>
          {overview && (
            <div className="stats-grid" style={{ marginBottom: 0 }}>
              <div className="stat-card">
                <div className="stat-card__label">Gross Revenue</div>
                <div className="stat-card__value">{fmtNPR(overview.totalGrossRevenue)}</div>
                <div className="stat-card__sub">{fmtNPR(overview.totalPlatformFees)} platform fees</div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">Total Bookings</div>
                <div className="stat-card__value">{overview.totalBookings}</div>
                <div className="stat-card__sub">{overview.confirmedBookings} confirmed · {overview.cancelledBookings} cancelled</div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">Total Events</div>
                <div className="stat-card__value">{overview.totalEvents}</div>
                <div className="stat-card__sub">{overview.publishedEvents} published · {overview.completedEvents} completed</div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">Organizer Payouts</div>
                <div className="stat-card__value">{fmtNPR(overview.totalOrganizerPayouts)}</div>
                <div className="stat-card__sub">{fmtNPR(overview.pendingOrganizerEarnings)} pending</div>
              </div>
            </div>
          )}

          <ChartCard title="Monthly Revenue Trend">
            <RevenueTrendChart data={trend} />
          </ChartCard>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <ChartCard title="Top Events by Revenue">
              <TopEventsChart data={topEvents} />
            </ChartCard>
            <ChartCard title="Booking Status Breakdown">
              <BookingStatusChart data={statusBreakdown} />
            </ChartCard>
          </div>

          <ChartCard title="Revenue by Category">
            <CategoryBreakdownChart data={categories} />
          </ChartCard>
        </div>
      )}
    </div>
  );
}

// ── Events tab ───────────────────────────────────────────────────
function EventsTab({ isAdmin }: { isAdmin: boolean }) {
  const { toast } = useToast();
  const [rows, setRows] = useState<EventReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const load = useCallback((s: string, st: string) => {
    setLoading(true);
    reportApi.getEventsReport({ searchValue: s, status: st || undefined })
      .then((res) => setRows(res.data || []))
      .catch((err) => toast(err instanceof Error ? err.message : "Failed to load", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => { load("", ""); }, [load]);

  useEffect(() => {
    const t = setTimeout(() => load(search, status), 350);
    return () => clearTimeout(t);
  }, [search, status, load]);

  const EVENT_STATUSES = ["DRAFT", "PUBLISHED", "ONGOING", "SOLD_OUT", "COMPLETED", "CANCELLED"];

  return (
    <div className="md-content">
      <div className="md-content__header">
        <h2 className="md-content__title">{isAdmin ? "Events Report" : "My Events"}</h2>
        <div className="md-content__toolbar">
          <div className="search-bar" style={{ width: 300 }}>
            <div className="search-bar__icon"><Icon name="search" size={16} /></div>
            <input
              className="form-input"
              placeholder="Search by event title…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="form-select" style={{ height: 34, fontSize: 13, width: 140 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {EVENT_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
          </select>
          <ExportButton tab="events" filter={{ searchValue: search, status }} />
        </div>
      </div>
      {loading ? (
        <div style={{ padding: "12px 16px" }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 40, marginBottom: 6, borderRadius: 4 }} />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="empty-state" style={{ padding: "48px 0" }}>
          <Icon name="calendar" size={36} className="empty-state__icon" />
          <p className="empty-state__text">No events found</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Status</th>
                <th>Category</th>
                {isAdmin && <th>Organizer</th>}
                <th>Start</th>
                <th>End</th>
                <th>City</th>
                <th>Bookings</th>
                <th>Gross Revenue</th>
                <th>Platform Fee</th>
                <th>Organizer Net</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.eventId}>
                  <td style={{ fontWeight: 500, fontSize: 13 }}>{r.title}</td>
                  <td><span className={`badge badge--${statusBadge(r.status)}`}>{r.status.replace(/_/g, " ")}</span></td>
                  <td style={{ fontSize: 13 }}>{r.categoryName || "—"}</td>
                  {isAdmin && <td style={{ fontSize: 13 }}>{r.organizerName || "—"}</td>}
                  <td style={{ fontSize: 13, whiteSpace: "nowrap" }}>{fmtDate(r.startDate)}</td>
                  <td style={{ fontSize: 13, whiteSpace: "nowrap" }}>{fmtDate(r.endDate)}</td>
                  <td style={{ fontSize: 13 }}>{r.city || "—"}</td>
                  <td style={{ fontSize: 13 }}>{r.confirmedBookings ?? 0}</td>
                  <td style={{ fontSize: 13 }}>{fmtNPR(r.grossRevenue)}</td>
                  <td style={{ fontSize: 13 }}>{fmtNPR(r.platformFees)}</td>
                  <td style={{ fontSize: 13 }}>{fmtNPR(r.organizerNet)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Bookings tab ─────────────────────────────────────────────────
function BookingsTab({ isAdmin }: { isAdmin: boolean }) {
  const { toast } = useToast();
  const [rows, setRows] = useState<BookingReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const load = useCallback((s: string, st: string) => {
    setLoading(true);
    reportApi.getBookingsReport({ searchValue: s, status: st || undefined })
      .then((res) => setRows(res.data || []))
      .catch((err) => toast(err instanceof Error ? err.message : "Failed to load", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => { load("", ""); }, [load]);

  useEffect(() => {
    const t = setTimeout(() => load(search, status), 350);
    return () => clearTimeout(t);
  }, [search, status, load]);

  const BOOKING_STATUSES = ["PENDING_PAYMENT", "CONFIRMED", "EXPIRED", "CANCELLED", "REFUNDED"];

  return (
    <div className="md-content">
      <div className="md-content__header">
        <h2 className="md-content__title">{isAdmin ? "Bookings Report" : "My Bookings"}</h2>
        <div className="md-content__toolbar">
          <div className="search-bar" style={{ width: 300 }}>
            <div className="search-bar__icon"><Icon name="search" size={16} /></div>
            <input
              className="form-input"
              placeholder="Search by booking # or event…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="form-select" style={{ height: 34, fontSize: 13, width: 140 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {BOOKING_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
          </select>
          <ExportButton tab="bookings" filter={{ searchValue: search, status }} />
        </div>
      </div>
      {loading ? (
        <div style={{ padding: "12px 16px" }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 40, marginBottom: 6, borderRadius: 4 }} />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="empty-state" style={{ padding: "48px 0" }}>
          <Icon name="users" size={36} className="empty-state__icon" />
          <p className="empty-state__text">No bookings found</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Booking #</th>
                <th>Event</th>
                <th>Customer</th>
                <th>Email</th>
                <th>Status</th>
                <th>Total Amount</th>
                <th>Platform Fee</th>
                <th>Organizer Net</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.bookingId}>
                  <td style={{ fontWeight: 600, fontSize: 12, fontFamily: "monospace" }}>{r.bookingNumber}</td>
                  <td style={{ fontSize: 13 }}>{r.eventTitle}</td>
                  <td style={{ fontSize: 13 }}>{r.customerName}</td>
                  <td style={{ fontSize: 12, color: "var(--text-secondary)" }}>{r.customerEmail}</td>
                  <td><span className={`badge badge--${bookingBadge(r.status)}`}>{r.status.replace(/_/g, " ")}</span></td>
                  <td style={{ fontSize: 13, fontWeight: 500 }}>{fmtNPR(r.totalAmount)}</td>
                  <td style={{ fontSize: 13 }}>{fmtNPR(r.platformFeeAmount)}</td>
                  <td style={{ fontSize: 13 }}>{fmtNPR(r.organizerNetAmount)}</td>
                  <td style={{ fontSize: 12, whiteSpace: "nowrap", color: "var(--text-secondary)" }}>{fmtDateTime(r.createdDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Revenue tab ──────────────────────────────────────────────────
function RevenueTab({ isAdmin }: { isAdmin: boolean }) {
  const { toast } = useToast();
  const [rows, setRows] = useState<RevenueReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportApi.getRevenueReport()
      .then((res) => setRows(res.data || []))
      .catch((err) => toast(err instanceof Error ? err.message : "Failed to load", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  const totals = rows.reduce((acc, r) => ({
    confirmedBookings: acc.confirmedBookings + (r.confirmedBookings ?? 0),
    grossRevenue:      acc.grossRevenue      + (r.grossRevenue ?? 0),
    platformFees:      acc.platformFees      + (r.platformFees ?? 0),
    organizerNet:      acc.organizerNet      + (r.organizerNet ?? 0),
  }), { confirmedBookings: 0, grossRevenue: 0, platformFees: 0, organizerNet: 0 });

  return (
    <div className="md-content">
      <div className="md-content__header">
        <h2 className="md-content__title">{isAdmin ? "Revenue Report" : "My Revenue"}</h2>
        <div className="md-content__toolbar">
          <ExportButton tab="revenue" filter={{ searchValue: "", status: "" }} />
        </div>
      </div>
      {loading ? (
        <div style={{ padding: "12px 16px" }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 40, marginBottom: 6, borderRadius: 4 }} />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="empty-state" style={{ padding: "48px 0" }}>
          <Icon name="bar-chart" size={36} className="empty-state__icon" />
          <p className="empty-state__text">No revenue data yet</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Confirmed Bookings</th>
                <th>Gross Revenue</th>
                <th>Platform Fees</th>
                <th>Organizer Net</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.month}>
                  <td style={{ fontWeight: 500, fontSize: 13 }}>{r.month}</td>
                  <td style={{ fontSize: 13 }}>{r.confirmedBookings ?? 0}</td>
                  <td style={{ fontSize: 13, fontWeight: 500 }}>{fmtNPR(r.grossRevenue)}</td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{fmtNPR(r.platformFees)}</td>
                  <td style={{ fontSize: 13 }}>{fmtNPR(r.organizerNet)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 700, background: "var(--bg-subtle)" }}>
                <td style={{ fontSize: 13 }}>Total</td>
                <td style={{ fontSize: 13 }}>{totals.confirmedBookings}</td>
                <td style={{ fontSize: 13 }}>{fmtNPR(totals.grossRevenue)}</td>
                <td style={{ fontSize: 13 }}>{fmtNPR(totals.platformFees)}</td>
                <td style={{ fontSize: 13 }}>{fmtNPR(totals.organizerNet)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Payouts tab ──────────────────────────────────────────────────
function PayoutsTab({ isAdmin }: { isAdmin: boolean }) {
  const { toast } = useToast();
  const [rows, setRows] = useState<PayoutReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportApi.getPayoutsReport()
      .then((res) => setRows(res.data || []))
      .catch((err) => toast(err instanceof Error ? err.message : "Failed to load", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  const total = rows.reduce((sum, r) => sum + (r.amount ?? 0), 0);

  return (
    <div className="md-content">
      <div className="md-content__header">
        <h2 className="md-content__title">{isAdmin ? "Payouts Report" : "My Payouts"}</h2>
        <div className="md-content__toolbar">
          <ExportButton tab="payouts" filter={{ searchValue: "", status: "" }} />
        </div>
      </div>
      {loading ? (
        <div style={{ padding: "12px 16px" }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 40, marginBottom: 6, borderRadius: 4 }} />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="empty-state" style={{ padding: "48px 0" }}>
          <Icon name="wallet" size={36} className="empty-state__icon" />
          <p className="empty-state__text">No payouts recorded yet</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                {isAdmin && <th>Organizer</th>}
                <th>Amount</th>
                <th>Bookings</th>
                <th>Reference / Note</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontSize: 13, whiteSpace: "nowrap" }}>{fmtDateTime(r.paidAt)}</td>
                  {isAdmin && <td style={{ fontSize: 13 }}>{r.organizerName || `Organizer #${r.organizerId}`}</td>}
                  <td style={{ fontWeight: 600 }}>{fmtNPR(r.amount)}</td>
                  <td style={{ fontSize: 13 }}>{r.bookingCount}</td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{r.note || "—"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 700, background: "var(--bg-subtle)" }}>
                <td colSpan={isAdmin ? 2 : 1} style={{ fontSize: 13 }}>Total</td>
                <td style={{ fontSize: 13 }}>{fmtNPR(total)}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────
function ReportsInner() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const isAdmin = user?.userType === "SUPER_ADMIN";
  const activeTab = searchParams.get("tab") || "overview";

  return (
    <div className="md-page">
      {activeTab === "overview" && <OverviewTab isAdmin={isAdmin} />}
      {activeTab === "events"   && <EventsTab isAdmin={isAdmin} />}
      {activeTab === "bookings" && <BookingsTab isAdmin={isAdmin} />}
      {activeTab === "revenue"  && <RevenueTab isAdmin={isAdmin} />}
      {activeTab === "payouts"  && <PayoutsTab isAdmin={isAdmin} />}
    </div>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={null}>
      <ReportsInner />
    </Suspense>
  );
}
