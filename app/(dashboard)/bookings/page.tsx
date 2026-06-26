"use client";
import { useState, useEffect } from "react";
import { organizerRevenueApi } from "@/lib/api";
import type { OrganizerRevenueSummaryRes } from "@/lib/types";
import Icon from "@/components/icon";

export default function BookingsPage() {
  const [summary, setSummary] = useState<OrganizerRevenueSummaryRes | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    organizerRevenueApi.getSummary().then((res) => setSummary(res.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="page">
      <div className="page__header">
        <h1 className="page__title">Bookings &amp; Revenue</h1>
        <p className="page__subtitle">Earnings across all your events, after the platform commission</p>
      </div>

      {loading ? (
        <div className="card"><div className="card__body"><div className="skeleton" style={{ height: 160 }} /></div></div>
      ) : !summary ? (
        <div className="card"><div className="card__body">
          <div className="empty-state"><Icon name="wallet" size={40} className="empty-state__icon" /><p className="empty-state__text">No revenue data yet</p></div>
        </div></div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-card__label">Gross Revenue</div>
              <div className="stat-card__value">{summary.grossRevenue.toFixed(2)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Platform Fee</div>
              <div className="stat-card__value">{summary.totalPlatformFee.toFixed(2)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Net Earnings</div>
              <div className="stat-card__value">{summary.netEarnings.toFixed(2)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Pending Payout</div>
              <div className="stat-card__value">{summary.pendingPayoutAmount.toFixed(2)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Paid Out</div>
              <div className="stat-card__value">{summary.paidOutAmount.toFixed(2)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Confirmed Bookings</div>
              <div className="stat-card__value">{summary.confirmedBookingCount}</div>
            </div>
          </div>
          <p style={{ fontSize: 13, color: "var(--text-tertiary)" }}>
            View bookings for a specific event from that event&apos;s <strong>Bookings</strong> tab. Payouts are settled by Uniora to the payout account configured in Settings.
          </p>
        </>
      )}
    </div>
  );
}
