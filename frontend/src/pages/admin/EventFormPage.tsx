import axios from "axios";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import { createEvent, listAdminEvents, updateEvent } from "../../api/events";
import { getErrorMessage } from "../../api/client";
import { Navbar } from "../../components/Navbar";
import type { Event } from "../../types/api";
import { z } from "zod";

const eventSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Event code is required")
    .max(32, "Event code must be 32 characters or fewer"),
  name: z.string().trim().min(1, "Event name is required"),
  venue: z.string().trim().min(1, "Venue is required"),
  category: z.enum(["CONCERT", "CONFERENCE", "SPORTS", "THEATRE"]),
  dateTime: z
    .string()
    .min(1, "Date and time are required")
    .refine(
      (value) => new Date(value).getTime() > Date.now(),
      "Choose a future date and time",
    ),
  price: z.number().finite().min(0, "Price cannot be negative"),
  seatsAvailable: z
    .number()
    .int("Seats must be a whole number")
    .min(0, "Seats cannot be negative"),
});
type FormValues = {
  code: string;
  name: string;
  venue: string;
  category: Event["category"];
  dateTime: string;
  price: string;
  seatsAvailable: string;
};
const empty: FormValues = {
  code: "",
  name: "",
  venue: "",
  category: "CONCERT",
  dateTime: "",
  price: "",
  seatsAvailable: "",
};
const toLocalInput = (iso: string) => {
  const date = new Date(iso);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

export function EventFormPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState<FormValues>(empty);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(!!id);
  const [submitting, setSubmitting] = useState(false);
  const editing = !!id;
  useEffect(() => {
    if (!id) return;
    const stateEvent = (location.state as { event?: Event } | null)?.event;
    if (stateEvent) {
      // Form data is hydrated from router state when opening an edit URL.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setValues({
        code: stateEvent.code,
        name: stateEvent.name,
        venue: stateEvent.venue,
        category: stateEvent.category,
        dateTime: toLocalInput(stateEvent.dateTime),
        price: String(stateEvent.price),
        seatsAvailable: String(stateEvent.seatsAvailable),
      });
      setLoading(false);
      return;
    }
    void listAdminEvents()
      .then((events) => {
        const event = events.find((item) => item.id === id);
        if (event)
          setValues({
            code: event.code,
            name: event.name,
            venue: event.venue,
            category: event.category,
            dateTime: toLocalInput(event.dateTime),
            price: String(event.price),
            seatsAvailable: String(event.seatsAvailable),
          });
        else toast.error("Event not found");
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, location.state]);
  const set = (key: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: "" }));
  };
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = eventSchema.safeParse({
      ...values,
      code: values.code.toUpperCase(),
      price: Number(values.price),
      seatsAvailable: Number(values.seatsAvailable),
    });
    if (!parsed.success) {
      setFieldErrors(
        Object.fromEntries(
          parsed.error.issues.map((issue) => [
            String(issue.path[0]),
            issue.message,
          ]),
        ),
      );
      return;
    }
    setSubmitting(true);
    setFieldErrors({});
    const payload = {
      ...parsed.data,
      dateTime: new Date(parsed.data.dateTime).toISOString(),
    };
    try {
      if (id) await updateEvent(id, payload);
      else await createEvent(payload);
      toast.success(id ? "Event updated" : "Event created");
      navigate("/admin/events", { replace: true });
    } catch (err) {
      const code = axios.isAxiosError(err)
        ? err.response?.data?.error?.code
        : undefined;
      const message = getErrorMessage(err);
      if (code === "EVENT_CODE_EXISTS") setFieldErrors({ code: message });
      else toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <div className="app-shell">
      <Navbar />
      <main className="page-content event-form-page">
        <Link className="back-link" to="/admin/events">
          <ArrowLeft size={16} />
          Back to events
        </Link>
        <section className="form-heading">
          <span className="eyebrow">TIXLY CONTROL ROOM</span>
          <h1>{editing ? "Edit event" : "Create an event"}</h1>
          <p>
            {editing
              ? "Keep the event details up to date."
              : "Add something worth showing up for."}
          </p>
        </section>
        {loading ? (
          <div className="event-skeleton" />
        ) : (
          <form className="event-form" onSubmit={submit} noValidate>
            <label>
              Event code
              <input
                value={values.code}
                onChange={(e) => set("code", e.target.value)}
                placeholder="EVT-2026-01"
                aria-invalid={!!fieldErrors.code}
              />
              {fieldErrors.code && (
                <small className="field-error">{fieldErrors.code}</small>
              )}
            </label>
            <label>
              Event name
              <input
                value={values.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="A name people remember"
              />
              {fieldErrors.name && (
                <small className="field-error">{fieldErrors.name}</small>
              )}
            </label>
            <label>
              Venue
              <input
                value={values.venue}
                onChange={(e) => set("venue", e.target.value)}
                placeholder="Venue or city"
              />
              {fieldErrors.venue && (
                <small className="field-error">{fieldErrors.venue}</small>
              )}
            </label>
            <label>
              Category
              <select
                value={values.category}
                onChange={(e) => set("category", e.target.value)}
              >
                {["CONCERT", "CONFERENCE", "SPORTS", "THEATRE"].map(
                  (category) => (
                    <option key={category}>{category}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              Date and time
              <input
                type="datetime-local"
                value={values.dateTime}
                onChange={(e) => set("dateTime", e.target.value)}
              />
              {fieldErrors.dateTime && (
                <small className="field-error">{fieldErrors.dateTime}</small>
              )}
            </label>
            <div className="event-form-pair">
              <label>
                Ticket price (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={values.price}
                  onChange={(e) => set("price", e.target.value)}
                  placeholder="0.00"
                />
                {fieldErrors.price && (
                  <small className="field-error">{fieldErrors.price}</small>
                )}
              </label>
              <label>
                Seats available
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={values.seatsAvailable}
                  onChange={(e) => set("seatsAvailable", e.target.value)}
                  placeholder="0"
                />
                {fieldErrors.seatsAvailable && (
                  <small className="field-error">
                    {fieldErrors.seatsAvailable}
                  </small>
                )}
              </label>
            </div>
            <div className="event-form-actions">
              <Link className="secondary-button" to="/admin/events">
                Cancel
              </Link>
              <button className="primary-button" disabled={submitting}>
                {submitting
                  ? "Saving…"
                  : editing
                    ? "Save changes"
                    : "Create event"}
                <span>→</span>
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
