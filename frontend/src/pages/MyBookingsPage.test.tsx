import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { MyBookingsPage } from "./MyBookingsPage";
import type { Booking } from "../types/api";
const { mockList, mockCancel } = vi.hoisted(() => ({
  mockList: vi.fn(),
  mockCancel: vi.fn(),
}));
vi.mock("../api/bookings", () => ({
  listMyBookings: (...args: unknown[]) => mockList(...args),
  cancelBooking: (...args: unknown[]) => mockCancel(...args),
  bookEvent: vi.fn(),
}));
const booking: Booking = {
  id: "b1",
  eventId: "e1",
  tickets: 2,
  totalPrice: 1700,
  status: "CONFIRMED",
  bookedAt: "2030-01-01T00:00:00Z",
  canCancel: true,
  event: {
    name: "Garden Sounds",
    venue: "River Hall",
    dateTime: "2035-06-18T18:00:00.000Z",
    code: "EV-1",
    category: "CONCERT",
  },
};
function renderPage() {
  localStorage.setItem("ticket_token", "valid");
  localStorage.setItem(
    "ticket_user",
    JSON.stringify({
      id: "u1",
      name: "Taylor",
      email: "t@example.com",
      role: "USER",
    }),
  );
  return render(
    <MemoryRouter>
      <AuthProvider>
        <MyBookingsPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}
describe("MyBookingsPage", () => {
  beforeEach(() => {
    mockList.mockReset();
    mockCancel.mockReset();
  });
  it("shows status and only offers cancellation for cancellable bookings", async () => {
    mockList.mockResolvedValue([
      booking,
      { ...booking, id: "b2", status: "CANCELLED", canCancel: false },
    ]);
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "Garden Sounds" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Cancel booking" }),
    ).toHaveLength(1);
    fireEvent.click(screen.getByRole("tab", { name: /cancelled/i }));
    expect(
      screen.getByText("Cancelled", { selector: ".status-badge" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancel booking" }),
    ).not.toBeInTheDocument();
  });
  it("requires confirmation and updates booking status after cancellation", async () => {
    mockList.mockResolvedValue([booking]);
    mockCancel.mockResolvedValue({
      id: "b1",
      status: "CANCELLED",
      cancelledAt: "2030-03-01T00:00:00Z",
    });
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", { name: "Cancel booking" }),
    );
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent(/cannot be undone/i);
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Cancel booking" }),
    );
    await waitFor(() => expect(mockCancel).toHaveBeenCalledWith("b1"));
    expect(
      await screen.findByText("Cancelled", { selector: ".status-badge" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancel booking" }),
    ).not.toBeInTheDocument();
  });
});
