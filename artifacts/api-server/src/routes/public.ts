import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, destinationsTable, hotelsTable, pricingSettingsTable, charterFlightsTable } from "@workspace/db";
import {
  GetPublicPackagesQueryParams,
  GetPublicPackagesResponse,
  GetPublicHotelsTransportQueryParams,
  GetPublicHotelsTransportResponse,
  GetPublicCharterFlightsResponse,
  GetPublicDestinationsSummaryResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/public/destinations-summary", async (_req, res): Promise<void> => {
  const destinations = await db
    .select()
    .from(destinationsTable)
    .where(eq(destinationsTable.isActive, true))
    .orderBy(destinationsTable.sortOrder, destinationsTable.name);

  const results = await Promise.all(
    destinations.map(async (dest) => {
      const hotels = await db
        .select()
        .from(hotelsTable)
        .where(and(eq(hotelsTable.destinationId, dest.id), eq(hotelsTable.isActive, true)));

      const [settings] = await db
        .select()
        .from(pricingSettingsTable)
        .where(eq(pricingSettingsTable.destinationId, dest.id));

      const charters = await db
        .select()
        .from(charterFlightsTable)
        .where(and(eq(charterFlightsTable.destinationId, dest.id), eq(charterFlightsTable.isActive, true)));

      let startingPackagePriceJod: number | null = null;

      if (settings && hotels.length > 0) {
        const nights = settings.defaultNights;
        const rate = dest.flag === "🇹🇷" || ["istanbul", "trabzon", "antalya"].includes(dest.slug)
          ? Number(settings.exchangeRateUsdToJod)
          : Number(settings.exchangeRateUsdToJod);

        const minPrice = hotels.reduce((min, h) => {
          const currency = h.currency;
          const exRate = currency === "EUR"
            ? Number(settings.exchangeRateEurToJod)
            : Number(settings.exchangeRateUsdToJod);
          const hotelCost = Number(h.dblPricePerNight) * nights * exRate;
          const total = hotelCost
            + Number(settings.ticketPriceJod)
            + Number(settings.transportJod)
            + Number(settings.profitJod);
          const withPct = total * (1 + Number(settings.profitPct) / 100);
          return withPct < min ? withPct : min;
        }, Infinity);

        startingPackagePriceJod = minPrice === Infinity ? null : Math.round(minPrice * 1000) / 1000;
      }

      return {
        id: dest.id,
        name: dest.name,
        nameAr: dest.nameAr,
        slug: dest.slug,
        flag: dest.flag,
        country: dest.country,
        hotelCount: hotels.length,
        startingPackagePriceJod,
        hasCharter: charters.length > 0,
      };
    }),
  );

  res.json(GetPublicDestinationsSummaryResponse.parse(results));
});

router.get("/public/packages", async (req, res): Promise<void> => {
  const query = GetPublicPackagesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let destQ = db
    .select()
    .from(destinationsTable)
    .where(eq(destinationsTable.isActive, true))
    .$dynamic();

  if (query.data.destinationId != null) {
    destQ = destQ.where(eq(destinationsTable.id, query.data.destinationId));
  }

  const destinations = await destQ.orderBy(destinationsTable.sortOrder);

  const packages: unknown[] = [];

  for (const dest of destinations) {
    const [settings] = await db
      .select()
      .from(pricingSettingsTable)
      .where(eq(pricingSettingsTable.destinationId, dest.id));

    if (!settings) continue;

    const nights = query.data.nights ?? settings.defaultNights;

    const hotels = await db
      .select()
      .from(hotelsTable)
      .where(
        and(
          eq(hotelsTable.destinationId, dest.id),
          eq(hotelsTable.isActive, true),
        ),
      )
      .orderBy(hotelsTable.stars, hotelsTable.name);

    for (const hotel of hotels) {
      const exRate =
        hotel.currency === "EUR"
          ? Number(settings.exchangeRateEurToJod)
          : Number(settings.exchangeRateUsdToJod);

      const roomTypes = [
        { key: "SGL", price: Number(hotel.sglPricePerNight) },
        { key: "DBL", price: Number(hotel.dblPricePerNight) },
        { key: "TPL", price: Number(hotel.tplPricePerNight) },
      ] as const;

      for (const { key, price } of roomTypes) {
        const hotelCostJod = price * nights * exRate;
        const ticketJod = Number(settings.ticketPriceJod);
        const transportJod = Number(settings.transportJod);
        const profitJod = Number(settings.profitJod);
        const total = (hotelCostJod + ticketJod + transportJod + profitJod) * (1 + Number(settings.profitPct) / 100);

        packages.push({
          hotelId: hotel.id,
          hotelName: hotel.name,
          destinationId: dest.id,
          destinationName: dest.name,
          destinationFlag: dest.flag,
          stars: hotel.stars,
          mealBasis: hotel.mealBasis,
          area: hotel.area,
          nights,
          roomType: key,
          priceJod: Math.round(total * 1000) / 1000,
          ticketJod: Math.round(ticketJod * 1000) / 1000,
          transportJod: Math.round(transportJod * 1000) / 1000,
          profitJod: Math.round(profitJod * 1000) / 1000,
          hotelCostJod: Math.round(hotelCostJod * 1000) / 1000,
        });
      }
    }
  }

  res.json(GetPublicPackagesResponse.parse(packages));
});

router.get("/public/hotels-transport", async (req, res): Promise<void> => {
  const query = GetPublicHotelsTransportQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let destQ = db
    .select()
    .from(destinationsTable)
    .where(eq(destinationsTable.isActive, true))
    .$dynamic();

  if (query.data.destinationId != null) {
    destQ = destQ.where(eq(destinationsTable.id, query.data.destinationId));
  }

  const destinations = await destQ.orderBy(destinationsTable.sortOrder);
  const results: unknown[] = [];

  for (const dest of destinations) {
    const [settings] = await db
      .select()
      .from(pricingSettingsTable)
      .where(eq(pricingSettingsTable.destinationId, dest.id));

    if (!settings) continue;

    const nights = query.data.nights ?? settings.defaultNights;

    const hotels = await db
      .select()
      .from(hotelsTable)
      .where(
        and(
          eq(hotelsTable.destinationId, dest.id),
          eq(hotelsTable.isActive, true),
        ),
      )
      .orderBy(hotelsTable.stars, hotelsTable.name);

    for (const hotel of hotels) {
      const exRate =
        hotel.currency === "EUR"
          ? Number(settings.exchangeRateEurToJod)
          : Number(settings.exchangeRateUsdToJod);

      const roomTypes = [
        { key: "SGL", price: Number(hotel.sglPricePerNight) },
        { key: "DBL", price: Number(hotel.dblPricePerNight) },
        { key: "TPL", price: Number(hotel.tplPricePerNight) },
      ] as const;

      for (const { key, price } of roomTypes) {
        const hotelCostJod = price * nights * exRate;
        const transportJod = Number(settings.transportJod);
        const total = (hotelCostJod + transportJod) * (1 + Number(settings.profitPct) / 100);

        results.push({
          hotelId: hotel.id,
          hotelName: hotel.name,
          destinationId: dest.id,
          destinationName: dest.name,
          destinationFlag: dest.flag,
          stars: hotel.stars,
          mealBasis: hotel.mealBasis,
          area: hotel.area,
          nights,
          roomType: key,
          priceJod: Math.round(total * 1000) / 1000,
          transportJod: Math.round(transportJod * 1000) / 1000,
          hotelCostJod: Math.round(hotelCostJod * 1000) / 1000,
        });
      }
    }
  }

  res.json(GetPublicHotelsTransportResponse.parse(results));
});

router.get("/public/charter-flights", async (_req, res): Promise<void> => {
  const flights = await db
    .select({
      flight: charterFlightsTable,
      dest: destinationsTable,
    })
    .from(charterFlightsTable)
    .innerJoin(
      destinationsTable,
      eq(charterFlightsTable.destinationId, destinationsTable.id),
    )
    .where(eq(charterFlightsTable.isActive, true))
    .orderBy(destinationsTable.sortOrder, charterFlightsTable.departureTime);

  const results = flights.map(({ flight, dest }) => ({
    id: flight.id,
    destinationId: dest.id,
    destinationName: dest.name,
    destinationFlag: dest.flag,
    airline: flight.airline,
    departure: flight.departure,
    arrival: flight.arrival,
    departureTime: flight.departureTime,
    returnTime: flight.returnTime,
    durationNights: flight.durationNights,
    roundTripPriceJod: Number(flight.roundTripPriceJod),
    oneWayPriceJod:
      flight.oneWayPriceJod != null ? Number(flight.oneWayPriceJod) : null,
    baggageKg: flight.baggageKg,
    periodLabel: flight.periodLabel,
  }));

  res.json(GetPublicCharterFlightsResponse.parse(results));
});

export default router;
