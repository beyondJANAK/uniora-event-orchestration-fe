"use client";

import { Suspense, useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { publicEventApi, masterDataApi, publicFileUrl } from "@/lib/api";
import type { PublicEventListRes, MasterDataRes, EventSearchReq } from "@/lib/types";
import EventPost from "@/components/event-post";
import Icon from "@/components/icon";

const PAGE_SIZE = 8;

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomeInner />
    </Suspense>
  );
}

function HomeInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [feed, setFeed] = useState<PublicEventListRes[]>([]);
  const [featured, setFeatured] = useState<PublicEventListRes[]>([]);
  const [upcoming, setUpcoming] = useState<PublicEventListRes[]>([]);
  const [categories, setCategories] = useState<MasterDataRes[]>([]);
  const [eventTypes, setEventTypes] = useState<MasterDataRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [searchDraft, setSearchDraft] = useState(searchParams.get("search") || "");
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingMoreRef = useRef(false);

  // Filter state from URL
  const search = searchParams.get("search") || "";
  const categoryId = searchParams.get("categoryId") || "";
  const eventTypeId = searchParams.get("eventTypeId") || "";
  const city = searchParams.get("city") || "";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const isFree = searchParams.get("isFree") === "1";
  const sort = searchParams.get("sort") || "";

  const updateParams = useCallback((updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (v === null || v === "") next.delete(k); else next.set(k, v);
    });
    router.push(`/?${next.toString()}`);
  }, [searchParams, router]);

  const hasFilters = !!(categoryId || eventTypeId || city || startDate || endDate || minPrice || maxPrice || isFree || search);

  // Build search request from current filter state
  function buildReq(pg: number): EventSearchReq {
    return {
      searchValue: search || undefined,
      categoryId: categoryId ? Number(categoryId) : undefined,
      eventTypeId: eventTypeId ? Number(eventTypeId) : undefined,
      city: city || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      isFree: isFree || undefined,
      sortBy: sort === "PRICE" || sort === "POPULARITY" ? (sort as "PRICE" | "POPULARITY") : undefined,
      page: pg,
      size: PAGE_SIZE,
    };
  }

  // Initial load: featured, upcoming, categories
  useEffect(() => {
    Promise.all([
      publicEventApi.getFeatured().catch(() => ({ data: [] as PublicEventListRes[] })),
      publicEventApi.getUpcoming().catch(() => ({ data: [] as PublicEventListRes[] })),
      masterDataApi.getEventCategories().catch(() => ({ data: [] as MasterDataRes[] })),
      masterDataApi.getEventTypes().catch(() => ({ data: [] as MasterDataRes[] })),
    ]).then(([f, u, c, et]) => {
      setFeatured(f.data.slice(0, 3));
      setUpcoming(u.data.slice(0, 3));
      setCategories(c.data.filter((x) => x.active));
      setEventTypes(et.data.filter((x) => x.active));
    });
  }, []);

  // Feed: reload page 1 when filters change
  useEffect(() => {
    setFeed([]);
    setPage(1);
    setHasMore(true);
    setLoading(true);
    publicEventApi.search(buildReq(1))
      .then((res) => {
        setFeed(res.data.content);
        setHasMore(res.data.totalPages > 1);
      })
      .catch(() => setFeed([]))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, categoryId, eventTypeId, city, startDate, endDate, minPrice, maxPrice, isFree, sort]);

  // Infinite scroll: load next pages
  const loadMore = useCallback(async (nextPage: number) => {
    if (loadingMoreRef.current || !hasMore) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const res = await publicEventApi.search(buildReq(nextPage));
      setFeed((prev) => [...prev, ...res.data.content]);
      setHasMore(nextPage < res.data.totalPages);
      setPage(nextPage);
    } catch {
      // ignore
    } finally {
      setLoadingMore(false);
      loadingMoreRef.current = false;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, categoryId, eventTypeId, city, startDate, endDate, minPrice, maxPrice, isFree, sort, hasMore]);

  // IntersectionObserver on sentinel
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

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    updateParams({ search: searchDraft.trim() || null });
  }

  function clearFilters() {
    setSearchDraft("");
    router.push("/");
  }

  return (
    <div className="home-page">
      {/* ── Hero ── */}
      <section className="home-hero">
        <div className="home-hero__bg-orbs" aria-hidden />
        <div className="home-hero__inner">
          <div className="home-hero__badge">
            <Icon name="zap" size={12} />
            Discover · Experience · Connect
          </div>
          <h1 className="home-hero__title">
            Your Gateway to<br />
            <span className="home-hero__accent">Unforgettable Events</span>
          </h1>
          <p className="home-hero__sub">
            Concerts, conferences, workshops &amp; more — find what&apos;s happening and be part of it.
          </p>
          <form className="home-hero__search" onSubmit={handleSearch}>
            <span className="home-hero__search-icon"><Icon name="search" size={18} /></span>
            <input
              type="text"
              placeholder="Search events, venues, categories…"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              className="home-hero__search-input"
            />
            <button type="submit" className="btn btn--primary">Search</button>
          </form>
          <div className="home-hero__cta-row">
            <Link href="/events/featured" className="home-hero__cta-link">
              <Icon name="star" size={14} /> Featured Events
            </Link>
            <span className="home-hero__cta-dot">·</span>
            <Link href="/events/upcoming" className="home-hero__cta-link">
              <Icon name="calendar" size={14} /> Upcoming Events
            </Link>
            <span className="home-hero__cta-dot">·</span>
            <Link href="/organizer/register" className="home-hero__cta-link">
              <Icon name="user-plus" size={14} /> Host an Event
            </Link>
          </div>
        </div>
      </section>

      {/* ── Organizer slogan banner ── */}
      <section className="organizer-banner">
        <div className="organizer-banner__inner">
          <div className="organizer-banner__left">
            <div className="organizer-banner__icon-wrap">
              <Icon name="trending-up" size={22} />
            </div>
            <div>
              <h2 className="organizer-banner__title">Manage your events with Uniora</h2>
              <p className="organizer-banner__sub">
                Ticketing, attendee management, analytics — everything in one platform.
              </p>
            </div>
          </div>
          <Link href="/organizer/register" className="organizer-banner__cta">
            <Icon name="user-plus" size={15} /> Register as Organizer
          </Link>
        </div>
      </section>

      {/* ── 3-column events feed ── */}
      <div className="home-feed-wrap">
        <div className="home-feed">
          {/* ── LEFT: Filters ── */}
          <aside className="home-filters">
            <div className="home-filters__head">
              <Icon name="filter" size={15} />
              <span>Filters</span>
              {hasFilters && (
                <button className="home-filters__clear" onClick={clearFilters}>Clear all</button>
              )}
            </div>

            <div className="home-filters__group">
              <label>Category</label>
              <select className="form-select form-select--sm" value={categoryId}
                onChange={(e) => updateParams({ categoryId: e.target.value })}>
                <option value="">All categories</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <div className="home-filters__group">
              <label>Event Type</label>
              <select className="form-select form-select--sm" value={eventTypeId}
                onChange={(e) => updateParams({ eventTypeId: e.target.value })}>
                <option value="">All types</option>
                {eventTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>

            <div className="home-filters__group">
              <label>City</label>
              <input type="text" className="form-input form-input--sm"
                key={city}
                placeholder="Any city"
                defaultValue={city}
                onBlur={(e) => updateParams({ city: e.target.value })} />
            </div>

            <div className="home-filters__group">
              <label>Date Range</label>
              <input type="date" className="form-input form-input--sm" style={{ marginBottom: 6 }}
                value={startDate}
                onChange={(e) => updateParams({ startDate: e.target.value })} />
              <input type="date" className="form-input form-input--sm"
                value={endDate}
                onChange={(e) => updateParams({ endDate: e.target.value })} />
            </div>

            <div className="home-filters__group">
              <label>Price Range</label>
              <div className="form-row" style={{ gap: 6 }}>
                <input type="number" className="form-input form-input--sm" placeholder="Min"
                  key={`min-${minPrice}`}
                  defaultValue={minPrice}
                  onBlur={(e) => updateParams({ minPrice: e.target.value })} />
                <input type="number" className="form-input form-input--sm" placeholder="Max"
                  key={`max-${maxPrice}`}
                  defaultValue={maxPrice}
                  onBlur={(e) => updateParams({ maxPrice: e.target.value })} />
              </div>
            </div>

            <div className="home-filters__group">
              <label className="home-filters__checkbox">
                <input type="checkbox" checked={isFree}
                  onChange={(e) => updateParams({ isFree: e.target.checked ? "1" : null })} />
                Free events only
              </label>
            </div>

            <div className="home-filters__group">
              <label>Sort by</label>
              <select className="form-select form-select--sm" value={sort}
                onChange={(e) => updateParams({ sort: e.target.value })}>
                <option value="">Earliest date</option>
                <option value="PRICE">Lowest price</option>
                <option value="POPULARITY">Most popular</option>
              </select>
            </div>
          </aside>

          {/* ── CENTER: Event feed ── */}
          <main className="home-feed__main">
            <div className="home-feed__bar">
              <h2 className="home-feed__heading">
                {hasFilters ? "Filtered Events" : "All Events"}
              </h2>
              {!loading && <span className="home-feed__count">{feed.length} shown</span>}
            </div>

            {loading ? (
              <div className="home-feed__skeletons">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="event-post-skeleton">
                    <div className="skeleton" style={{ height: 48, width: "55%", marginBottom: 16, borderRadius: 24 }} />
                    <div className="skeleton" style={{ height: 220, borderRadius: 12, marginBottom: 16 }} />
                    <div className="skeleton" style={{ height: 20, width: "75%", marginBottom: 8 }} />
                    <div className="skeleton" style={{ height: 14, width: "90%", marginBottom: 8 }} />
                    <div className="skeleton" style={{ height: 14, width: "60%" }} />
                  </div>
                ))}
              </div>
            ) : feed.length === 0 ? (
              <div className="empty-state" style={{ paddingTop: 64 }}>
                <Icon name="search" size={40} className="empty-state__icon" />
                <p className="empty-state__text">No events found</p>
                <p className="empty-state__hint">Try adjusting your filters or check back soon.</p>
                {hasFilters && (
                  <button className="btn btn--outline" style={{ marginTop: 16 }} onClick={clearFilters}>
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="home-feed__posts">
                  {feed.map((e, i) => <EventPost key={e.id} event={e} index={i} />)}
                </div>
                <div ref={sentinelRef} className="home-feed__sentinel">
                  {loadingMore && (
                    <div className="home-feed__loading-more">
                      <div className="spinner" />
                      <span>Loading more events…</span>
                    </div>
                  )}
                  {!hasMore && !loadingMore && feed.length > 0 && (
                    <p className="home-feed__end">You&apos;ve seen all events</p>
                  )}
                </div>
              </>
            )}
          </main>

          {/* ── RIGHT: Sidebar ── */}
          <aside className="home-sidebar">
            {featured.length > 0 && (
              <div className="home-sidebar__panel">
                <div className="home-sidebar__panel-head">
                  <Icon name="star" size={14} />
                  <span>Featured</span>
                  <Link href="/events/featured" className="home-sidebar__see-all">See all</Link>
                </div>
                <div className="home-sidebar__list">
                  {featured.map((e) => <SidebarEventItem key={e.id} event={e} />)}
                </div>
              </div>
            )}

            {upcoming.length > 0 && (
              <div className="home-sidebar__panel">
                <div className="home-sidebar__panel-head">
                  <Icon name="calendar" size={14} />
                  <span>Upcoming</span>
                  <Link href="/events/upcoming" className="home-sidebar__see-all">See all</Link>
                </div>
                <div className="home-sidebar__list">
                  {upcoming.map((e) => <SidebarEventItem key={e.id} event={e} />)}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

function SidebarEventItem({ event }: { event: PublicEventListRes }) {
  const fmtShort = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return (
    <Link href={`/events/${event.id}`} className="sidebar-event">
      <div className="sidebar-event__img">
        {event.coverImageId ? (
          <img src={publicFileUrl(event.coverImageId)} alt={event.title} loading="lazy" />
        ) : (
          <div className="sidebar-event__img-fallback"><Icon name="image" size={16} /></div>
        )}
      </div>
      <div className="sidebar-event__info">
        <span className="sidebar-event__title">{event.title}</span>
        <span className="sidebar-event__meta">
          <Icon name="calendar" size={11} /> {fmtShort(event.startDate)}
          {event.city && <>{" · "}{event.city}</>}
        </span>
      </div>
    </Link>
  );
}
