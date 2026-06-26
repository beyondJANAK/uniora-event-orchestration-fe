"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { bookingApi } from "@/lib/api";
import type { BookingListRes } from "@/lib/types";
import { useAuth } from "@/lib/auth-context";
import Icon from "@/components/icon";

function statusBadgeClass(status: string) {
  if (status === "CONFIRMED") return "badge--active";
  if (status === "PENDING_PAYMENT") return "badge--pending";
  if (status === "CANCELLED" || status === "EXPIRED") return "badge--inactive";
  return "badge--default";
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export default function MyBookingsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [bookings, setBookings] = useState<BookingListRes[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.userType !== "CUSTOMER") {
      router.replace("/login");
      return;
    }
    bookingApi.getMine()
      .then((res) => setBookings(res.data))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, [user, authLoading, router]);

  if (authLoading || (!user && !authLoading)) return null;

  return (
    <div className="my-bookings-page">
      <div className="my-bookings-page__header">
        <div>
          <Link href="/" className="my-bookings-page__back">
            <Icon name="chevron-left" size={15} /> Home
          </Link>
          <h1 className="my-bookings-page__title">My Bookings</h1>
          <p className="my-bookings-page__sub">All your event tickets and reservations</p>
        </div>
        <Link href="/" className="btn btn--outline btn--sm">
          <Icon name="calendar" size={15} /> Browse Events
        </Link>
      </div>

      {loading ? (
        <div className="card">
          <div className="card__body">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} style={{ marginBottom: 16 }}>
                <div className="skeleton" style={{ height: 60, borderRadius: 8 }} />
              </div>
            ))}
          </div>
        </div>
      ) : bookings.length === 0 ? (
        <div className="card">
          <div className="card__body">
            <div className="empty-state" style={{ padding: "60px 24px" }}>
              <Icon name="ticket" size={44} className="empty-state__icon" />
              <p className="empty-state__text">No bookings yet</p>
              <p className="empty-state__hint">Browse events and book your first ticket!</p>
              <Link href="/" className="btn btn--primary" style={{ marginTop: 16 }}>
                Discover Events
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Booking #</th>
                  <th>Event</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th style={{ width: 80 }}></th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <span className="td--code">{b.bookingNumber}</span>
                    </td>
                    <td>
                      <span className="td--name">{b.eventTitle}</span>
                    </td>
                    <td style={{ fontWeight: 500 }}>
                      {b.totalAmount === 0 ? <span className="badge badge--active">Free</span> : `NPR ${b.totalAmount.toFixed(2)}`}
                    </td>
                    <td>
                      <span className={`badge ${statusBadgeClass(b.status)}`}>
                        {b.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="td--secondary">{fmtDate(b.createdDate)}</td>
                    <td>
                      <div className="td--actions">
                        <Link href={`/account/bookings/${b.id}`} className="btn btn--outline btn--sm">
                          View
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
