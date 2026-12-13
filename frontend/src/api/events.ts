import { api } from "./client";
import type { Event } from "../types/api";
export const listEvents = () => api.get<Event[]>("/events").then((r) => r.data);
export const listAdminEvents = () =>
  api.get<Event[]>("/events/admin").then((r) => r.data);
export const searchEvents = (filters: Record<string, string | number>) =>
  api.get<Event[]>("/events/search", { params: filters }).then((r) => r.data);
export const createEvent = (input: Omit<Event, "id">) =>
  api.post<Event>("/events", input).then((r) => r.data);
export const updateEvent = (id: string, input: Partial<Omit<Event, "id">>) =>
  api.put<Event>(`/events/${id}`, input).then((r) => r.data);
export const deleteEvent = (id: string) => api.delete(`/events/${id}`);
export const addSeats = (id: string, seats: number) =>
  api.post<Event>(`/events/${id}/add-seats`, { seats }).then((r) => r.data);
