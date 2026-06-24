"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { publicEventApi, masterDataApi } from "@/lib/api";
import type { PublicEventListRes, MasterDataRes, EventSearchReq } from "@/lib/types";
import EventCard from "@/components/event-card";
import Icon from "@/components/icon";

const PAGE_SIZE = 12;
const SORT_OPTIONS = [
  { value: "", label: "Earliest date" },
  { value: "PRICE", label: "Lowest price" },
  { value: "PRICE_DESC", label: "Highest price" },
];

export default function EventsSearchPage() {
  return (
    <Suspense fallback={null}>
      <EventsSearchInner />
    </Suspense>
  );
}

function EventsSearchInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [results, setResults] = useState<PublicEventListRes[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<MasterDataRes[]>([]);
  const [eventTypes, setEventTypes] = useState<MasterDataRes[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);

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
  const page = Number(searchParams.get("page") || "1");

  useEffect(() => {
    masterDataApi.getEventCategories().then((r) => setCategories(r.data.filter((c) => c.active))).catch(() => {});
    masterDataApi.getEventTypes().then((r) => setEventTypes(r.data.filter((t) => t.active))).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const req: EventSearchReq = {
      searchValue: search || undefined,
      categoryId: categoryId ? Number(categoryId) : undefined,
      eventTypeId: eventTypeId ? Number(eventTypeId) : undefined,
      city: city || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      isFree: isFree || undefined,
      sortBy: sort === "PRICE_DESC" ? "PRICE" : (sort as "PRICE" | undefined) || undefined,
      page, size: PAGE_SIZE,
    };
    publicEventApi.search(req)
      .then((res) => {
        let content = res.data.content;
        if (sort === "PRICE_DESC") content = [...content].sort((a, b) => (b.minPrice ?? 0) - (a.minPrice ?? 0));
        setResults(content);
        setTotalElements(res.data.totalElements);
        setTotalPages(res.data.totalPages);
      })
      .catch(() => { setResults([]); setTotalElements(0); setTotalPages(1); })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, categoryId, eventTypeId, city, startDate, endDate, minPrice, maxPrice, isFree, sort, page]);

  const updateParams = useCallback((updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (v === null || v === "") next.delete(k); else next.set(k, v);
    });
    if (!("page" in updates)) next.delete("page");
    router.push(`/events?${next.toString()}`);
  }, [searchParams, router]);

  const hasFilters = categoryId || eventTypeId || city || startDate || endDate || minPrice || maxPrice || isFree;

  return (
    <div className="section">
      <div className="page__header" style={{ marginBottom: 24 }}>
        <h1 className="page__title">Browse Events</h1>
        <p className="page__subtitle">{loading ? "Searching…" : `${totalElements} event${totalElements === 1 ? "" : "s"} found`}</p>
      </div>

      <div className="search-bar" style={{ maxWidth: "none", marginBottom: 20 }}>
        <span className="search-bar__icon"><Icon name="search" size={16} /></span>
        <input type="text" className="form-input" placeholder="Search by title or description…"
          defaultValue={search}
          onKeyDown={(e) => { if (e.key === "Enter") updateParams({ search: (e.target as HTMLInputElement).value }); }}
          onBlur={(e) => updateParams({ search: e.target.value })} />
      </div>

      <div className="search-layout">
        <button className="btn btn--outline search-filters__toggle-btn" style={{ marginBottom: 12 }}
          onClick={() => setFiltersOpen((o) => !o)}>
          <Icon name="list" size={16} /> Filters {hasFilters ? "•" : ""}
        </button>

        <aside className={`search-filters ${filtersOpen ? "search-filters--open" : ""}`}>
          <div className="search-filters__group">
            <label>Category</label>
            <select className="form-select" value={categoryId} onChange={(e) => updateParams({ categoryId: e.target.value })}>
              <option value="">All categories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="search-filters__group">
            <label>Event Type</label>
            <select className="form-select" value={eventTypeId} onChange={(e) => updateParams({ eventTypeId: e.target.value })}>
              <option value="">All types</option>
              {eventTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="search-filters__group">
            <label>City</label>
            <input type="text" className="form-input" placeholder="Any city" defaultValue={city}
              onBlur={(e) => updateParams({ city: e.target.value })} />
          </div>
          <div className="search-filters__group">
            <label>Date Range</label>
            <input type="date" className="form-input" style={{ marginBottom: 8 }} value={startDate}
              onChange={(e) => updateParams({ startDate: e.target.value })} />
            <input type="date" className="form-input" value={endDate}
              onChange={(e) => updateParams({ endDate: e.target.value })} />
          </div>
          <div className="search-filters__group">
            <label>Price Range</label>
            <div className="form-row" style={{ gap: 8 }}>
              <input type="number" className="form-input" placeholder="Min" defaultValue={minPrice}
                onBlur={(e) => updateParams({ minPrice: e.target.value })} />
              <input type="number" className="form-input" placeholder="Max" defaultValue={maxPrice}
                onBlur={(e) => updateParams({ maxPrice: e.target.value })} />
            </div>
          </div>
          <div className="search-filters__group">
            <label className="search-filters__checkbox">
              <input type="checkbox" checked={isFree} onChange={(e) => updateParams({ isFree: e.target.checked ? "1" : null })} />
              Free events only
            </label>
          </div>
          <div className="search-filters__group">
            <label>Sort by</label>
            <select className="form-select" value={sort} onChange={(e) => updateParams({ sort: e.target.value })}>
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          {hasFilters ? (
            <button className="btn btn--ghost btn--sm" onClick={() => router.push("/events")}>
              <Icon name="x" size={14} /> Clear all filters
            </button>
          ) : null}
        </aside>

        <div>
          {loading ? (
            <div className="cards-grid">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 240, borderRadius: 8 }} />)}
            </div>
          ) : results.length === 0 ? (
            <div className="empty-state">
              <Icon name="search" size={40} className="empty-state__icon" />
              <p className="empty-state__text">No events found</p>
              <p className="empty-state__hint">Try removing some filters or searching for something else.</p>
            </div>
          ) : (
            <>
              <div className="cards-grid">
                {results.map((e) => <EventCard key={e.id} event={e} />)}
              </div>
              {totalPages > 1 && (
                <div className="pagination" style={{ border: "none", marginTop: 16 }}>
                  <span>Page {page} of {totalPages}</span>
                  <div className="pagination__controls">
                    <button className="pagination__btn" disabled={page <= 1}
                      onClick={() => updateParams({ page: String(page - 1) })}>
                      <Icon name="chevron-left" size={16} />
                    </button>
                    <button className="pagination__btn" disabled={page >= totalPages}
                      onClick={() => updateParams({ page: String(page + 1) })}>
                      <Icon name="chevron-right" size={16} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
