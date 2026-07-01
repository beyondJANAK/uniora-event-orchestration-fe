"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { publicEventApi, publicFileUrl } from "@/lib/api";
import type { PublicEventListRes } from "@/lib/types";
import Icon from "@/components/icon";

/* ─── Animated counter ─── */
function useCountUp(target: number, duration = 2000) {
  const [count, setCount] = useState(0);
  const startedRef = useRef(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !startedRef.current) {
        startedRef.current = true;
        const t0 = performance.now();
        const tick = (now: number) => {
          const p = Math.min((now - t0) / duration, 1);
          setCount(Math.floor((1 - Math.pow(1 - p, 4)) * target));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.4 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [target, duration]);
  return { count, ref };
}

function StatCard({ icon, value, suffix, label }: { icon: string; value: number; suffix: string; label: string }) {
  const { count, ref } = useCountUp(value);
  return (
    <div className="home-stat">
      <div className="home-stat__icon-wrap">
        <Icon name={icon as Parameters<typeof Icon>[0]["name"]} size={22} />
      </div>
      <div className="home-stat__value">
        <span ref={ref}>{count.toLocaleString()}</span>
        <span className="home-stat__suffix">{suffix}</span>
      </div>
      <div className="home-stat__label">{label}</div>
    </div>
  );
}

/* ─── 3D Revolving Carousel ─── */
function FeaturedCarousel({ events, loading }: { events: PublicEventListRes[]; loading: boolean }) {
  const n = Math.min(events.length, 7);
  const [current, setCurrent] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const angleStep = n > 0 ? 360 / n : 0;
  const radius = Math.max(280, n * 46);

  const startTimer = () => {
    clearInterval(timerRef.current);
    if (n > 1) timerRef.current = setInterval(() => setCurrent((c) => (c + 1) % n), 3600);
  };
  useEffect(() => {
    startTimer();
    return () => clearInterval(timerRef.current);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  function go(dir: number) { setCurrent((c) => (c + dir + n) % n); startTimer(); }

  const fmt = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });

  if (loading) {
    return (
      <div className="fc fc--loading">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ width: 195, height: 275, borderRadius: 12, flexShrink: 0 }} />
        ))}
      </div>
    );
  }
  if (events.length === 0) return <p className="home-section__empty">No featured events right now.</p>;

  const visible = events.slice(0, n);

  return (
    <div className="fc" onMouseEnter={() => clearInterval(timerRef.current)} onMouseLeave={startTimer}>
      <div className="fc__scene">
        <div className="fc__track" style={{ transform: `rotateY(${-current * angleStep}deg)` }}>
          {visible.map((event, i) => {
            const isActive = i === current;
            return (
              <div
                key={event.id}
                className={`fc__item${isActive ? " fc__item--on" : ""}`}
                style={{ transform: `rotateY(${i * angleStep}deg) translateZ(${radius}px)` }}
                onClick={() => !isActive && go(i > current ? 1 : -1)}
              >
                {isActive ? (
                  <Link href={`/events/${event.id}`} className="fc__card">
                    <div className="fc__card-img">
                      {event.coverImageId
                        ? <img src={publicFileUrl(event.coverImageId)} alt={event.title} loading="lazy" />
                        : <div className="fc__card-fallback"><Icon name="image" size={28} /></div>}
                    </div>
                    <div className="fc__card-body">
                      {event.categoryName && <span className="fc__cat">{event.categoryName}</span>}
                      <h3 className="fc__title">{event.title}</h3>
                      <div className="fc__meta">
                        <span><Icon name="calendar" size={11} />{fmt(event.startDate)}</span>
                        {event.city && <span><Icon name="map-pin" size={11} />{event.city}</span>}
                      </div>
                      <span className="fc__price">{event.free ? "Free" : event.minPrice != null ? `NPR ${event.minPrice.toLocaleString()}` : ""}</span>
                    </div>
                  </Link>
                ) : (
                  <div className="fc__card fc__card--dim">
                    <div className="fc__card-img">
                      {event.coverImageId
                        ? <img src={publicFileUrl(event.coverImageId)} alt={event.title} loading="lazy" />
                        : <div className="fc__card-fallback"><Icon name="image" size={28} /></div>}
                    </div>
                    <div className="fc__card-body"><h3 className="fc__title">{event.title}</h3></div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {n > 1 && (
        <>
          <button className="fc__nav fc__nav--l" onClick={() => go(-1)} aria-label="Previous"><Icon name="chevron-left" size={16} /></button>
          <button className="fc__nav fc__nav--r" onClick={() => go(1)} aria-label="Next"><Icon name="chevron-right" size={16} /></button>
          <div className="fc__dots">
            {visible.map((_, i) => (
              <button key={i} className={`fc__dot${i === current ? " fc__dot--on" : ""}`} onClick={() => { setCurrent(i); startTimer(); }} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ─── Compact upcoming list ─── */
function UpcomingList({ events, loading }: { events: PublicEventListRes[]; loading: boolean }) {
  const fmt = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const badge = (d: string) => {
    const diff = Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
    if (diff <= 0) return "Now";
    if (diff === 1) return "Tomorrow";
    if (diff <= 7) return `${diff}d`;
    return null;
  };

  if (loading) return (
    <div className="up-list">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 58, borderRadius: 10 }} />
      ))}
    </div>
  );
  if (events.length === 0) return <p className="home-section__empty">No upcoming events right now.</p>;

  return (
    <div className="up-list">
      {events.slice(0, 6).map((e) => {
        const b = badge(e.startDate);
        return (
          <Link key={e.id} href={`/events/${e.id}`} className="up-item">
            <div className="up-item__img">
              {e.coverImageId
                ? <img src={publicFileUrl(e.coverImageId)} alt={e.title} loading="lazy" />
                : <div className="up-item__img-fb"><Icon name="calendar" size={13} /></div>}
            </div>
            <div className="up-item__info">
              <span className="up-item__title">{e.title}</span>
              <span className="up-item__meta">
                <Icon name="calendar" size={11} />{fmt(e.startDate)}
                {e.city && <><Icon name="map-pin" size={11} />{e.city}</>}
              </span>
            </div>
            {b && <span className="up-item__badge">{b}</span>}
          </Link>
        );
      })}
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [searchDraft, setSearchDraft] = useState("");
  const [featured, setFeatured] = useState<PublicEventListRes[]>([]);
  const [upcoming, setUpcoming] = useState<PublicEventListRes[]>([]);
  const [loadingF, setLoadingF] = useState(true);
  const [loadingU, setLoadingU] = useState(true);

  useEffect(() => {
    publicEventApi.getFeatured()
      .then((r) => setFeatured(r.data.slice(0, 7)))
      .catch(() => {})
      .finally(() => setLoadingF(false));
    publicEventApi.getUpcoming()
      .then((r) => setUpcoming(r.data.slice(0, 6)))
      .catch(() => {})
      .finally(() => setLoadingU(false));
  }, []);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const q = searchDraft.trim();
    router.push(q ? `/events?search=${encodeURIComponent(q)}` : "/events");
  }

  return (
    <div className="home-page">

      {/* ══ HERO ══ */}
      <section className="home-hero home-hero--rich">
        <div className="home-hero__canvas" aria-hidden>
          <div className="home-orbit home-orbit--lg"><div className="home-orbit__planet home-orbit__planet--1" /></div>
          <div className="home-orbit home-orbit--md"><div className="home-orbit__planet home-orbit__planet--2" /></div>
          <div className="home-orbit home-orbit--sm"><div className="home-orbit__planet home-orbit__planet--3" /></div>
          <div className="home-pulse home-pulse--1" />
          <div className="home-pulse home-pulse--2" />
          <div className="home-blob home-blob--a" />
          <div className="home-blob home-blob--b" />
          <div className="home-blob home-blob--c" />
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i} className="home-dot" style={{
              "--x": `${8 + (i * 5.3) % 84}%`,
              "--y": `${10 + (i * 7.7) % 80}%`,
              "--d": `${(i * 0.4).toFixed(1)}s`,
              "--s": `${3 + (i % 4)}px`,
            } as React.CSSProperties} />
          ))}
          <div className="home-hero__grid" />
        </div>
        <div className="home-hero__inner">
          <div className="home-hero__badge">
            <span className="home-hero__badge-dot" />
            Discover · Experience · Connect
          </div>
          <h1 className="home-hero__title">
            Your Gateway to<br />
            <span className="home-hero__accent home-hero__accent--animated">Unforgettable Events</span>
          </h1>
          <p className="home-hero__sub">
            Concerts, conferences, workshops &amp; more — find what&apos;s happening near you and be part of it.
          </p>
          <form className="home-hero__search" onSubmit={handleSearch}>
            <span className="home-hero__search-icon"><Icon name="search" size={18} /></span>
            <input type="text" placeholder="Search events, venues, categories…"
              value={searchDraft} onChange={(e) => setSearchDraft(e.target.value)}
              className="home-hero__search-input" />
            <button type="submit" className="btn btn--primary">Search</button>
          </form>
          <div className="home-hero__cta-row">
            <Link href="/events/featured" className="home-hero__cta-link"><Icon name="star" size={13} /> Featured</Link>
            <span className="home-hero__cta-dot">·</span>
            <Link href="/events/upcoming" className="home-hero__cta-link"><Icon name="calendar" size={13} /> Upcoming</Link>
            <span className="home-hero__cta-dot">·</span>
            <Link href="/events" className="home-hero__cta-link"><Icon name="search" size={13} /> Browse All</Link>
            <span className="home-hero__cta-dot">·</span>
            <Link href="/organizer/register" className="home-hero__cta-link"><Icon name="user-plus" size={13} /> Host an Event</Link>
          </div>
        </div>
        <div className="home-hero__scroll-cue" aria-hidden>
          <div className="home-hero__scroll-mouse"><div className="home-hero__scroll-wheel" /></div>
        </div>
      </section>

      {/* ══ ORGANIZER BANNER (overlaps hero bottom) ══ */}
      <section className="organizer-banner">
        <div className="organizer-banner__inner">
          <div className="organizer-banner__left">
            <div className="organizer-banner__icon-wrap"><Icon name="trending-up" size={22} /></div>
            <div>
              <h2 className="organizer-banner__title">Manage your events with Uniora</h2>
              <p className="organizer-banner__sub">Ticketing, attendee management, analytics — everything in one platform.</p>
            </div>
          </div>
          <Link href="/organizer/register" className="organizer-banner__cta">
            <Icon name="user-plus" size={15} /> Register as Organizer
          </Link>
        </div>
      </section>

      {/* ══ STATS (right after hero + banner) ══ */}
      <section className="home-stats">
        <div className="home-stats__inner">
          <StatCard icon="calendar" value={500} suffix="+" label="Events Hosted" />
          <div className="home-stats__divider" />
          <StatCard icon="users" value={12000} suffix="+" label="Happy Attendees" />
          <div className="home-stats__divider" />
          <StatCard icon="user" value={150} suffix="+" label="Active Organizers" />
          <div className="home-stats__divider" />
          <StatCard icon="map-pin" value={30} suffix="+" label="Cities Covered" />
        </div>
      </section>

      {/* ══ SPOTLIGHT: featured carousel + upcoming list ══ */}
      <section className="home-spotlight">
        <div className="home-spotlight__inner">

          {/* Left — 3D carousel */}
          <div className="home-spotlight__left">
            <div className="home-spotlight__panel-head">
              <div>
                <div className="home-section__pill home-section__pill--gold">
                  <Icon name="star" size={11} /> Featured
                </div>
                <h2 className="home-spotlight__title">In the Spotlight</h2>
              </div>
              <Link href="/events/featured" className="home-section__all">
                See all <Icon name="arrow-right" size={14} />
              </Link>
            </div>
            <FeaturedCarousel events={featured} loading={loadingF} />
          </div>

          <div className="home-spotlight__sep" />

          {/* Right — upcoming list */}
          <div className="home-spotlight__right">
            <div className="home-spotlight__panel-head">
              <div>
                <div className="home-section__pill home-section__pill--blue">
                  <Icon name="clock" size={11} /> Upcoming
                </div>
                <h2 className="home-spotlight__title">Coming Up</h2>
              </div>
              <Link href="/events/upcoming" className="home-section__all">
                See all <Icon name="arrow-right" size={14} />
              </Link>
            </div>
            <UpcomingList events={upcoming} loading={loadingU} />
          </div>
        </div>
      </section>

      {/* ══ ORGANIZER CTA — clean centered ══ */}
      <section className="home-org-cta">
        <div className="home-org-cta__bg" aria-hidden>
          <div className="home-org-cta__blob home-org-cta__blob--a" />
          <div className="home-org-cta__blob home-org-cta__blob--b" />
          <div className="home-org-cta__grid" />
        </div>
        <div className="home-org-cta__center">
          <div className="home-section__pill home-section__pill--light">
            <Icon name="trending-up" size={11} /> For Event Organizers
          </div>
          <h2 className="home-org-cta__headline">Ready to Host Your Own Event?</h2>
          <p className="home-org-cta__sub">
            Join hundreds of organizers using Uniora to plan, sell tickets, manage staff, and track performance — all in one place.
          </p>

          <div className="home-org-cta__tiles">
            {[
              { icon: "ticket",    title: "Ticket Sales",       desc: "Sell tickets online with eSewa & Khalti integration" },
              { icon: "bar-chart", title: "Live Analytics",     desc: "Real-time attendance and revenue dashboards" },
              { icon: "users",     title: "Staff Management",   desc: "Assign volunteers, gate keepers and tasks" },
              { icon: "bell",      title: "Notifications",      desc: "Multi-channel updates to all your attendees" },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="home-org-cta__tile">
                <div className="home-org-cta__tile-icon">
                  <Icon name={icon as Parameters<typeof Icon>[0]["name"]} size={20} />
                </div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>

          <div className="home-org-cta__actions">
            <Link href="/organizer/register" className="btn btn--primary home-org-cta__btn-primary">
              <Icon name="user-plus" size={16} /> Get Started Free
            </Link>
            <Link href="/about" className="btn btn--outline home-org-cta__btn-outline">
              Learn More
            </Link>
          </div>
        </div>
      </section>

      {/* ══ HOW IT WORKS ══ */}
      <section className="home-how">
        <div className="home-how__inner">
          <div className="home-section__pill home-section__pill--purple" style={{ margin: "0 auto 12px" }}>
            <Icon name="zap" size={11} /> Simple &amp; Fast
          </div>
          <h2 className="home-how__title">How Uniora Works</h2>
          <p className="home-how__sub">Three steps from discovery to experience</p>
          <div className="home-steps">
            <div className="home-step">
              <div className="home-step__num">01</div>
              <div className="home-step__icon-wrap"><Icon name="search" size={26} /></div>
              <h3>Discover Events</h3>
              <p>Browse hundreds of events by category, city, date or price. Smart filters to find exactly what you&apos;re looking for.</p>
            </div>
            <div className="home-step__connector" aria-hidden><Icon name="chevron-right" size={18} /></div>
            <div className="home-step">
              <div className="home-step__num">02</div>
              <div className="home-step__icon-wrap"><Icon name="ticket" size={26} /></div>
              <h3>Book Your Spot</h3>
              <p>Secure tickets in minutes with fast checkout via eSewa or Khalti. Get instant confirmation to your inbox.</p>
            </div>
            <div className="home-step__connector" aria-hidden><Icon name="chevron-right" size={18} /></div>
            <div className="home-step">
              <div className="home-step__num">03</div>
              <div className="home-step__icon-wrap"><Icon name="star" size={26} /></div>
              <h3>Enjoy &amp; Share</h3>
              <p>Show up, scan your QR ticket, and have an amazing time. Leave a review to help others discover great events.</p>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
