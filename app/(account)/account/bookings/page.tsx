"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { bookingApi } from "@/lib/api";
import type { BookingListRes } from "@/lib/types";
import Icon from "@/components/icon";

function statusBadgeClass(status: string) {
  if (status === "CONFIRMED") return "badge--active";
  if (status === "PENDING_PAYMENT") return "badge--pending";
  return "badge--inactive";
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingListRes[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    bookingApi.getMine().then((res) => setBookings(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="card"><div className="card__body"><div className="skeleton" style={{ height: 200, borderRadius: 8 }} /></div></div>;
  }

  if (bookings.length === 0) {
    return (
      <div className="card"><div className="card__body">
        <div className="empty-state">
          <Icon name="ticket" size={40} className="empty-state__icon" />
          <p className="empty-state__text">No bookings yet</p>
          <p className="empty-state__hint">Browse events and book your first ticket.</p>
          <Link href="/events" className="btn btn--primary" style={{ marginTop: 12 }}>Browse Events</Link>
        </div>
      </div></div>
    );
  }

  return (
    <div className="card">
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Booking</th>
              <th>Event</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Date</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id}>
                <td>{b.bookingNumber}</td>
                <td>{b.eventTitle}</td>
                <td>{b.totalAmount === 0 ? "Free" : b.totalAmount.toFixed(2)}</td>
                <td><span className={`badge ${statusBadgeClass(b.status)}`}>{b.status.replace("_", " ")}</span></td>
                <td>{new Date(b.createdDate).toLocaleDateString()}</td>
                <td><Link href={`/account/bookings/${b.id}`} className="btn btn--outline btn--sm">View</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
