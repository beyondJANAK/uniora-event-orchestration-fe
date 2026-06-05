"use client";

import { useAuth } from "@/lib/auth-context";
import Icon from "@/components/icon";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="page">
      <div className="page__header">
        <h1 className="page__title">Dashboard</h1>
        <p className="page__subtitle">Welcome back, {user?.fullName}</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card__label">Total Users</div>
          <div className="stat-card__value">—</div>
          <div className="stat-card__sub">Customers + Organizers</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Pending Verifications</div>
          <div className="stat-card__value">—</div>
          <div className="stat-card__sub">Organizer approvals waiting</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Active Events</div>
          <div className="stat-card__value">—</div>
          <div className="stat-card__sub">Coming soon</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Bookings Today</div>
          <div className="stat-card__value">—</div>
          <div className="stat-card__sub">Coming soon</div>
        </div>
      </div>

      <div className="card">
        <div className="card__header"><h2 className="card__title">Quick actions</h2></div>
        <div className="card__body" style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <a href="/users" className="btn btn--outline"><Icon name="users" size={16} /> Manage Users</a>
          <a href="/organizers" className="btn btn--outline"><Icon name="shield" size={16} /> Verify Organizers</a>
          <a href="/settings" className="btn btn--outline"><Icon name="settings" size={16} /> Settings</a>
        </div>
      </div>
    </div>
  );
}
