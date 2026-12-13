export type Role = "USER" | "ADMIN";
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}
export interface AuthResponse {
  user: User;
  token: string;
}
export interface Event {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: "CONCERT" | "CONFERENCE" | "SPORTS" | "THEATRE";
  dateTime: string;
  price: number;
  seatsAvailable: number;
}
export interface Booking {
  id: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: "CONFIRMED" | "CANCELLED";
  bookedAt: string;
  cancelledAt?: string;
  canCancel?: boolean;
  event?: Pick<Event, "name" | "venue" | "dateTime" | "code" | "category">;
}
export interface ApiError {
  error: { code: string; message: string; details?: unknown };
}
