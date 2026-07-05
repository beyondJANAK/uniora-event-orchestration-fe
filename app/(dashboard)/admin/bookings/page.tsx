"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { adminBookingApi } from "@/lib/api";
import type { BookingListRes, PaginatedRes } from "@/lib/types";
import { BOOKING_STATUSES } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

const STATUS_TABS: Array<{ label: string; value: string | null }> = [
  { label: "All", value: null },
  ...BOOKING_STATUSES.map((s) => ({ label: s.replace(/_/g, " "), value: s as string })),
];

function statusBadge(s: string) {
  if (s === "CONFIRMED") return "badge badge--active";
  if (s === "PENDING_PAYMENT") return "badge badge--pending";
  if (s === "EXPIRED") return "badge badge--inactive";
  if (s === "CANCELLED") return "badge badge--default";
  if (s === "REFUNDED") return "badge badge--customer";
  return "badge badge--default";
}

export default function AdminBookingsPage() {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<BookingListRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [refundModal, setRefundModal] = useState<BookingListRes | null>(null);
  const [refundNote, setRefundNote] = useState("");
  const [refunding, setRefunding] = useState(false);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminBookingApi.listAll({ searchValue: search, status: statusFilter || undefined, page, size: pageSize });
      const data = res.data as PaginatedRes<BookingListRes>;
      setBookings(data.content || []);
      setTotalPages(data.totalPages || 1);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load bookings", "error");
    } finally { setLoading(false); }
  }, [search, statusFilter, page, pageSize, toast]);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);

  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function handleSearch(v: string) {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setSearch(v); setPage(1); }, 400);
  }

  async function handleMarkRefunded() {
    if (!refundModal) return;
    setRefunding(true);
    try {
      await adminBookingApi.markRefunded(refundModal.id, refundNote ? { note: refundNote } : undefined);
      toast("Booking marked as refunded", "success");
      setRefundModal(null);
      setRefundNote("");
      fetchBookings();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally { setRefunding(false); }
  }

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">Bookings</h1>
          <p className="page__subtitle">Oversee all bookings across the platform</p>
        </div>
      </div>

      <div className="tabs" style={{ flexWrap: "wrap" }}>
        {STATUS_TABS.map((tab) => (
          <button key={tab.label} className={`tabs__tab ${statusFilter === tab.value ? "tabs__tab--active" : ""}`}
            onClick={() => { setStatusFilter(tab.value); setPage(1); }}>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="card">
        <div style={{ padding: "14px 16px" }}>
          <div className="toolbar">
            <div className="search-bar">
              <div className="search-bar__icon"><Icon name="search" size={18} /></div>
              <input type="text" className="form-input" placeholder="Search bookings…" defaultValue={search} onChange={(e) => handleSearch(e.target.value)} />
            </div>
            <div className="toolbar__right">
              <button className="btn btn--outline btn--sm" onClick={fetchBookings}><Icon name="refresh" size={16} /> Refresh</button>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Booking</th><th>Event</th><th>Customer</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 6 }).map((_, j) => (<td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>))}</tr>
              )) : bookings.length === 0 ? (
                <tr><td colSpan={6}><div className="empty-state"><Icon name="ticket" size={40} className="empty-state__icon" /><p className="empty-state__text">No bookings found</p></div></td></tr>
              ) : bookings.map((b) => (
                <tr key={b.id}>
                  <td style={{ fontWeight: 500 }}>{b.bookingNumber}</td>
                  <td style={{ fontSize: 13 }}>{b.eventTitle || "—"}</td>
                  <td style={{ fontSize: 13 }}>{b.contactName}<br /><span style={{ color: "var(--text-tertiary)" }}>{b.contactEmail}</span></td>
                  <td>{b.totalAmount === 0 ? "Free" : b.totalAmount.toFixed(2)}</td>
                  <td>
                    <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                      <span className={statusBadge(b.status)}>{b.status.replace(/_/g, " ")}</span>
                      {b.status === "CANCELLED" && b.paymentConfirmed && (
                        <button className="btn btn--outline btn--sm" style={{ fontSize: 11 }} onClick={() => { setRefundModal(b); setRefundNote(""); }}>
                          Mark Refunded
                        </button>
                      )}
                    </div>
                  </td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{new Date(b.createdDate).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && bookings.length > 0 && (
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

      <Modal open={!!refundModal} onClose={() => setRefundModal(null)} title="Mark as Refunded">
        {refundModal?.payoutId && (
          <div style={{ background: "var(--warning-light)", border: "1px solid var(--warning)", borderRadius: 8, padding: "10px 14px", marginBottom: 14, display: "flex", gap: 10, alignItems: "flex-start" }}>
            <span style={{ color: "var(--warning)", flexShrink: 0, marginTop: 1 }}><Icon name="alert-circle" size={18} /></span>
            <p style={{ fontSize: 13, color: "#92400e", margin: 0 }}>
              The organizer has already been paid out for this booking. Coordinate with the organizer to arrange the customer refund — they are responsible for returning the funds.
            </p>
          </div>
        )}

        <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 16 }}>
          Confirm that <strong>{refundModal?.bookingNumber}</strong> has been refunded to the customer.
          Do this only after the actual money transfer is complete.
        </p>

        {/* Refund account details submitted by the customer */}
        {refundModal?.refundAccountType && (
          <div style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)", borderRadius: 8, padding: "12px 14px", marginBottom: 16 }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.04em" }}>
              Customer Refund Account
            </p>
            <div style={{ display: "grid", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <span style={{ color: "var(--text-secondary)" }}>Method</span>
                <span style={{ fontWeight: 600 }}>{refundModal.refundAccountType}</span>
              </div>
              {refundModal.refundAccountType === "BANK" ? (
                <>
                  {refundModal.refundBankName && (
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                      <span style={{ color: "var(--text-secondary)" }}>Bank</span>
                      <span style={{ fontWeight: 500 }}>{refundModal.refundBankName}</span>
                    </div>
                  )}
                  {refundModal.refundAccountHolderName && (
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                      <span style={{ color: "var(--text-secondary)" }}>Account Holder</span>
                      <span style={{ fontWeight: 500 }}>{refundModal.refundAccountHolderName}</span>
                    </div>
                  )}
                  {refundModal.refundAccountNumber && (
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                      <span style={{ color: "var(--text-secondary)" }}>Account Number</span>
                      <span style={{ fontWeight: 600, fontFamily: "monospace", letterSpacing: "0.05em" }}>{refundModal.refundAccountNumber}</span>
                    </div>
                  )}
                </>
              ) : (
                refundModal.refundWalletId && (
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                    <span style={{ color: "var(--text-secondary)" }}>Wallet ID / Phone</span>
                    <span style={{ fontWeight: 600, fontFamily: "monospace" }}>{refundModal.refundWalletId}</span>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        <div className="form-group">
          <label>Refund note (optional)</label>
          <input type="text" className="form-input" value={refundNote} onChange={(e) => setRefundNote(e.target.value)} placeholder="e.g. eSewa reverse txn #123456" />
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button className="btn btn--outline" onClick={() => setRefundModal(null)}>Cancel</button>
          <button className={`btn btn--primary ${refunding ? "btn--loading" : ""}`} disabled={refunding} onClick={handleMarkRefunded}>Confirm Refund</button>
        </div>
      </Modal>
    </div>
  );
}
