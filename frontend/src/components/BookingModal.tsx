import { useEffect, useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import toast from "react-hot-toast";
import type { Event } from "../types/api";
import { bookEvent } from "../api/bookings";
import { getErrorMessage } from "../api/client";
import { formatCurrency } from "../utils/format";

export function BookingModal({
  event,
  onClose,
  onBooked,
}: {
  event: Event;
  onClose: () => void;
  onBooked: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute("open", "");
    return () => {
      if (dialog.open && dialog.close) dialog.close();
      else dialog.removeAttribute("open");
    };
  }, []);
  const close = () => {
    if (dialogRef.current?.close) dialogRef.current.close();
    onClose();
  };
  const confirm = () => {
    setSubmitting(true);
    setError("");
    void bookEvent(event.id, tickets)
      .then(() => {
        toast.success("Tickets booked successfully");
        onBooked();
        onClose();
      })
      .catch((err: unknown) => {
        const serverMessage = (
          err as { response?: { data?: { error?: { message?: string } } } }
        )?.response?.data?.error?.message;
        setError(serverMessage || getErrorMessage(err));
      })
      .finally(() => setSubmitting(false));
  };
  return (
    <dialog
      ref={dialogRef}
      className="booking-dialog"
      aria-labelledby="booking-title"
      aria-modal="true"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) close();
      }}
    >
      <div className="dialog-header">
        <div>
          <span className="eyebrow">MAKE IT A NIGHT</span>
          <h2 id="booking-title">Book your tickets</h2>
        </div>
        <button
          className="icon-button"
          aria-label="Close booking dialog"
          onClick={close}
        >
          <X />
        </button>
      </div>
      <p className="booking-event-name">{event.name}</p>
      <p className="booking-event-detail">
        {event.venue} · {formatCurrency(event.price)} per ticket
      </p>
      <div className="quantity-row">
        <span>Tickets</span>
        <div className="quantity-picker">
          <button
            type="button"
            aria-label="Remove one ticket"
            disabled={tickets <= 1}
            onClick={() => setTickets(Math.max(1, tickets - 1))}
          >
            <Minus size={16} />
          </button>
          <input
            aria-label="Ticket quantity"
            type="number"
            min={1}
            max={event.seatsAvailable}
            value={tickets}
            onChange={(e) =>
              setTickets(
                Math.max(
                  1,
                  Math.min(event.seatsAvailable, Number(e.target.value) || 1),
                ),
              )
            }
          />
          <button
            type="button"
            aria-label="Add one ticket"
            disabled={tickets >= event.seatsAvailable}
            onClick={() =>
              setTickets(Math.min(event.seatsAvailable, tickets + 1))
            }
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      <div className="booking-total">
        <span>Total</span>
        <strong>{formatCurrency(event.price * tickets)}</strong>
      </div>
      {error && (
        <p role="alert" className="form-alert">
          {error}
        </p>
      )}
      <button
        className="primary-button"
        disabled={submitting || event.seatsAvailable < 1}
        onClick={confirm}
      >
        {submitting ? "Booking…" : "Confirm booking"}
        <span>→</span>
      </button>
    </dialog>
  );
}
