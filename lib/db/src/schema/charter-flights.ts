import { pgTable, text, serial, boolean, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { destinationsTable } from "./destinations";

export const charterFlightsTable = pgTable("charter_flights", {
  id: serial("id").primaryKey(),
  destinationId: integer("destination_id").notNull().references(() => destinationsTable.id, { onDelete: "cascade" }),
  airline: text("airline").notNull(),
  departure: text("departure").notNull(),
  arrival: text("arrival").notNull(),
  departureTime: text("departure_time").notNull(),
  returnTime: text("return_time").notNull(),
  durationNights: integer("duration_nights").notNull(),
  roundTripPriceJod: numeric("round_trip_price_jod", { precision: 10, scale: 3 }).notNull(),
  oneWayPriceJod: numeric("one_way_price_jod", { precision: 10, scale: 3 }),
  baggageKg: integer("baggage_kg"),
  periodLabel: text("period_label"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertCharterFlightSchema = createInsertSchema(charterFlightsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCharterFlight = z.infer<typeof insertCharterFlightSchema>;
export type CharterFlight = typeof charterFlightsTable.$inferSelect;
