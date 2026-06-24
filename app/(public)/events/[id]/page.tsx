"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { publicEventApi, publicFileUrl } from "@/lib/api";
import type { PublicEventDetailRes, EventScheduleRes } from "@/lib/types";
import Icon from "@/components/icon";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}
function formatTime(t: string) {
  const [h, m] = t.split(":");
  const hour = Number(h);
  return `${hour % 12 === 0 ? 12 : hour % 12}:${m} ${hour < 12 ? "AM" : "PM"}`;
}

function groupSchedule(schedule: EventScheduleRes[]) {
  const map = new Map<string, EventScheduleRes[]>();
  for (const s of schedule) {
    if (!s.active) continue;
    const list = map.get(s.sessionDate) || [];
    list.push(s);
    map.set(s.sessionDate, list);
  }
  return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
}

export default function EventDetailPage() {
  const params = useParams();
  const eventId = Number(params.id);
  const [event, setEvent] = useState<PublicEventDetailRes | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lightboxImage, setLightboxImage] = useState<number | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!eventId) return;
    publicEventApi.getDetail(eventId)
      .then((res) => setEvent(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : "Event not found"))
      .finally(() => setLoading(false));
  }, [eventId]);

  function handleShare() {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (loading) {
    return <div className="section"><div className="skeleton" style={{ height: 320, borderRadius: 8 }} /></div>;
  }

  if (error || !event) {
    return (
      <div className="section empty-state">
        <Icon name="alert-circle" size={40} className="empty-state__icon" />
        <p className="empty-state__text">Event not found</p>
        <p className="empty-state__hint">This event may have been removed or the link is incorrect.</p>
      </div>
    );
  }

  const isCancelled = event.status === "CANCELLED";
  const activeTickets = event.tickets.filter((t) => t.active);
  const allSoldOut = activeTickets.length > 0 && activeTickets.every((t) => t.soldOut);
  const now = new Date();
  const salesNotOpen = event.registrationOpensAt && now < new Date(event.registrationOpensAt);
  const salesClosed = event.registrationClosesAt && now > new Date(event.registrationClosesAt);
  const activeImages = event.images.filter((i) => i.active);
  const activeFaqs = event.faqs.filter((f) => f.active);
  const scheduleByDay = groupSchedule(event.schedule);

  return (
    <div>
      <div className="event-hero">
        {event.coverImageId && (
          <img src={publicFileUrl(event.coverImageId)} alt={event.title} className="event-hero__cover" />
        )}
        <div className="event-hero__body">
          <h1 className="event-hero__title">{event.title}</h1>
          <div className="event-hero__meta-row">
            <span className="event-hero__meta-item"><Icon name="calendar" size={15} /> {formatDate(event.startDate)}</span>
            <span className="event-hero__meta-item"><Icon name="clock" size={15} /> {formatTime(event.startTime)}</span>
            {event.venue && (
              <span className="event-hero__meta-item"><Icon name="map-pin" size={15} /> {event.venue.name}, {event.venue.city}</span>
            )}
            {event.categoryName && <span className="badge badge--organizer">{event.categoryName}</span>}
            {event.eventTypeName && <span className="badge badge--default">{event.eventTypeName}</span>}
            <button className="btn btn--outline btn--sm" onClick={handleShare}>
              <Icon name={copied ? "check" : "link"} size={14} /> {copied ? "Copied!" : "Share"}
            </button>
          </div>
        </div>
      </div>

      <div className="event-detail">
        <div>
          {isCancelled && (
            <div className="cancelled-banner">
              <Icon name="alert-circle" size={18} />
              This event has been cancelled{event.cancellationPolicy ? "." : " by the organizer."}
            </div>
          )}

          <div className="event-detail__section">
            <h2>About this event</h2>
            <p style={{ color: "var(--text-secondary)", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
              {event.description || event.shortDescription}
            </p>
            {event.tags.length > 0 && (
              <div className="event-detail__tags">
                {event.tags.map((t) => <span key={t} className="badge badge--default">{t}</span>)}
              </div>
            )}
          </div>

          {scheduleByDay.length > 0 && (
            <div className="event-detail__section">
              <h2>Schedule</h2>
              {scheduleByDay.map(([date, sessions]) => (
                <div key={date} className="schedule-day">
                  <div className="schedule-day__date">{formatDate(date)}</div>
                  {sessions.map((s) => (
                    <div key={s.id} className="schedule-session">
                      <div className="schedule-session__time">{formatTime(s.startTime)}</div>
                      <div>
                        <div className="schedule-session__title">{s.title}</div>
                        {s.description && <div className="schedule-session__desc">{s.description}</div>}
                        {s.speakerName && (
                          <div className="schedule-session__speaker">
                            {s.speakerName}{s.speakerTitle ? `, ${s.speakerTitle}` : ""}
                            {s.locationDetail ? ` · ${s.locationDetail}` : ""}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {event.venue && (
            <div className="event-detail__section">
              <h2>Venue</h2>
              <div className="venue-card">
                {event.venue.coverImageId && (
                  <img src={publicFileUrl(event.venue.coverImageId)} alt={event.venue.name} className="venue-card__image" />
                )}
                <div style={{ fontWeight: 600 }}>{event.venue.name}</div>
                <div style={{ color: "var(--text-secondary)", fontSize: 14 }}>
                  {event.venue.addressLine1}{event.venue.addressLine2 ? `, ${event.venue.addressLine2}` : ""}, {event.venue.city}
                  {event.venue.state ? `, ${event.venue.state}` : ""} {event.venue.country}
                </div>
                {event.venue.venueTypeName && <span className="badge badge--default" style={{ width: "fit-content" }}>{event.venue.venueTypeName}</span>}
                {event.venue.totalCapacity && (
                  <div style={{ fontSize: 13, color: "var(--text-tertiary)" }}>Capacity: {event.venue.totalCapacity}</div>
                )}
                {event.venue.latitude != null && event.venue.longitude != null && (
                  <a href={`https://www.google.com/maps?q=${event.venue.latitude},${event.venue.longitude}`}
                    target="_blank" rel="noopener noreferrer" className="btn btn--outline btn--sm" style={{ width: "fit-content" }}>
                    <Icon name="map-pin" size={14} /> View on map
                  </a>
                )}
              </div>
            </div>
          )}

          {activeImages.length > 0 && (
            <div className="event-detail__section">
              <h2>Gallery</h2>
              <div className="gallery-grid">
                {activeImages.map((img) => (
                  <div key={img.id} className="gallery-grid__item" onClick={() => setLightboxImage(img.storedObjectId)}>
                    <img src={publicFileUrl(img.storedObjectId)} alt={img.caption || event.title} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeFaqs.length > 0 && (
            <div className="event-detail__section">
              <h2>Frequently Asked Questions</h2>
              {activeFaqs.map((f) => (
                <div key={f.id} className="faq-item">
                  <button className="faq-item__q" onClick={() => setOpenFaq(openFaq === f.id ? null : f.id)}>
                    {f.question}
                    <Icon name={openFaq === f.id ? "chevron-down" : "chevron-right"} size={16} />
                  </button>
                  {openFaq === f.id && <div className="faq-item__a">{f.answer}</div>}
                </div>
              ))}
            </div>
          )}

          {(event.cancellationPolicy || event.termsAndConditions) && (
            <div className="event-detail__section">
              <h2>Policies</h2>
              {event.cancellationPolicy && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>Cancellation Policy</div>
                  <p style={{ fontSize: 14, color: "var(--text-secondary)", whiteSpace: "pre-wrap" }}>{event.cancellationPolicy}</p>
                </div>
              )}
              {event.termsAndConditions && (
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>Terms &amp; Conditions</div>
                  <p style={{ fontSize: 14, color: "var(--text-secondary)", whiteSpace: "pre-wrap" }}>{event.termsAndConditions}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {!isCancelled && (
          <div className="ticket-card">
            <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>Tickets</h2>
            {salesNotOpen ? (
              <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>Ticket sales haven&apos;t opened yet.</p>
            ) : salesClosed ? (
              <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>Registration for this event has closed.</p>
            ) : activeTickets.length === 0 ? (
              <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>No tickets available yet.</p>
            ) : (
              activeTickets.map((t) => (
                <div key={t.id} className="ticket-row">
                  <div>
                    <div className="ticket-row__name">{t.name}</div>
                    <div className="ticket-row__meta">
                      {t.soldOut ? "Sold out" : `${t.availableQuantity} left`}
                    </div>
                  </div>
                  <div className="ticket-row__price">{t.price === 0 ? "Free" : `${event.currencyCode || ""} ${t.price}`}</div>
                </div>
              ))
            )}
            <button className="btn btn--accent btn--block" style={{ marginTop: 16 }} disabled>
              {allSoldOut ? "Sold Out" : "Book Now — Coming Soon"}
            </button>
          </div>
        )}
      </div>

      {lightboxImage != null && (
        <div className="lightbox" onClick={() => setLightboxImage(null)}>
          <button className="lightbox__close" onClick={() => setLightboxImage(null)}><Icon name="x" size={20} /></button>
          <img src={publicFileUrl(lightboxImage)} alt="" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
