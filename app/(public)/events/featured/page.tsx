"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { publicEventApi } from "@/lib/api";
import type { PublicEventListRes } from "@/lib/types";
import EventPost from "@/components/event-post";
import Icon from "@/components/icon";

export default function FeaturedEventsPage() {
  const [events, setEvents] = useState<PublicEventListRes[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    publicEventApi.getFeatured()
      .then((r) => setEvents(r.data))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="events-list-page">
      <div className="events-list-page__hero">
        <Link href="/" className="events-list-page__back">
          <Icon name="chevron-left" size={16} /> Back to Home
        </Link>
        <div className="events-list-page__hero-icon">
          <Icon name="star" size={28} />
        </div>
        <h1>Featured Events</h1>
        <p>Hand-picked events across Nepal — the must-attend experiences of the season.</p>
      </div>

      <div className="events-list-page__content">
        {loading ? (
          <div className="events-list-page__grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="event-post-skeleton">
                <div className="skeleton" style={{ height: 48, width: "55%", marginBottom: 16, borderRadius: 24 }} />
                <div className="skeleton" style={{ height: 220, borderRadius: 12, marginBottom: 16 }} />
                <div className="skeleton" style={{ height: 20, width: "75%", marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 14, width: "90%" }} />
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="empty-state" style={{ paddingTop: 80 }}>
            <Icon name="star" size={40} className="empty-state__icon" />
            <p className="empty-state__text">No featured events right now</p>
            <p className="empty-state__hint">Check back soon — great events are on the way.</p>
            <Link href="/" className="btn btn--primary" style={{ marginTop: 16 }}>Browse all events</Link>
          </div>
        ) : (
          <div className="events-list-page__grid">
            {events.map((e, i) => <EventPost key={e.id} event={e} index={i} />)}
          </div>
        )}
      </div>
    </div>
  );
}
