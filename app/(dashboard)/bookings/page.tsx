"use client";
import Icon from "@/components/icon";
export default function BookingsPage() {
  return (
    <div className="page">
      <div className="page__header"><h1 className="page__title">Bookings</h1><p className="page__subtitle">Coming soon</p></div>
      <div className="card"><div className="card__body">
        <div className="empty-state"><Icon name="ticket" size={40} className="empty-state__icon" /><p className="empty-state__text">This module is not yet connected</p></div>
      </div></div>
    </div>
  );
}
