import { describe, expect, it } from "vitest";
import { canBook, hasStarted, isSoldOut } from "./eventStatus";
const event = {
  id: "e1",
  code: "EV-1",
  name: "Show",
  venue: "Hall",
  category: "CONCERT" as const,
  dateTime: "2030-01-01T00:00:00Z",
  price: 10,
  seatsAvailable: 2,
};
describe("event status", () => {
  it("identifies sold out and started events", () => {
    expect(isSoldOut({ seatsAvailable: 0 })).toBe(true);
    expect(hasStarted({ dateTime: "2020-01-01" }, new Date("2021-01-01"))).toBe(
      true,
    );
  });
  it("allows booking only before start while seats remain", () => {
    expect(canBook(event, new Date("2029-01-01"))).toBe(true);
    expect(canBook({ ...event, seatsAvailable: 0 })).toBe(false);
  });
});
