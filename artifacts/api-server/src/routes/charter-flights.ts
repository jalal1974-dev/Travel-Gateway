import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, charterFlightsTable } from "@workspace/db";
import {
  CreateCharterFlightBody,
  UpdateCharterFlightParams,
  UpdateCharterFlightBody,
  UpdateCharterFlightResponse,
  DeleteCharterFlightParams,
  ListCharterFlightsQueryParams,
  ListCharterFlightsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function parseFlight(f: typeof charterFlightsTable.$inferSelect) {
  return {
    ...f,
    roundTripPriceJod: Number(f.roundTripPriceJod),
    oneWayPriceJod: f.oneWayPriceJod != null ? Number(f.oneWayPriceJod) : null,
  };
}

function toDb(data: {
  roundTripPriceJod?: number;
  oneWayPriceJod?: number | null;
  [key: string]: unknown;
}) {
  return {
    ...data,
    ...(data.roundTripPriceJod !== undefined && { roundTripPriceJod: String(data.roundTripPriceJod) }),
    ...(data.oneWayPriceJod !== undefined && data.oneWayPriceJod !== null && { oneWayPriceJod: String(data.oneWayPriceJod) }),
  };
}

router.get("/charter-flights", async (req, res): Promise<void> => {
  const query = ListCharterFlightsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let q = db.select().from(charterFlightsTable).$dynamic();

  if (query.data.destinationId != null) {
    q = q.where(eq(charterFlightsTable.destinationId, query.data.destinationId));
  }

  const flights = await q.orderBy(charterFlightsTable.destinationId, charterFlightsTable.departureTime);
  res.json(ListCharterFlightsResponse.parse(flights.map(parseFlight)));
});

router.post("/charter-flights", async (req, res): Promise<void> => {
  const parsed = CreateCharterFlightBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const insertData = toDb(parsed.data) as typeof charterFlightsTable.$inferInsert;
  const [flight] = await db.insert(charterFlightsTable).values(insertData).returning();
  res.status(201).json(parseFlight(flight));
});

router.patch("/charter-flights/:id", async (req, res): Promise<void> => {
  const params = UpdateCharterFlightParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateCharterFlightBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData = toDb(parsed.data) as Partial<typeof charterFlightsTable.$inferInsert>;
  const [flight] = await db
    .update(charterFlightsTable)
    .set(updateData)
    .where(eq(charterFlightsTable.id, params.data.id))
    .returning();

  if (!flight) {
    res.status(404).json({ error: "Charter flight not found" });
    return;
  }

  res.json(UpdateCharterFlightResponse.parse(parseFlight(flight)));
});

router.delete("/charter-flights/:id", async (req, res): Promise<void> => {
  const params = DeleteCharterFlightParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [flight] = await db
    .delete(charterFlightsTable)
    .where(eq(charterFlightsTable.id, params.data.id))
    .returning();

  if (!flight) {
    res.status(404).json({ error: "Charter flight not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
