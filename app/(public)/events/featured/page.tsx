"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import { publicEventApi } from "@/lib/api";
import type { PublicEventListRes } from "@/lib/types";
import EventPost from "@/components/event-post";
import Icon from "@/components/icon";

const PAGE_SIZE = 12;

export default function FeaturedEventsPage() {
  const [events, setEvents] = useState<PublicEventListRes[]>([]);
  const [displayed, setDisplayed] = useState<PublicEventListRes[]>([]);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef(1);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    publicEventApi.getFeatured()
      .then((r) => {
        setEvents(r.data);
        setDisplayed(r.data.slice(0, PAGE_SIZE));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const loadMore = useCallback((all: PublicEventListRes[]) => {
    if (busyRef.current || displayed.length >= all.length) return;
    busyRef.current = true;
    setTimeout(() => {
      const next = pageRef.current + 1;
      pageRef.current = next;
      setDisplayed(all.slice(0, next * PAGE_SIZE));
      busyRef.current = false;
    }, 300);
  }, [displayed.length]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) loadMore(events); }, { rootMargin: "200px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, [loadMore, events]);

  const hasMore = displayed.length < events.length;

  return (
    <div className="evlist-page">
      {/* Hero */}
      <div className="evlist-hero evlist-hero--gold">
        <div className="evlist-hero__bg" aria-hidden>
          <div className="evlist-hero__blob evlist-hero__blob--1" />
          <div className="evlist-hero__blob evlist-hero__blob--2" />
        </div>
        <div className="evlist-hero__inner">
          <div className="evlist-hero__icon"><Icon name="star" size={30} /></div>
          <h1>Featured Events</h1>
          <p>Hand-picked experiences across Nepal — the must-attend events of the season.</p>
          {!loading && (
            <div className="evlist-hero__stats">
              <span>{events.length} featured event{events.length !== 1 ? "s" : ""}</span>
            </div>
          )}
        </div>
      </div>

      {/* Feed — same style as /events page */}
      <div className="evlist-content evlist-content--feed">
        {loading ? (
          <div className="home-feed__skeletons">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="event-post-skeleton">
                <div className="skeleton" style={{ height: 48, width: "55%", marginBottom: 16, borderRadius: 24 }} />
                <div className="skeleton" style={{ height: 220, borderRadius: 12, marginBottom: 16 }} />
                <div className="skeleton" style={{ height: 20, width: "75%", marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 14, width: "90%", marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 14, width: "60%" }} />
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="empty-state" style={{ paddingTop: 80 }}>
            <Icon name="star" size={40} className="empty-state__icon" />
            <p className="empty-state__text">No featured events right now</p>
            <p className="empty-state__hint">Check back soon — great events are on the way.</p>
            <Link href="/events" className="btn btn--primary" style={{ marginTop: 16 }}>Browse all events</Link>
          </div>
        ) : (
          <>
            <div className="evlist-feed-grid">
              {displayed.map((e, i) => <EventPost key={e.id} event={e} index={i} />)}
            </div>
            <div ref={sentinelRef} className="home-feed__sentinel" style={{ paddingTop: 24 }}>
              {hasMore && <div className="spinner" />}
              {!hasMore && <p className="home-feed__end">You&apos;ve seen all {events.length} featured events</p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
