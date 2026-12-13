import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, CirclePlus, Pencil, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { addSeats, deleteEvent, listAdminEvents } from "../../api/events";
import { getErrorMessage } from "../../api/client";
import { Navbar } from "../../components/Navbar";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { formatCurrency, formatDateTime } from "../../utils/format";
import type { Event } from "../../types/api";

export function AdminEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<Event | null>(null);
  const [adding, setAdding] = useState<Event | null>(null);
  const [seats, setSeats] = useState("10");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      setEvents(await listAdminEvents());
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
  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteEvent(deleting.id);
      setEvents((all) => all.filter((event) => event.id !== deleting.id));
      toast.success("Event deleted");
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const add = async () => {
    if (!adding) return;
    const amount = Number(seats);
    if (!Number.isInteger(amount) || amount < 1) return;
    setBusy(true);
    try {
      const updated = await addSeats(adding.id, amount);
      setEvents((all) =>
        all.map((event) => (event.id === updated.id ? updated : event)),
      );
      toast.success(`${amount} seats added`);
      setAdding(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="app-shell">
      <Navbar />
      <main className="page-content admin-page">
        <div className="admin-title-row">
          <div className="page-title">
            <span className="eyebrow">TIXLY CONTROL ROOM</span>
            <h1>Events</h1>
            <p>Manage the lineup and keep every seat in view.</p>
          </div>
          <Link className="primary-link" to="/admin/events/new">
            <CirclePlus size={17} />
            New event
          </Link>
        </div>
        {loading ? (
          <div className="event-skeleton" />
        ) : error ? (
          <div className="state-card error-state">
            <p>{error}</p>
            <button className="secondary-button" onClick={() => void load()}>
              Try again
            </button>
          </div>
        ) : events.length === 0 ? (
          <div className="state-card">
            <span className="empty-mark">✦</span>
            <h3>No events yet</h3>
            <p>Create the first event to get the lineup started.</p>
            <Link className="secondary-button" to="/admin/events/new">
              Create an event
            </Link>
          </div>
        ) : (
          <>
            <div className="admin-event-count">
              {events.length} {events.length === 1 ? "event" : "events"}
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Date & time</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Seats</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => (
                    <tr key={event.id}>
                      <td>
                        <strong>{event.name}</strong>
                        <small>
                          {event.code} · {event.venue}
                        </small>
                      </td>
                      <td>
                        <CalendarDays size={14} />
                        {formatDateTime(event.dateTime)}
                      </td>
                      <td>
                        <span
                          className={`category-badge ${event.category.toLowerCase()}`}
                        >
                          {event.category}
                        </span>
                      </td>
                      <td>{formatCurrency(event.price)}</td>
                      <td>{event.seatsAvailable}</td>
                      <td className="admin-actions">
                        <Link
                          to={`/admin/events/${event.id}/edit`}
                          state={{ event }}
                          aria-label={`Edit ${event.name}`}
                        >
                          <Pencil size={16} />
                        </Link>
                        <button
                          aria-label={`Add seats to ${event.name}`}
                          onClick={() => {
                            setSeats("10");
                            setAdding(event);
                          }}
                        >
                          <Plus size={18} />
                        </button>
                        <button
                          className="delete-icon"
                          aria-label={`Delete ${event.name}`}
                          onClick={() => setDeleting(event)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="admin-event-cards">
              {events.map((event) => (
                <article className="admin-event-card" key={event.id}>
                  <div>
                    <span
                      className={`category-badge ${event.category.toLowerCase()}`}
                    >
                      {event.category}
                    </span>
                    <h2>{event.name}</h2>
                    <p>
                      {event.code} · {event.venue}
                    </p>
                    <p>
                      {formatDateTime(event.dateTime)} ·{" "}
                      {formatCurrency(event.price)} · {event.seatsAvailable}{" "}
                      seats
                    </p>
                  </div>
                  <div className="admin-card-actions">
                    <Link
                      to={`/admin/events/${event.id}/edit`}
                      state={{ event }}
                    >
                      Edit
                    </Link>
                    <button
                      onClick={() => {
                        setSeats("10");
                        setAdding(event);
                      }}
                    >
                      Add seats
                    </button>
                    <button
                      className="delete-icon"
                      onClick={() => setDeleting(event)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </main>
      {deleting && (
        <ConfirmDialog
          title="Delete this event?"
          message={`“${deleting.name}” and its bookings will be permanently removed.`}
          confirmLabel="Delete event"
          busy={busy}
          onConfirm={() => void remove()}
          onCancel={() => setDeleting(null)}
        />
      )}
      {adding && (
        <div className="confirm-backdrop">
          <section
            className="confirm-dialog seats-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="seats-title"
          >
            <h2 id="seats-title">Add seats</h2>
            <p>Add inventory to {adding.name}.</p>
            <label>
              Number of seats
              <input
                aria-label="Number of seats"
                type="number"
                min="1"
                step="1"
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
              />
            </label>
            <div className="confirm-actions">
              <button
                className="secondary-button"
                disabled={busy}
                onClick={() => setAdding(null)}
              >
                Cancel
              </button>
              <button
                className="primary-button"
                disabled={
                  busy || !Number.isInteger(Number(seats)) || Number(seats) < 1
                }
                onClick={() => void add()}
              >
                {busy ? "Adding…" : "Add seats"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
