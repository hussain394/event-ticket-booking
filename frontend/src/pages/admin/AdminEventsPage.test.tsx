import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../context/AuthContext";
import { Navbar } from "../../components/Navbar";
import { AdminEventsPage } from "./AdminEventsPage";
import { EventFormPage } from "./EventFormPage";
import { AdminRoute } from "../../components/RouteGuards";
import type { Event } from "../../types/api";

const { mockList, mockDelete, mockAdd, mockCreate, mockUpdate } = vi.hoisted(
  () => ({
    mockList: vi.fn(),
    mockDelete: vi.fn(),
    mockAdd: vi.fn(),
    mockCreate: vi.fn(),
    mockUpdate: vi.fn(),
  }),
);
vi.mock("../../api/events", () => ({
  listAdminEvents: (...args: unknown[]) => mockList(...args),
  deleteEvent: (...args: unknown[]) => mockDelete(...args),
  addSeats: (...args: unknown[]) => mockAdd(...args),
  createEvent: (...args: unknown[]) => mockCreate(...args),
  updateEvent: (...args: unknown[]) => mockUpdate(...args),
}));
const sample: Event = {
  id: "evt-1",
  code: "EVT-1",
  name: "Night Market Live",
  venue: "Old Town",
  category: "CONCERT",
  dateTime: "2035-09-01T18:00:00Z",
  price: 450,
  seatsAvailable: 100,
};
function identity(role: "USER" | "ADMIN" = "ADMIN") {
  localStorage.setItem("ticket_token", "valid");
  localStorage.setItem(
    "ticket_user",
    JSON.stringify({ id: "u1", name: "Taylor", email: "t@example.com", role }),
  );
}
function renderAdminPage() {
  identity();
  return render(
    <MemoryRouter>
      <AuthProvider>
        <AdminEventsPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}
function renderEventForm() {
  identity();
  return render(
    <MemoryRouter initialEntries={["/admin/events/new"]}>
      <AuthProvider>
        <Routes>
          <Route path="/admin/events/new" element={<EventFormPage />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}
describe("admin event management", () => {
  beforeEach(() => {
    mockList.mockReset();
    mockDelete.mockReset();
    mockAdd.mockReset();
    mockCreate.mockReset();
    mockUpdate.mockReset();
  });
  it("shows the admin navigation item only for admins", () => {
    identity("USER");
    const view = render(
      <MemoryRouter>
        <AuthProvider>
          <Navbar />
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(
      screen.queryByRole("link", { name: "Admin" }),
    ).not.toBeInTheDocument();
    view.unmount();
    identity("ADMIN");
    render(
      <MemoryRouter>
        <AuthProvider>
          <Navbar />
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "Admin" })).toBeInTheDocument();
  });
  it("requires valid event fields before creating", async () => {
    renderEventForm();
    fireEvent.click(screen.getByRole("button", { name: /Create event/ }));
    expect(
      await screen.findByText("Event code is required"),
    ).toBeInTheDocument();
    expect(screen.getByText("Event name is required")).toBeInTheDocument();
    expect(mockCreate).not.toHaveBeenCalled();
  });
  it("shows a duplicate event code error beside the code field", async () => {
    mockCreate.mockRejectedValue({
      isAxiosError: true,
      response: {
        data: {
          error: {
            code: "EVENT_CODE_EXISTS",
            message: "An event with this code already exists.",
          },
        },
      },
    });
    renderEventForm();
    fireEvent.change(screen.getByLabelText("Event code"), {
      target: { value: "EVT-DUP" },
    });
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "Fresh Event" },
    });
    fireEvent.change(screen.getByLabelText("Venue"), {
      target: { value: "Main Hall" },
    });
    fireEvent.change(screen.getByLabelText("Date and time"), {
      target: { value: "2035-01-01T20:00" },
    });
    fireEvent.change(screen.getByLabelText("Ticket price (₹)"), {
      target: { value: "250" },
    });
    fireEvent.change(screen.getByLabelText("Seats available"), {
      target: { value: "50" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Create event/ }));
    expect(
      await screen.findByText("An event with this code already exists."),
    ).toBeInTheDocument();
    expect(mockCreate).toHaveBeenCalled();
  });
  it("confirms deletion and warns that associated bookings are removed", async () => {
    mockList.mockResolvedValue([sample]);
    mockDelete.mockResolvedValue(undefined);
    renderAdminPage();
    fireEvent.click(
      await screen.findByRole("button", { name: "Delete Night Market Live" }),
    );
    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      /bookings will be permanently removed/i,
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete event" }));
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith("evt-1"));
    expect(await screen.findByText("No events yet")).toBeInTheDocument();
  });
  it("adds seats and updates the displayed inventory", async () => {
    mockList.mockResolvedValue([sample]);
    mockAdd.mockResolvedValue({ ...sample, seatsAvailable: 125 });
    renderAdminPage();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Add seats to Night Market Live",
      }),
    );
    const dialog = screen.getByRole("dialog", { name: "Add seats" });
    fireEvent.change(
      within(dialog).getByRole("spinbutton", { name: "Number of seats" }),
      { target: { value: "25" } },
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "Add seats" }));
    await waitFor(() => expect(mockAdd).toHaveBeenCalledWith("evt-1", 25));
    expect(await screen.findByText("125")).toBeInTheDocument();
  });
  it("redirects non-admins away from the admin route", () => {
    identity("USER");
    render(
      <MemoryRouter initialEntries={["/admin/events"]}>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<h1>Events page</h1>} />
            <Route element={<AdminRoute />}>
              <Route path="/admin/events" element={<h1>Admin events</h1>} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: "Events page" }),
    ).toBeInTheDocument();
  });
  it("uses the event form for editing existing events", async () => {
    mockUpdate.mockResolvedValue(sample);
    identity();
    render(
      <MemoryRouter
        initialEntries={[
          { pathname: "/admin/events/evt-1/edit", state: { event: sample } },
        ]}
      >
        <AuthProvider>
          <Routes>
            <Route path="/admin/events/:id/edit" element={<EventFormPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(
      await screen.findByDisplayValue("Night Market Live"),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "Night Market After Dark" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save changes/ }));
    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith(
        "evt-1",
        expect.objectContaining({ name: "Night Market After Dark" }),
      ),
    );
  });
});
