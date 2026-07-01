"use client";

import { Suspense, useEffect, useState, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { publicEventApi } from "@/lib/api";
import type { PublicEventListRes, EventSearchReq } from "@/lib/types";
import EventPost from "@/components/event-post";
import Icon from "@/components/icon";

const PAGE_SIZE = 8;

export default function OrganizerPage() {
  return (
    <Suspense fallback={null}>
      <OrganizerInner />
    </Suspense>
  );
}

function OrganizerInner() {
  const { id } = useParams<{ id: string }>();
  const organizerId = Number(id);

  const [events, setEvents] = useState<PublicEventListRes[]>([]);
  const [organizerName, setOrganizerName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    if (!organizerId) return;
    setLoading(true);
    const req: EventSearchReq = { organizerId, page: 1, size: PAGE_SIZE };
    publicEventApi.search(req)
      .then((res) => {
        setEvents(res.data.content);
        setHasMore(res.data.totalPages > 1);
        if (res.data.content[0]?.organizerName) {
          setOrganizerName(res.data.content[0].organizerName);
        }
      })
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, [organizerId]);

  const loadMore = useCallback(async (nextPage: number) => {
    if (loadingMoreRef.current || !hasMore) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const req: EventSearchReq = { organizerId, page: nextPage, size: PAGE_SIZE };
      const res = await publicEventApi.search(req);
      setEvents((prev) => [...prev, ...res.data.content]);
      setHasMore(nextPage < res.data.totalPages);
      setPage(nextPage);
    } catch {
      // ignore
    } finally {
      setLoadingMore(false);
      loadingMoreRef.current = false;
    }
  }, [organizerId, hasMore]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loadingMoreRef.current) {
          loadMore(page + 1);
        }
      },
      { rootMargin: "200px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [loadMore, page]);

  const displayName = organizerName || `Organizer #${organizerId}`;

  return (
    <div className="events-list-page">
      <div className="events-list-page__hero events-list-page__hero--organizer">
        <Link href="/" className="events-list-page__back">
          <Icon name="chevron-left" size={16} /> Back
        </Link>
        <div className="events-list-page__org-avatar">
          {displayName.charAt(0).toUpperCase()}
        </div>
        <h1>{displayName}</h1>
        <p>All events hosted by this organizer</p>
      </div>

      <div className="events-list-page__content">
        {loading ? (
          <div className="events-list-page__grid">
            {Array.from({ length: 3 }).map((_, i) => (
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
            <Icon name="calendar" size={40} className="empty-state__icon" />
            <p className="empty-state__text">No events by this organizer yet</p>
            <Link href="/" className="btn btn--primary" style={{ marginTop: 16 }}>Browse all events</Link>
          </div>
        ) : (
          <>
            <div className="events-list-page__grid">
              {events.map((e, i) => <EventPost key={e.id} event={e} index={i} />)}
            </div>
            <div ref={sentinelRef} className="home-feed__sentinel">
              {loadingMore && (
                <div className="home-feed__loading-more">
                  <div className="spinner" />
                  <span>Loading more…</span>
                </div>
              )}
              {!hasMore && !loadingMore && events.length > 0 && (
                <p className="home-feed__end">All events loaded</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
