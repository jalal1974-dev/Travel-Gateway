import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, pricingSettingsTable } from "@workspace/db";
import {
  GetPricingSettingsParams,
  GetPricingSettingsResponse,
  UpsertPricingSettingsParams,
  UpsertPricingSettingsBody,
  UpsertPricingSettingsResponse,
  ListPricingSettingsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function parseSettings(s: typeof pricingSettingsTable.$inferSelect) {
  return {
    ...s,
    ticketPriceJod: Number(s.ticketPriceJod),
    transportJod: Number(s.transportJod),
    profitJod: Number(s.profitJod),
    profitPct: Number(s.profitPct),
    exchangeRateUsdToJod: Number(s.exchangeRateUsdToJod),
    exchangeRateEurToJod: Number(s.exchangeRateEurToJod),
  };
}

function toDb(data: {
  ticketPriceJod?: number;
  transportJod?: number;
  profitJod?: number;
  profitPct?: number;
  exchangeRateUsdToJod?: number;
  exchangeRateEurToJod?: number;
  defaultNights?: number;
  [key: string]: unknown;
}) {
  return {
    ...data,
    ...(data.ticketPriceJod !== undefined && { ticketPriceJod: String(data.ticketPriceJod) }),
    ...(data.transportJod !== undefined && { transportJod: String(data.transportJod) }),
    ...(data.profitJod !== undefined && { profitJod: String(data.profitJod) }),
    ...(data.profitPct !== undefined && { profitPct: String(data.profitPct) }),
    ...(data.exchangeRateUsdToJod !== undefined && { exchangeRateUsdToJod: String(data.exchangeRateUsdToJod) }),
    ...(data.exchangeRateEurToJod !== undefined && { exchangeRateEurToJod: String(data.exchangeRateEurToJod) }),
  };
}

router.get("/pricing-settings", async (_req, res): Promise<void> => {
  const settings = await db.select().from(pricingSettingsTable);
  res.json(ListPricingSettingsResponse.parse(settings.map(parseSettings)));
});

router.get("/pricing-settings/:destinationId", async (req, res): Promise<void> => {
  const params = GetPricingSettingsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [s] = await db
    .select()
    .from(pricingSettingsTable)
    .where(eq(pricingSettingsTable.destinationId, params.data.destinationId));

  if (!s) {
    res.status(404).json({ error: "Pricing settings not found" });
    return;
  }

  res.json(GetPricingSettingsResponse.parse(parseSettings(s)));
});

router.put("/pricing-settings/:destinationId", async (req, res): Promise<void> => {
  const params = UpsertPricingSettingsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpsertPricingSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const dbData = toDb(parsed.data) as Partial<typeof pricingSettingsTable.$inferInsert>;

  const [existing] = await db
    .select()
    .from(pricingSettingsTable)
    .where(eq(pricingSettingsTable.destinationId, params.data.destinationId));

  let s: typeof pricingSettingsTable.$inferSelect;

  if (existing) {
    const [updated] = await db
      .update(pricingSettingsTable)
      .set(dbData)
      .where(eq(pricingSettingsTable.destinationId, params.data.destinationId))
      .returning();
    s = updated;
  } else {
    const insertData = {
      destinationId: params.data.destinationId,
      ...dbData,
    } as typeof pricingSettingsTable.$inferInsert;
    const [inserted] = await db.insert(pricingSettingsTable).values(insertData).returning();
    s = inserted;
  }

  res.json(UpsertPricingSettingsResponse.parse(parseSettings(s)));
});

export default router;
