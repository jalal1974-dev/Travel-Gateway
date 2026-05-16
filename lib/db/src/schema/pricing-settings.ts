import { pgTable, serial, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { destinationsTable } from "./destinations";

export const pricingSettingsTable = pgTable("pricing_settings", {
  id: serial("id").primaryKey(),
  destinationId: integer("destination_id").notNull().unique().references(() => destinationsTable.id, { onDelete: "cascade" }),
  defaultNights: integer("default_nights").notNull().default(7),
  ticketPriceJod: numeric("ticket_price_jod", { precision: 10, scale: 3 }).notNull().default("0"),
  transportJod: numeric("transport_jod", { precision: 10, scale: 3 }).notNull().default("0"),
  profitJod: numeric("profit_jod", { precision: 10, scale: 3 }).notNull().default("0"),
  profitPct: numeric("profit_pct", { precision: 5, scale: 2 }).notNull().default("0"),
  exchangeRateUsdToJod: numeric("exchange_rate_usd_to_jod", { precision: 8, scale: 4 }).notNull().default("0.709"),
  exchangeRateEurToJod: numeric("exchange_rate_eur_to_jod", { precision: 8, scale: 4 }).notNull().default("0.780"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPricingSettingsSchema = createInsertSchema(pricingSettingsTable).omit({ id: true, updatedAt: true });
export type InsertPricingSettings = z.infer<typeof insertPricingSettingsSchema>;
export type PricingSettings = typeof pricingSettingsTable.$inferSelect;
