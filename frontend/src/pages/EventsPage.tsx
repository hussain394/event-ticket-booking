import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarDays, Sparkles } from "lucide-react";
import { listEvents, searchEvents } from "../api/events";
import { getErrorMessage } from "../api/client";
import { Navbar } from "../components/Navbar";
import { EventCard } from "../components/EventCard";
import { SearchFilters, type EventFilters } from "../components/SearchFilters";
import { BookingModal } from "../components/BookingModal";
import type { Event } from "../types/api";

const filterKeys: (keyof EventFilters)[] = [
  "name",
  "venue",
  "category",
  "dateFrom",
  "dateTo",
  "minPrice",
  "maxPrice",
];
export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filterKey = searchParams.toString();
  const filters = useMemo(
    () =>
      Object.fromEntries(
        filterKeys.map((key) => [key, new URLSearchParams(filterKey).get(key) || undefined]),
      ) as EventFilters,
    [filterKey],
  );
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Event | null>(null);
  const invalidPrice =
    !!filters.minPrice &&
    !!filters.maxPrice &&
    Number(filters.minPrice) > Number(filters.maxPrice);
  const invalidDate =
    !!filters.dateFrom && !!filters.dateTo && filters.dateFrom > filters.dateTo;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = filterKey
        ? await searchEvents(Object.fromEntries(new URLSearchParams(filterKey).entries()))
        : await listEvents();
      setEvents(result);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filterKey]);
  useEffect(() => {
    if (invalidPrice || invalidDate) {
      // Invalid URL-backed filters should stop the initial skeleton and skip the request.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      setError("");
      return;
    }
    void load();
  }, [load, invalidPrice, invalidDate]);
  const updateFilters = useCallback(
    (next: EventFilters) => {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(next))
        if (value) params.set(key, value);
      setSearchParams(params, { replace: true });
    },
    [setSearchParams],
  );
  const onBooked = () => {
    setSelected(null);
    void load();
  };
  return (
    <div className="app-shell">
      <Navbar />
      <main className="page-content">
        <section className="events-hero">
          <div>
            <span className="eyebrow">
              <Sparkles size={13} /> YOUR CITY IS THE STAGE
            </span>
            <h1>
              Find your next
              <br />
              <em>unforgettable.</em>
            </h1>
            <p>Live music, big ideas, and the moments in between.</p>
          </div>
          <div className="hero-note">
            <CalendarDays size={19} />
            <span>
              Make tonight
              <br />
              mean more.
            </span>
          </div>
        </section>
        <SearchFilters
          filters={filters}
          onChange={updateFilters}
          onClear={() => setSearchParams({}, { replace: true })}
        />
        <div className="section-heading">
          <div>
            <span className="eyebrow">THE LINEUP</span>
            <h2>{filterKey ? "Your matches" : "Coming up"}</h2>
          </div>
          {!loading && !error && (
            <span className="result-count">
              {events.length} {events.length === 1 ? "event" : "events"}
            </span>
          )}
        </div>
        {loading ? (
          <div className="event-grid" aria-label="Loading events">
            {[1, 2, 3].map((n) => (
              <div key={n} className="event-skeleton" />
            ))}
          </div>
        ) : error ? (
          <div className="state-card error-state">
            <strong>We couldn’t load the events.</strong>
            <p>{error}</p>
            <button className="secondary-button" onClick={() => void load()}>
              Try again
            </button>
          </div>
        ) : events.length === 0 ? (
          <div className="state-card">
            <span className="empty-mark">✦</span>
            <h3>No events found</h3>
            <p>
              Try changing your search or clear the filters to see the full
              lineup.
            </p>
            {filterKey && (
              <button
                className="secondary-button"
                onClick={() => setSearchParams({}, { replace: true })}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="event-grid">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={setSelected} />
            ))}
          </div>
        )}
      </main>
      {selected && (
        <BookingModal
          event={selected}
          onClose={() => setSelected(null)}
          onBooked={onBooked}
        />
      )}
    </div>
  );
}
