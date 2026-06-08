"use client";
import Icon from "@/components/icon";
export default function EventsPage() {
  return (
    <div className="page">
      <div className="page__header"><h1 className="page__title">Events</h1><p className="page__subtitle">Coming soon</p></div>
      <div className="card"><div className="card__body">
        <div className="empty-state"><Icon name="calendar" size={40} className="empty-state__icon" /><p className="empty-state__text">This module is not yet connected</p></div>
      </div></div>
    </div>
  );
}
