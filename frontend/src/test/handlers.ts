import { http, HttpResponse } from "msw";
const base = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
export const handlers = [
  http.get(`${base}/health`, () => HttpResponse.json({ status: "ok" })),
  http.post(`${base}/auth/login`, () =>
    HttpResponse.json({
      user: {
        id: "u1",
        name: "Demo User",
        email: "user@tickets.dev",
        role: "USER",
      },
      token: "test-token",
    }),
  ),
  http.post(`${base}/auth/register`, () =>
    HttpResponse.json(
      {
        user: {
          id: "u2",
          name: "New User",
          email: "new@example.com",
          role: "USER",
        },
        token: "new-token",
      },
      { status: 201 },
    ),
  ),
  http.get(`${base}/events`, () => HttpResponse.json([])),
  http.get(`${base}/events/admin`, () => HttpResponse.json([])),
  http.get(`${base}/events/search`, () => HttpResponse.json([])),
  http.get(`${base}/bookings/me`, () => HttpResponse.json([])),
  http.post(`${base}/events/:id/book`, () =>
    HttpResponse.json({ id: "b1" }, { status: 201 }),
  ),
  http.post(`${base}/bookings/:id/cancel`, () =>
    HttpResponse.json({ id: "b1", status: "CANCELLED" }),
  ),
  http.post(`${base}/events`, () => HttpResponse.json({}, { status: 201 })),
  http.put(`${base}/events/:id`, () => HttpResponse.json({})),
  http.delete(
    `${base}/events/:id`,
    () => new HttpResponse(null, { status: 204 }),
  ),
  http.post(`${base}/events/:id/add-seats`, () => HttpResponse.json({})),
];
