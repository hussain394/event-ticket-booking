import { CalendarDays, MapPin, Ticket } from "lucide-react";
import { format } from "date-fns";
import type { Event } from "../types/api";
import { canBook, hasStarted, isSoldOut } from "../utils/eventStatus";

const priceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});
const categoryName: Record<Event["category"], string> = {
  CONCERT: "Concert",
  CONFERENCE: "Conference",
  SPORTS: "Sports",
  THEATRE: "Theatre",
};

export function EventCard({
  event,
  onBook,
}: {
  event: Event;
  onBook: (event: Event) => void;
}) {
  const soldOut = isSoldOut(event);
  const started = hasStarted(event);
  const disabled = !canBook(event);
  const reason = soldOut
    ? "Sold out"
    : started
      ? "Event has started"
      : "Book tickets";
  return (
    <article className={`event-card category-${event.category.toLowerCase()}`}>
      <div className="event-card-top">
        <span className={`category-badge ${event.category.toLowerCase()}`}>
          {categoryName[event.category]}
        </span>
        <span className="event-code">{event.code}</span>
      </div>
      <h2>{event.name}</h2>
      <p className="event-meta">
        <MapPin size={16} />
        {event.venue}
      </p>
      <p className="event-meta">
        <CalendarDays size={16} />
        {format(new Date(event.dateTime), "EEE, d MMM yyyy · h:mm a")}
      </p>
      <div className="event-card-bottom">
        <div>
          <strong>{priceFormatter.format(event.price)}</strong>
          <span className="seat-count">
            <Ticket size={14} />
            {soldOut ? "No seats left" : `${event.seatsAvailable} seats left`}
          </span>
        </div>
        <button
          className="book-button"
          type="button"
          disabled={disabled}
          title={reason}
          aria-label={`${reason}: ${event.name}`}
          onClick={() => onBook(event)}
        >
          {disabled ? reason : "Book tickets"}
        </button>
      </div>
    </article>
  );
}
