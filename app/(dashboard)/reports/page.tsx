"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { reportApi, BASE_URL, getAccessToken } from "@/lib/api";
import type { EventReportRow, BookingReportRow, RevenueReportRow, PayoutReportRow } from "@/lib/types";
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
  const activeTab = searchParams.get("tab") || "events";

  return (
    <div className="md-page">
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
