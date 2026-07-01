"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { organizerRevenueApi } from "@/lib/api";
import type { BookingListRes, PaginatedRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

const BOOKING_STATUSES = ["PENDING_PAYMENT", "CONFIRMED", "EXPIRED", "CANCELLED", "REFUNDED"];

const STATUS_TABS: Array<{ label: string; value: string | null }> = [
  { label: "All", value: null },
  ...BOOKING_STATUSES.map((s) => ({ label: s.replace(/_/g, " "), value: s })),
];

function statusBadge(s: string) {
  if (s === "CONFIRMED")       return "badge badge--active";
  if (s === "PENDING_PAYMENT") return "badge badge--pending";
  if (s === "EXPIRED")         return "badge badge--inactive";
  if (s === "CANCELLED")       return "badge badge--default";
  if (s === "REFUNDED")        return "badge badge--customer";
  return "badge badge--default";
}

function fmtNPR(n: number | null | undefined) {
  if (n == null) return "NPR 0";
  return `NPR ${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

const PAGE_SIZE = 10;

export default function BookingsPage() {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<BookingListRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await organizerRevenueApi.listBookings({
        searchValue: search,
        status: statusFilter || undefined,
        page,
        size: PAGE_SIZE,
      });
      const data = res.data as PaginatedRes<BookingListRes>;
      setBookings(data.content || []);
      setTotalPages(data.totalPages || 1);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load bookings", "error");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, toast]);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);

  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function handleSearch(v: string) {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setSearch(v); setPage(1); }, 400);
  }

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">Bookings</h1>
          <p className="page__subtitle">All bookings across your events</p>
        </div>
      </div>

      <div className="tabs" style={{ flexWrap: "wrap" }}>
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.label}
            className={`tabs__tab ${statusFilter === tab.value ? "tabs__tab--active" : ""}`}
            onClick={() => { setStatusFilter(tab.value); setPage(1); }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="card">
        <div style={{ padding: "14px 16px" }}>
          <div className="toolbar">
            <div className="search-bar">
              <div className="search-bar__icon"><Icon name="search" size={18} /></div>
              <input
                type="text"
                className="form-input"
                placeholder="Search by event, customer or booking #…"
                defaultValue={search}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>
            <div className="toolbar__right">
              <button className="btn btn--outline btn--sm" onClick={fetchBookings}>
                <Icon name="refresh" size={16} /> Refresh
              </button>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Booking #</th>
                <th>Event</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>
                    ))}
                  </tr>
                ))
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      <Icon name="ticket" size={40} className="empty-state__icon" />
                      <p className="empty-state__text">No bookings found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id}>
                    <td style={{ fontWeight: 500, fontFamily: "monospace", fontSize: 13 }}>{b.bookingNumber}</td>
                    <td style={{ fontSize: 13, fontWeight: 500 }}>{b.eventTitle || "—"}</td>
                    <td style={{ fontSize: 13 }}>
                      {b.contactName}
                      <br />
                      <span style={{ color: "var(--text-tertiary)", fontSize: 12 }}>{b.contactEmail}</span>
                    </td>
                    <td style={{ fontSize: 13, fontWeight: 500 }}>{fmtNPR(b.totalAmount)}</td>
                    <td><span className={statusBadge(b.status)}>{b.status.replace(/_/g, " ")}</span></td>
                    <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                      {new Date(b.createdDate).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && bookings.length > 0 && (
          <div className="pagination">
            <span>Showing {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, totalElements)} of {totalElements}</span>
            <div className="pagination__controls">
              <button className="pagination__btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <Icon name="chevron-left" size={16} />
              </button>
              <span style={{ padding: "0 8px", fontSize: 13 }}>{page} / {totalPages}</span>
              <button className="pagination__btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                <Icon name="chevron-right" size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
