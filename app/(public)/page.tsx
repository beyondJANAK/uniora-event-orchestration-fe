"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { publicEventApi, masterDataApi } from "@/lib/api";
import type { PublicEventListRes, MasterDataRes } from "@/lib/types";
import EventCard from "@/components/event-card";
import CategoryCard from "@/components/category-card";
import Icon from "@/components/icon";

export default function LandingPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [featured, setFeatured] = useState<PublicEventListRes[]>([]);
  const [upcoming, setUpcoming] = useState<PublicEventListRes[]>([]);
  const [categories, setCategories] = useState<MasterDataRes[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      publicEventApi.getFeatured().catch(() => ({ data: [] as PublicEventListRes[] })),
      publicEventApi.getUpcoming().catch(() => ({ data: [] as PublicEventListRes[] })),
      masterDataApi.getEventCategories().catch(() => ({ data: [] as MasterDataRes[] })),
    ]).then(([f, u, c]) => {
      setFeatured(f.data);
      setUpcoming(u.data);
      setCategories(c.data.filter((cat) => cat.active));
    }).finally(() => setLoading(false));
  }, []);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    router.push(search.trim() ? `/events?search=${encodeURIComponent(search.trim())}` : "/events");
  }

  return (
    <div>
      <section className="hero">
        <div className="hero__inner">
          <h1>Discover Events Near You</h1>
          <p>Concerts, conferences, workshops, and more — find what&apos;s happening and be part of it.</p>
          <form className="hero__search" onSubmit={handleSearch}>
            <input type="text" placeholder="Search events, venues, or categories…"
              value={search} onChange={(e) => setSearch(e.target.value)} />
            <button type="submit" className="btn btn--accent">
              <Icon name="search" size={16} /> Search
            </button>
          </form>
        </div>
      </section>

      {!loading && featured.length > 0 && (
        <section className="section">
          <div className="section__header">
            <h2 className="section__title">Featured Events</h2>
          </div>
          <div className="scroll-row">
            {featured.map((e) => <EventCard key={e.id} event={e} />)}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section__header">
          <h2 className="section__title">Upcoming Events</h2>
          <Link href="/events" className="section__link">View all events →</Link>
        </div>
        {loading ? (
          <div className="cards-grid">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 240, borderRadius: 8 }} />)}
          </div>
        ) : upcoming.length === 0 ? (
          <div className="empty-state">
            <Icon name="calendar" size={40} className="empty-state__icon" />
            <p className="empty-state__text">No upcoming events yet</p>
            <p className="empty-state__hint">Check back soon — new events are added regularly.</p>
          </div>
        ) : (
          <div className="cards-grid">
            {upcoming.slice(0, 8).map((e) => <EventCard key={e.id} event={e} />)}
          </div>
        )}
      </section>

      {!loading && categories.length > 0 && (
        <section className="section">
          <div className="section__header">
            <h2 className="section__title">Browse by Category</h2>
          </div>
          <div className="categories-grid">
            {categories.map((c, i) => <CategoryCard key={c.id} category={c} index={i} />)}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section__header">
          <h2 className="section__title">How It Works</h2>
        </div>
        <div className="how-it-works">
          <div className="how-it-works__step">
            <div className="how-it-works__num">1</div>
            <h3>Browse</h3>
            <p>Explore events by category, city, or date and find what interests you.</p>
          </div>
          <div className="how-it-works__step">
            <div className="how-it-works__num">2</div>
            <h3>Book</h3>
            <p>Reserve your ticket in a few clicks. (Booking is launching soon!)</p>
          </div>
          <div className="how-it-works__step">
            <div className="how-it-works__num">3</div>
            <h3>Attend</h3>
            <p>Show up and enjoy — your ticket and event details are always at hand.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="organizer-cta">
          <h2>Organizing an event?</h2>
          <p>Create and manage your events, sell tickets, and reach more people with Uniora.</p>
          <Link href="/organizer/register" className="btn btn--accent">Become an Organizer</Link>
        </div>
      </section>
    </div>
  );
}
