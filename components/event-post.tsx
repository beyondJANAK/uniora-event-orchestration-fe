"use client";

import Link from "next/link";
import { publicFileUrl } from "@/lib/api";
import type { PublicEventListRes } from "@/lib/types";
import Icon from "./icon";

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric", year: "numeric",
  });
}

function isEnded(endDateStr: string | undefined | null): boolean {
  if (!endDateStr) return false;
  return new Date(endDateStr).getTime() < Date.now();
}

function daysUntil(dateStr: string): string {
  const diff = Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000);
  if (diff <= 0) return "Happening now";
  if (diff === 1) return "Tomorrow";
  if (diff <= 7) return `In ${diff} days`;
  return fmtDate(dateStr);
}

function initials(name: string | null | undefined) {
  if (!name) return "?";
  return name.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

export default function EventPost({ event, index = 0 }: { event: PublicEventListRes; index?: number }) {
  const hasOrganizer = !!event.organizerName;
  const ended = isEnded(event.endDate);

  return (
    <article className="event-post" style={{ animationDelay: `${index * 60}ms` }}>
      {/* Organizer header */}
      <div className="event-post__header">
        {hasOrganizer && event.organizerId ? (
          <Link href={`/organizer/${event.organizerId}`} className="event-post__organizer">
            <div className="event-post__avatar">{initials(event.organizerName)}</div>
            <div className="event-post__org-info">
              <span className="event-post__org-name">{event.organizerName}</span>
              <span className="event-post__org-meta">Event Organizer</span>
            </div>
          </Link>
        ) : (
          <div className="event-post__organizer" style={{ pointerEvents: "none" }}>
            <div className="event-post__avatar">U</div>
            <div className="event-post__org-info">
              <span className="event-post__org-name">Uniora</span>
              <span className="event-post__org-meta">Official</span>
            </div>
          </div>
        )}
        <div className="event-post__header-right">
          {ended ? (
            <span className="event-post__ended-pill">Ended</span>
          ) : (
            <>
              {event.featured && (
                <span className="event-post__featured-pill">
                  <Icon name="star" size={11} /> Featured
                </span>
              )}
              <span className="event-post__when">{daysUntil(event.startDate)}</span>
            </>
          )}
        </div>
      </div>

      {/* Cover image */}
      <Link href={`/events/${event.id}`} className="event-post__cover-link">
        <div className="event-post__cover">
          {event.coverImageId ? (
            <img
              src={publicFileUrl(event.coverImageId)}
              alt={event.title}
              className="event-post__cover-img"
              loading="lazy"
            />
          ) : (
            <div className="event-post__cover-fallback">
              <Icon name="image" size={36} />
            </div>
          )}
          {event.categoryName && (
            <span className="event-post__category">{event.categoryName}</span>
          )}
        </div>
      </Link>

      {/* Body */}
      <div className="event-post__body">
        <Link href={`/events/${event.id}`} className="event-post__title">
          {event.title}
        </Link>

        {event.shortDescription && (
          <p className="event-post__desc">{event.shortDescription}</p>
        )}

        <div className="event-post__meta">
          <span className="event-post__meta-item">
            <Icon name="calendar" size={13} />
            {fmtDate(event.startDate)}
          </span>
          {(event.venueName || event.city) && (
            <span className="event-post__meta-item">
              <Icon name="map-pin" size={13} />
              {event.venueName || event.city}{event.venueName && event.city ? `, ${event.city}` : ""}
            </span>
          )}
        </div>

        <div className="event-post__footer">
          <span className="event-post__price">
            {event.free ? (
              <span className="event-post__price-free">Free</span>
            ) : event.minPrice != null ? (
              <>From <strong>NPR {event.minPrice.toLocaleString()}</strong></>
            ) : "—"}
          </span>
          <Link href={`/events/${event.id}`} className="btn btn--primary btn--sm">
            View Event <Icon name="arrow-right" size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
