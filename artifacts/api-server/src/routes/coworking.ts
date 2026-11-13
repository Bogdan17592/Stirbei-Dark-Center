import { and, gt, lt, sql } from "drizzle-orm";
import { Router, type IRouter } from "express";
import type { ApiError as ApiErrorPayload, CoworkingCapacityConflict as CapacityConflictPayload } from "@workspace/api-zod";
import {
  CreateCoworkingReservationBody,
  CreateCoworkingReservationResponse,
  GetCoworkingAvailabilityQueryParams,
  GetCoworkingAvailabilityResponse,
} from "@workspace/api-zod";
import { db, coworkingReservationsTable } from "@workspace/db";

const router: IRouter = Router();
const CAPACITY = 30;
const MINIMUM_DURATION_MS = 60 * 60 * 1000;
const LOCAL_DATETIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

type TimeRange = { startAt: Date; endAt: Date };
type TimeRangeResult = TimeRange | { error: string };

function apiError(error: string): ApiErrorPayload {
  return { error };
}

async function resolveLocalTimeRange(startLocal: string, endLocal: string): Promise<TimeRangeResult> {
  if (!LOCAL_DATETIME_PATTERN.test(startLocal) || !LOCAL_DATETIME_PATTERN.test(endLocal)) {
    return { error: "Choose a valid start and end time." };
  }

  try {
    const result = await db.execute(sql`
      SELECT
        (${startLocal}::timestamp without time zone AT TIME ZONE 'Europe/Bucharest') AS "startAt",
        (${endLocal}::timestamp without time zone AT TIME ZONE 'Europe/Bucharest') AS "endAt",
        to_char(
          (${startLocal}::timestamp without time zone AT TIME ZONE 'Europe/Bucharest') AT TIME ZONE 'Europe/Bucharest',
          'YYYY-MM-DD"T"HH24:MI'
        ) AS "startRoundTrip",
        to_char(
          (${endLocal}::timestamp without time zone AT TIME ZONE 'Europe/Bucharest') AT TIME ZONE 'Europe/Bucharest',
          'YYYY-MM-DD"T"HH24:MI'
        ) AS "endRoundTrip"
    `);
    const row = result.rows[0] as {
      startAt: Date | string;
      endAt: Date | string;
      startRoundTrip: string;
      endRoundTrip: string;
    } | undefined;

    if (!row || row.startRoundTrip !== startLocal || row.endRoundTrip !== endLocal) {
      return { error: "That local time does not exist. Choose another time." };
    }

    const startAt = row.startAt instanceof Date ? row.startAt : new Date(row.startAt);
    const endAt = row.endAt instanceof Date ? row.endAt : new Date(row.endAt);
    if (!Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime())) {
      return { error: "Choose a valid start and end time." };
    }
    if (startAt.getTime() <= Date.now()) {
      return { error: "Choose a future start time." };
    }
    if (endAt.getTime() <= startAt.getTime()) {
      return { error: "The end time must be after the start time." };
    }
    if (endAt.getTime() - startAt.getTime() < MINIMUM_DURATION_MS) {
      return { error: "Reservations must be at least one hour." };
    }

    return { startAt, endAt };
  } catch {
    return { error: "Choose a valid date and time." };
  }
}

router.get("/coworking/availability", async (req, res): Promise<void> => {
  const parsed = GetCoworkingAvailabilityQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json(apiError("Check the selected time and number of people."));
    return;
  }

  const range = await resolveLocalTimeRange(parsed.data.startLocal, parsed.data.endLocal);
  if ("error" in range) {
    res.status(400).json(apiError(range.error));
    return;
  }

  const [row] = await db
    .select({ bookedPlaces: sql<number>`COALESCE(SUM(${coworkingReservationsTable.people}), 0)::integer` })
    .from(coworkingReservationsTable)
    .where(and(
      lt(coworkingReservationsTable.startAt, range.endAt),
      gt(coworkingReservationsTable.endAt, range.startAt),
    ));
  const remainingPlaces = Math.max(0, CAPACITY - Number(row?.bookedPlaces ?? 0));

  res.setHeader("Cache-Control", "no-store");
  res.json(GetCoworkingAvailabilityResponse.parse({
    available: remainingPlaces >= parsed.data.people,
    remainingPlaces,
    requestedPeople: parsed.data.people,
  }));
});

router.post("/coworking/reservations", async (req, res): Promise<void> => {
  const parsed = CreateCoworkingReservationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(apiError("Check your contact details and reservation."));
    return;
  }

  const normalized = CreateCoworkingReservationBody.safeParse({
    ...parsed.data,
    name: parsed.data.name.trim(),
    email: parsed.data.email.trim().toLowerCase(),
  });
  if (!normalized.success) {
    res.status(400).json(apiError("Enter a valid name and email address."));
    return;
  }

  const range = await resolveLocalTimeRange(normalized.data.startLocal, normalized.data.endLocal);
  if ("error" in range) {
    res.status(400).json(apiError(range.error));
    return;
  }

  try {
    const result = await db.transaction(async (tx) => {
      // One co-working capacity pool: serialize confirmations so concurrent requests cannot overbook it.
      await tx.execute(sql`SELECT pg_advisory_xact_lock(741982301)`);
      const [row] = await tx
        .select({ bookedPlaces: sql<number>`COALESCE(SUM(${coworkingReservationsTable.people}), 0)::integer` })
        .from(coworkingReservationsTable)
        .where(and(
          lt(coworkingReservationsTable.startAt, range.endAt),
          gt(coworkingReservationsTable.endAt, range.startAt),
        ));
      const remainingPlaces = Math.max(0, CAPACITY - Number(row?.bookedPlaces ?? 0));

      if (remainingPlaces < normalized.data.people) {
        return { kind: "conflict" as const, remainingPlaces };
      }

      const [reservation] = await tx
        .insert(coworkingReservationsTable)
        .values({
          name: normalized.data.name,
          email: normalized.data.email,
          startAt: range.startAt,
          endAt: range.endAt,
          people: normalized.data.people,
        })
        .returning();

      return { kind: "confirmed" as const, reservation };
    });

    if (result.kind === "conflict") {
      const conflict: CapacityConflictPayload = {
        error: "There are not enough places for that time. Choose another interval or fewer people.",
        remainingPlaces: result.remainingPlaces,
      };
      res.status(409).json(conflict);
      return;
    }

    res.status(201).json(CreateCoworkingReservationResponse.parse({
      id: result.reservation.id,
      name: result.reservation.name,
      startAt: result.reservation.startAt,
      endAt: result.reservation.endAt,
      people: result.reservation.people,
      createdAt: result.reservation.createdAt,
    }));
  } catch (error) {
    req.log.error({ err: error }, "Could not confirm co-working reservation");
    res.status(500).json(apiError("The reservation could not be confirmed. Please try again."));
  }
});

export default router;
