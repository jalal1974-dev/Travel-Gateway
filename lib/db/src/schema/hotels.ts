import { pgTable, text, serial, boolean, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { destinationsTable } from "./destinations";

export const hotelsTable = pgTable("hotels", {
  id: serial("id").primaryKey(),
  destinationId: integer("destination_id").notNull().references(() => destinationsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  area: text("area"),
  stars: integer("stars").notNull().default(3),
  mealBasis: text("meal_basis").notNull(),
  currency: text("currency").notNull().default("USD"),
  sglPricePerNight: numeric("sgl_price_per_night", { precision: 10, scale: 2 }).notNull(),
  dblPricePerNight: numeric("dbl_price_per_night", { precision: 10, scale: 2 }).notNull(),
  tplPricePerNight: numeric("tpl_price_per_night", { precision: 10, scale: 2 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  periodLabel: text("period_label"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertHotelSchema = createInsertSchema(hotelsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertHotel = z.infer<typeof insertHotelSchema>;
export type Hotel = typeof hotelsTable.$inferSelect;
