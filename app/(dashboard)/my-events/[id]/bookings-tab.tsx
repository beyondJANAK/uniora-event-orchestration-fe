"use client";

import { useState, useEffect, useCallback } from "react";
import { organizerRevenueApi } from "@/lib/api";
import type { BookingListRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

function statusBadgeClass(status: string) {
  if (status === "CONFIRMED") return "badge--active";
  if (status === "PENDING_PAYMENT") return "badge--pending";
  return "badge--inactive";
}

export default function BookingsTab({ eventId }: { eventId: number }) {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<BookingListRes[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await organizerRevenueApi.getEventBookings(eventId);
      setBookings(res.data);
    } catch (err) { toast(err instanceof Error ? err.message : "Failed to load bookings", "error"); }
    finally { setLoading(false); }
  }, [eventId, toast]);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);

  if (loading) return <div className="card"><div className="card__body"><div className="skeleton" style={{ height: 200 }} /></div></div>;

  const confirmedTotal = bookings.filter((b) => b.status === "CONFIRMED").reduce((sum, b) => sum + b.totalAmount, 0);

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card__label">Total Bookings</div>
          <div className="stat-card__value">{bookings.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Confirmed Revenue</div>
          <div className="stat-card__value">{confirmedTotal.toFixed(2)}</div>
        </div>
      </div>

      <div className="card">
        <div className="card__header"><h3 style={{ fontSize: 15, fontWeight: 600 }}>Attendees</h3></div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Booking</th><th>Name</th><th>Email</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {bookings.length === 0 ? (
                <tr><td colSpan={6}><div className="empty-state"><Icon name="ticket" size={40} className="empty-state__icon" /><p className="empty-state__text">No bookings yet</p></div></td></tr>
              ) : bookings.map((b) => (
                <tr key={b.id}>
                  <td style={{ fontWeight: 500 }}>{b.bookingNumber}</td>
                  <td>{b.contactName}</td>
                  <td style={{ fontSize: 13 }}>{b.contactEmail}</td>
                  <td>{b.totalAmount === 0 ? "Free" : b.totalAmount.toFixed(2)}</td>
                  <td><span className={`badge ${statusBadgeClass(b.status)}`}>{b.status.replace("_", " ")}</span></td>
                  <td style={{ fontSize: 13 }}>{new Date(b.createdDate).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
