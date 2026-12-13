import request from "supertest";
import { createApp } from "../../src/app";
import { createAdmin, createEvent, createUser, pastDate, tokenFor } from "../setup/factories";
import { disconnectDb, resetDb } from "../setup/testDb";

describe("GET /api/events/admin", () => {
  const app = createApp();
  beforeEach(resetDb);
  afterAll(disconnectDb);
  it("returns all events to admins, including past events", async () => {
    const { user: admin } = await createAdmin();
    const upcoming = await createEvent();
    const past = await createEvent({ dateTime: pastDate() });
    const res = await request(app).get("/api/events/admin").set("Authorization", `Bearer ${tokenFor(admin)}`);
    expect(res.status).toBe(200);
    expect(res.body.map((event: { id: string }) => event.id)).toEqual([past.id, upcoming.id]);
  });
  it("rejects users and unauthenticated requests", async () => {
    const { user } = await createUser();
    expect((await request(app).get("/api/events/admin")).status).toBe(401);
    expect((await request(app).get("/api/events/admin").set("Authorization", `Bearer ${tokenFor(user)}`)).status).toBe(403);
  });
});
