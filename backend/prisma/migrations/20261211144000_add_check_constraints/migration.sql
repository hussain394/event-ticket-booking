-- DB-level guards against negative seats and non-positive ticket counts
ALTER TABLE "Event" ADD CONSTRAINT "seats_non_negative" CHECK ("seatsAvailable" >= 0);
ALTER TABLE "Booking" ADD CONSTRAINT "tickets_positive" CHECK ("tickets" >= 1);
