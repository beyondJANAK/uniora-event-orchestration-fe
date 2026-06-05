"use client";
import Icon from "@/components/icon";

const icons: Record<string, string> = { events: "calendar", bookings: "ticket", reports: "bar-chart" };
const PAGE = "bookings";
const ICON = icons[PAGE] || "grid";

export default function Page() {
  return (
    <div className="page">
      <div className="page__header">
        <h1 className="page__title">{PAGE.charAt(0).toUpperCase() + PAGE.slice(1)}</h1>
        <p className="page__subtitle">Coming soon</p>
      </div>
      <div className="card"><div className="card__body">
        <div className="empty-state">
          <Icon name={ICON} size={40} className="empty-state__icon" />
          <p className="empty-state__text">This module is not yet connected</p>
          <p className="empty-state__hint">Will be available once the corresponding microservice is integrated.</p>
        </div>
      </div></div>
    </div>
  );
}
