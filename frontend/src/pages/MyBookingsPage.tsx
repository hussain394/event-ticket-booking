import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { CalendarDays, MapPin, Ticket } from "lucide-react";
import { cancelBooking, listMyBookings } from "../api/bookings";
import { getErrorMessage } from "../api/client";
import { Navbar } from "../components/Navbar";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { formatCurrency, formatDateTime } from "../utils/format";
import type { Booking } from "../types/api";

type BookingTab = "upcoming" | "past" | "cancelled";
export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tab, setTab] = useState<BookingTab>("upcoming");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      setBookings(await listMyBookings());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    // Loading state is updated by the asynchronous API request.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, []);
  const counts = useMemo(
    () => ({
      upcoming: bookings.filter(
        (b) =>
          b.status === "CONFIRMED" &&
          new Date(b.event?.dateTime ?? 0) > new Date(),
      ).length,
      past: bookings.filter(
        (b) =>
          b.status === "CONFIRMED" &&
          new Date(b.event?.dateTime ?? 0) <= new Date(),
      ).length,
      cancelled: bookings.filter((b) => b.status === "CANCELLED").length,
    }),
    [bookings],
  );
  const shown = bookings.filter((booking) =>
    tab === "cancelled"
      ? booking.status === "CANCELLED"
      : booking.status === "CONFIRMED" &&
        (tab === "upcoming"
          ? new Date(booking.event?.dateTime ?? 0) > new Date()
          : new Date(booking.event?.dateTime ?? 0) <= new Date()),
  );
  const doCancel = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      const updated = await cancelBooking(pending.id);
      setBookings((current) =>
        current.map((booking) =>
          booking.id === updated.id
            ? { ...booking, ...updated, status: "CANCELLED", canCancel: false }
            : booking,
        ),
      );
      setTab("cancelled");
      toast.success("Booking cancelled");
      setPending(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="app-shell">
      <Navbar />
      <main className="page-content bookings-page">
        <section className="page-title">
          <span className="eyebrow">YOUR PLANS</span>
          <h1>My bookings</h1>
          <p>Every good night out, all in one place.</p>
        </section>
        <div
          className="booking-tabs"
          role="tablist"
          aria-label="Filter bookings"
        >
          {(["upcoming", "past", "cancelled"] as const).map((key) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              className={tab === key ? "active" : ""}
              onClick={() => setTab(key)}
            >
              {key[0].toUpperCase() + key.slice(1)} <span>{counts[key]}</span>
            </button>
          ))}
        </div>
        {loading ? (
          <div className="booking-skeleton" />
        ) : error ? (
          <div className="state-card error-state">
            <p>{error}</p>
            <button className="secondary-button" onClick={() => void load()}>
              Try again
            </button>
          </div>
        ) : shown.length === 0 ? (
          <div className="state-card">
            <span className="empty-mark">✦</span>
            <h3>
              {tab === "cancelled"
                ? "No cancelled bookings"
                : "Nothing on the calendar yet"}
            </h3>
            <p>When you book an event, you’ll find the details here.</p>
            <a className="secondary-button" href="/events">
              Browse events
            </a>
          </div>
        ) : (
          <div className="booking-list">
            {shown.map((booking) => (
              <article className="booking-card" key={booking.id}>
                <div className="booking-card-main">
                  <div className="booking-date-tile">
                    <span>
                      {booking.event?.dateTime
                        ? new Date(booking.event.dateTime).toLocaleDateString(
                            "en-IN",
                            { month: "short" },
                          )
                        : "—"}
                    </span>
                    <strong>
                      {booking.event?.dateTime
                        ? new Date(booking.event.dateTime).getDate()
                        : "—"}
                    </strong>
                  </div>
                  <div className="booking-info">
                    <div className="booking-card-title">
                      <h2>{booking.event?.name ?? "Event"}</h2>
                      <span
                        className={`status-badge ${booking.status.toLowerCase()}`}
                      >
                        {booking.status === "CONFIRMED"
                          ? "Confirmed"
                          : "Cancelled"}
                      </span>
                    </div>
                    <p>
                      <MapPin size={14} />
                      {booking.event?.venue}
                    </p>
                    <p>
                      <CalendarDays size={14} />
                      {booking.event?.dateTime
                        ? formatDateTime(booking.event.dateTime)
                        : "Date unavailable"}
                    </p>
                  </div>
                </div>
                <div className="booking-card-details">
                  <span>
                    <Ticket size={15} />
                    {booking.tickets}{" "}
                    {booking.tickets === 1 ? "ticket" : "tickets"}
                  </span>
                  <strong>{formatCurrency(booking.totalPrice)}</strong>
                  {booking.canCancel && (
                    <button
                      className="cancel-booking"
                      onClick={() => setPending(booking)}
                    >
                      Cancel booking
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
      {pending && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`${pending.event?.name ?? "This event"} booking will be cancelled and the seats returned. This action cannot be undone.`}
          confirmLabel="Cancel booking"
          busy={busy}
          onConfirm={() => void doCancel()}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  );
}
