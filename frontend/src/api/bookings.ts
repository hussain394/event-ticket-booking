import { api } from "./client";
import type { Booking } from "../types/api";
export const listMyBookings = () =>
  api.get<Booking[]>("/bookings/me").then((r) => r.data);
export const bookEvent = (eventId: string, tickets: number) =>
  api.post<Booking>(`/events/${eventId}/book`, { tickets }).then((r) => r.data);
export const cancelBooking = (bookingId: string) =>
  api.post<Booking>(`/bookings/${bookingId}/cancel`).then((r) => r.data);
