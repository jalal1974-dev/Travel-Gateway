import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, hotelsTable } from "@workspace/db";
import {
  CreateHotelBody,
  GetHotelParams,
  GetHotelResponse,
  UpdateHotelParams,
  UpdateHotelBody,
  UpdateHotelResponse,
  DeleteHotelParams,
  ListHotelsQueryParams,
  ListHotelsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function toDb(data: {
  sglPricePerNight?: number;
  dblPricePerNight?: number;
  tplPricePerNight?: number;
  [key: string]: unknown;
}) {
  return {
    ...data,
    ...(data.sglPricePerNight !== undefined && { sglPricePerNight: String(data.sglPricePerNight) }),
    ...(data.dblPricePerNight !== undefined && { dblPricePerNight: String(data.dblPricePerNight) }),
    ...(data.tplPricePerNight !== undefined && { tplPricePerNight: String(data.tplPricePerNight) }),
  };
}

function parseHotel(h: typeof hotelsTable.$inferSelect) {
  return {
    ...h,
    sglPricePerNight: Number(h.sglPricePerNight),
    dblPricePerNight: Number(h.dblPricePerNight),
    tplPricePerNight: Number(h.tplPricePerNight),
  };
}

router.get("/hotels", async (req, res): Promise<void> => {
  const query = ListHotelsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let q = db.select().from(hotelsTable).$dynamic();

  if (query.data.destinationId != null) {
    q = q.where(eq(hotelsTable.destinationId, query.data.destinationId));
  }

  const hotels = await q.orderBy(hotelsTable.stars, hotelsTable.name);
  res.json(ListHotelsResponse.parse(hotels.map(parseHotel)));
});

router.post("/hotels", async (req, res): Promise<void> => {
  const parsed = CreateHotelBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [hotel] = await db.insert(hotelsTable).values(toDb(parsed.data) as Parameters<typeof hotelsTable.$inferInsert extends object ? never : never>[0]).returning();
  res.status(201).json(GetHotelResponse.parse(parseHotel(hotel)));
});

router.get("/hotels/:id", async (req, res): Promise<void> => {
  const params = GetHotelParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [hotel] = await db
    .select()
    .from(hotelsTable)
    .where(eq(hotelsTable.id, params.data.id));

  if (!hotel) {
    res.status(404).json({ error: "Hotel not found" });
    return;
  }

  res.json(GetHotelResponse.parse(parseHotel(hotel)));
});

router.patch("/hotels/:id", async (req, res): Promise<void> => {
  const params = UpdateHotelParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateHotelBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [hotel] = await db
    .update(hotelsTable)
    .set(toDb(parsed.data) as Parameters<typeof hotelsTable.$inferInsert extends object ? never : never>[0])
    .where(eq(hotelsTable.id, params.data.id))
    .returning();

  if (!hotel) {
    res.status(404).json({ error: "Hotel not found" });
    return;
  }

  res.json(UpdateHotelResponse.parse(parseHotel(hotel)));
});

router.delete("/hotels/:id", async (req, res): Promise<void> => {
  const params = DeleteHotelParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [hotel] = await db
    .delete(hotelsTable)
    .where(eq(hotelsTable.id, params.data.id))
    .returning();

  if (!hotel) {
    res.status(404).json({ error: "Hotel not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
