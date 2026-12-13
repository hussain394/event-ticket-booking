import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { EventsPage } from "./EventsPage";
import type { Event } from "../types/api";

const { mockList, mockSearch } = vi.hoisted(() => ({
  mockList: vi.fn(),
  mockSearch: vi.fn(),
}));
vi.mock("../api/events", () => ({
  listEvents: (...args: unknown[]) => mockList(...args),
  searchEvents: (...args: unknown[]) => mockSearch(...args),
}));
vi.mock("../api/bookings", () => ({ bookEvent: vi.fn() }));
const fixture = (overrides: Partial<Event> = {}): Event => ({
  id: "event-1",
  code: "EVT-1",
  name: "Garden Sounds",
  venue: "River Hall",
  category: "CONCERT",
  dateTime: "2035-06-18T18:00:00.000Z",
  price: 850,
  seatsAvailable: 22,
  ...overrides,
});
function LocationProbe() {
  const location = useLocation();
  return <output data-testid="route-query">{location.search}</output>;
}
function renderPage(initial = "/events") {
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
    <MemoryRouter initialEntries={[initial]}>
      <AuthProvider>
        <EventsPage />
        <LocationProbe />
      </AuthProvider>
    </MemoryRouter>,
  );
}
describe("Events dashboard and cards", () => {
  beforeEach(() => {
    mockList.mockReset();
    mockSearch.mockReset();
  });
  afterEach(() => vi.useRealTimers());
  it("renders upcoming events returned by the API", async () => {
    mockList.mockResolvedValue([fixture()]);
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "Garden Sounds" }),
    ).toBeInTheDocument();
    expect(screen.getByText("River Hall")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Book tickets: Garden Sounds" }),
    ).toBeEnabled();
  });
  it("disables booking for sold-out and started events with an explanation", async () => {
    mockList.mockResolvedValue([
      fixture({ id: "sold", name: "Sold Out", seatsAvailable: 0 }),
      fixture({
        id: "past",
        name: "Already Started",
        dateTime: "2020-01-01T00:00:00Z",
      }),
    ]);
    renderPage();
    const sold = await screen.findByRole("button", {
      name: "Sold out: Sold Out",
    });
    expect(sold).toBeDisabled();
    expect(sold).toHaveAttribute("title", "Sold out");
    expect(
      screen.getByRole("button", {
        name: "Event has started: Already Started",
      }),
    ).toBeDisabled();
  });
  it("shows an empty state when there are no events", async () => {
    mockList.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText("No events found")).toBeInTheDocument();
    expect(screen.getByText(/clear the filters/i)).toBeInTheDocument();
  });
  it("debounces name search and synchronizes the filter in the URL", async () => {
    vi.useFakeTimers();
    mockList.mockResolvedValue([]);
    mockSearch.mockResolvedValue([fixture()]);
    renderPage();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "Garden" },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
      await Promise.resolve();
    });
    expect(mockSearch).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Garden" }),
    );
    expect(screen.getByTestId("route-query").textContent).toContain(
      "name=Garden",
    );
  });
  it("applies category filters and clears them back to the full list", async () => {
    mockList.mockResolvedValue([]);
    mockSearch.mockResolvedValue([]);
    renderPage();
    fireEvent.change(screen.getByLabelText("Category"), {
      target: { value: "SPORTS" },
    });
    await waitFor(() =>
      expect(mockSearch).toHaveBeenCalledWith(
        expect.objectContaining({ category: "SPORTS" }),
      ),
    );
    expect(screen.getByTestId("route-query").textContent).toContain(
      "category=SPORTS",
    );
    fireEvent.click(screen.getAllByRole("button", { name: /Clear filters/i })[0]);
    await waitFor(() => expect(mockList).toHaveBeenCalled());
    expect(screen.getByTestId("route-query")).toBeEmptyDOMElement();
  });
  it("shows a client validation message for conflicting price bounds", () => {
    mockList.mockResolvedValue([]);
    renderPage("/events?minPrice=100&maxPrice=20");
    expect(screen.getByRole("alert")).toHaveTextContent(
      /minimum price must be less than or equal/i,
    );
  });
});
