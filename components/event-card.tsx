import Link from "next/link";
import type { PublicEventListRes } from "@/lib/types";
import { publicFileUrl } from "@/lib/api";
import Icon from "./icon";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function EventCard({ event }: { event: PublicEventListRes }) {
  return (
    <Link href={`/events/${event.id}`} className="event-card">
      <div className="event-card__image-wrap">
        {event.coverImageId ? (
          <img src={publicFileUrl(event.coverImageId)} alt={event.title} className="event-card__image" />
        ) : (
          <div className="event-card__image-fallback"><Icon name="image" size={32} /></div>
        )}
        {event.categoryName && (
          <span className="badge badge--organizer event-card__badge">{event.categoryName}</span>
        )}
      </div>
      <div className="event-card__body">
        <span className="event-card__date">{formatDate(event.startDate)}</span>
        <h3 className="event-card__title">{event.title}</h3>
        {event.venueName && (
          <div className="event-card__meta">
            <Icon name="map-pin" size={14} />
            {event.venueName}{event.city ? `, ${event.city}` : ""}
          </div>
        )}
        <div className="event-card__footer">
          <span className="event-card__price">
            {event.free ? "Free" : event.minPrice != null ? `From $${event.minPrice}` : "—"}
          </span>
        </div>
      </div>
    </Link>
  );
}
