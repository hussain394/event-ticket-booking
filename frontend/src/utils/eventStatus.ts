import type { Event } from "../types/api";
export const isSoldOut = (event: Pick<Event, "seatsAvailable">) =>
  event.seatsAvailable <= 0;
export const hasStarted = (event: Pick<Event, "dateTime">, now = new Date()) =>
  new Date(event.dateTime) <= now;
export const canBook = (event: Event, now = new Date()) =>
  !isSoldOut(event) && !hasStarted(event, now);
