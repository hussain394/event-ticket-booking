import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BookingModal } from "./BookingModal";
import type { Event } from "../types/api";
import { http, HttpResponse } from "msw";
import { server } from "../test/server";
const event: Event = {
  id: "e1",
  code: "EV-1",
  name: "Night Market Live",
  venue: "Old Town",
  category: "CONCERT",
  dateTime: "2035-09-01T18:00:00Z",
  price: 500,
  seatsAvailable: 2,
};
describe("BookingModal", () => {
  it("keeps the ticket stepper within bounds and updates the total", () => {
    render(<BookingModal event={event} onClose={vi.fn()} onBooked={vi.fn()} />);
    expect(screen.getByText("₹500.00")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove one ticket" }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Add one ticket" }));
    expect(screen.getByLabelText("Ticket quantity")).toHaveValue(2);
    expect(screen.getByText("₹1,000.00")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add one ticket" }),
    ).toBeDisabled();
  });
  it("books successfully, closes and refreshes the event list", async () => {
    const onClose = vi.fn();
    const onBooked = vi.fn();
    const bookRequest = vi.fn();
    server.use(
      http.post(
        "http://localhost:4000/api/events/e1/book",
        async ({ request }) => {
          bookRequest(await request.json());
          return HttpResponse.json({ id: "b1" }, { status: 201 });
        },
      ),
    );
    render(
      <BookingModal event={event} onClose={onClose} onBooked={onBooked} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Confirm booking/ }));
    await waitFor(() =>
      expect(bookRequest).toHaveBeenCalledWith({ tickets: 1 }),
    );
    expect(onBooked).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
  it("shows a server inventory error without closing the dialog", async () => {
    server.use(
      http.post("http://localhost:4000/api/events/e1/book", () =>
        HttpResponse.json(
          {
            error: {
              code: "NOT_ENOUGH_SEATS",
              message: "Only 1 seat is available.",
            },
          },
          { status: 400 },
        ),
      ),
    );
    const onClose = vi.fn();
    render(<BookingModal event={event} onClose={onClose} onBooked={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Confirm booking/ }));
    expect(
      await screen.findByText("Only 1 seat is available."),
    ).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});
