import { and, eq, gt, inArray, lt, sql } from "drizzle-orm";
import { Router, type IRouter, type Request, type Response } from "express";
import {
  CreateCoworkingAdminBlockBody,
  CreateCoworkingAdminBlockResponse,
  CreateCoworkingAdminSessionBody,
  CreateCoworkingAdminSessionResponse,
  CancelCoworkingCheckoutBody,
  CancelCoworkingCheckoutResponse,
  CreateCoworkingCheckoutBody,
  CreateCoworkingCheckoutResponse,
  GetCoworkingAdminOverviewQueryParams,
  GetCoworkingAdminOverviewResponse,
  GetCoworkingAvailabilityQueryParams,
  GetCoworkingAvailabilityResponse,
  GetCoworkingCheckoutStatusQueryParams,
  GetCoworkingCheckoutStatusResponse,
  UpdateCoworkingAdminSettingsBody,
  UpdateCoworkingAdminSettingsResponse,
  DeleteCoworkingAdminBlockParams,
  type ApiError as ApiErrorPayload,
} from "@workspace/api-zod";
import {
  coworkingBookingsTable,
  coworkingDeskBlocksTable,
  coworkingSettingsTable,
  db,
} from "@workspace/db";
import {
  clearAdminSessionCookie,
  isAdminAuthenticated,
  passwordMatches,
  setAdminSessionCookie,
} from "../lib/coworking-admin-auth";
import {
  createDailyDeskCheckout,
  createDailyDeskPrice,
  expireDailyDeskCheckout,
  retrieveCheckoutSession,
} from "../lib/coworking-stripe";

const router: IRouter = Router();
const DESK_IDS = Array.from({ length: 12 }, (_value, index) => index + 1);
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const HOLD_LENGTH_MS = 35 * 60 * 1000;

type Settings = {
  dailyRateCents: number;
  currency: string;
  stripeProductId: string | null;
  stripePriceId: string | null;
};

function apiError(error: string) {
  return { error } satisfies ApiErrorPayload;
}

function isCalendarDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function bucharestToday(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Bucharest",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

async function loadSettings(): Promise<Settings> {
  const [settings] = await db
    .select()
    .from(coworkingSettingsTable)
    .where(eq(coworkingSettingsTable.id, 1));
  return settings ?? {
    dailyRateCents: 0,
    currency: "ron",
    stripeProductId: null,
    stripePriceId: null,
  };
}

async function expirePendingBookings(): Promise<void> {
  await db
    .update(coworkingBookingsTable)
    .set({ status: "expired", updatedAt: new Date() })
    .where(and(
      eq(coworkingBookingsTable.status, "pending"),
      lt(coworkingBookingsTable.holdExpiresAt, new Date()),
    ));
}

async function activeBookingsForDate(bookingDate: string) {
  const now = new Date();
  const bookings = await db
    .select({
      id: coworkingBookingsTable.id,
      deskIds: coworkingBookingsTable.deskIds,
      name: coworkingBookingsTable.name,
      email: coworkingBookingsTable.email,
      status: coworkingBookingsTable.status,
      holdExpiresAt: coworkingBookingsTable.holdExpiresAt,
    })
    .from(coworkingBookingsTable)
    .where(eq(coworkingBookingsTable.bookingDate, bookingDate));
  return bookings.filter((booking) =>
    booking.status === "paid"
    || (booking.status === "pending" && booking.holdExpiresAt.getTime() > now.getTime()),
  );
}

async function statusesForDate(bookingDate: string) {
  await expirePendingBookings();
  const [bookings, blocks] = await Promise.all([
    activeBookingsForDate(bookingDate),
    db.select({ deskId: coworkingDeskBlocksTable.deskId })
      .from(coworkingDeskBlocksTable)
      .where(eq(coworkingDeskBlocksTable.bookingDate, bookingDate)),
  ]);
  const blockedDeskIds = new Set(blocks.map((block) => block.deskId));
  const bookingByDesk = new Map<number, (typeof bookings)[number]>();
  for (const booking of bookings) {
    for (const deskId of booking.deskIds) bookingByDesk.set(deskId, booking);
  }
  return DESK_IDS.map((deskId) => {
    const booking = bookingByDesk.get(deskId);
    const status = booking ? "reserved" : blockedDeskIds.has(deskId) ? "blocked" : "available";
    return { deskId, status, booking };
  });
}

function adminRequired(req: Request, res: Response): boolean {
  if (isAdminAuthenticated(req)) return true;
  res.status(401).json(apiError("Staff sign-in required."));
  return false;
}

function requestOrigin(req: Request): string | null {
  const host = req.get("host");
  if (!host || /[\s/@\\]/.test(host)) return null;
  const forwardedProtocol = req.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = forwardedProtocol === "http" ? "http" : "https";
  return `${protocol}://${host}`;
}

router.get("/coworking/availability", async (req, res): Promise<void> => {
  const parsed = GetCoworkingAvailabilityQueryParams.safeParse(req.query);
  if (!parsed.success || !isCalendarDate(parsed.data.date)) {
    res.status(400).json(apiError("Choose a valid date."));
    return;
  }

  const [settings, statuses] = await Promise.all([
    loadSettings(),
    statusesForDate(parsed.data.date),
  ]);
  res.setHeader("Cache-Control", "no-store");
  res.json(GetCoworkingAvailabilityResponse.parse({
    date: parsed.data.date,
    dailyRateCents: settings.dailyRateCents,
    currency: "ron",
    desks: statuses.map(({ deskId, status }) => ({ deskId, status })),
  }));
});

router.post("/coworking/checkout", async (req, res): Promise<void> => {
  const parsed = CreateCoworkingCheckoutBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(apiError("Check the selected desks, date, and contact details."));
    return;
  }

  const input = {
    ...parsed.data,
    name: parsed.data.name.trim(),
    email: parsed.data.email.trim().toLowerCase(),
    deskIds: [...new Set(parsed.data.deskIds)].sort((a, b) => a - b),
  };
  if (
    !isCalendarDate(input.date)
    || input.date < bucharestToday()
    || input.deskIds.length !== parsed.data.deskIds.length
    || input.deskIds.length === 0
    || input.deskIds.some((deskId) => !DESK_IDS.includes(deskId))
    || input.name.length < 2
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)
  ) {
    res.status(400).json(apiError("Check the selected desks, date, and contact details."));
    return;
  }

  const settings = await loadSettings();
  if (settings.dailyRateCents < 1 || !settings.stripePriceId) {
    res.status(503).json(apiError("Online booking is not available until the daily rate is configured."));
    return;
  }

  const amountCents = settings.dailyRateCents * input.deskIds.length;
  if (!Number.isSafeInteger(amountCents) || amountCents < 1) {
    res.status(400).json(apiError("The selected booking total is invalid."));
    return;
  }

  const holdExpiresAt = new Date(Date.now() + HOLD_LENGTH_MS);
  let booking: typeof coworkingBookingsTable.$inferSelect | null = null;
  try {
    const reservationResult = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(741982302)`);
      const existingBookings = await tx
        .select({
          deskIds: coworkingBookingsTable.deskIds,
          status: coworkingBookingsTable.status,
          holdExpiresAt: coworkingBookingsTable.holdExpiresAt,
        })
        .from(coworkingBookingsTable)
        .where(eq(coworkingBookingsTable.bookingDate, input.date));
      const reserved = new Set(
        existingBookings
          .filter((row) => row.status === "paid"
            || (row.status === "pending" && row.holdExpiresAt.getTime() > Date.now()))
          .flatMap((row) => row.deskIds),
      );
      const blocks = await tx
        .select({ deskId: coworkingDeskBlocksTable.deskId })
        .from(coworkingDeskBlocksTable)
        .where(and(
          eq(coworkingDeskBlocksTable.bookingDate, input.date),
          inArray(coworkingDeskBlocksTable.deskId, input.deskIds),
        ));
      const unavailable = new Set([...reserved, ...blocks.map((block) => block.deskId)]);
      if (input.deskIds.some((deskId) => unavailable.has(deskId))) return null;

      const [created] = await tx
        .insert(coworkingBookingsTable)
        .values({
          bookingDate: input.date,
          deskIds: input.deskIds,
          name: input.name,
          email: input.email,
          status: "pending",
          amountCents,
          currency: "ron",
          holdExpiresAt,
        })
        .returning();
      return created;
    });

    if (!reservationResult) {
      res.status(409).json(apiError("One or more selected desks are no longer available."));
      return;
    }
    booking = reservationResult;
    const origin = requestOrigin(req);
    if (!origin) {
      await db.update(coworkingBookingsTable)
        .set({ status: "failed", updatedAt: new Date() })
        .where(eq(coworkingBookingsTable.id, booking.id));
      res.status(400).json(apiError("The checkout return address is invalid."));
      return;
    }

    const session = await createDailyDeskCheckout({
      priceId: settings.stripePriceId,
      amountCents,
      quantity: input.deskIds.length,
      customerEmail: input.email,
      reservationId: booking.id,
      bookingDate: input.date,
      deskIds: input.deskIds,
      origin,
      expiresAt: holdExpiresAt,
    });
    if (!session.url) {
      await db.update(coworkingBookingsTable)
        .set({ status: "failed", updatedAt: new Date() })
        .where(eq(coworkingBookingsTable.id, booking.id));
      res.status(503).json(apiError("Stripe did not return a checkout link. Try again."));
      return;
    }

    await db.update(coworkingBookingsTable)
      .set({ stripeSessionId: session.id, updatedAt: new Date() })
      .where(eq(coworkingBookingsTable.id, booking.id));

    res.status(201).json(CreateCoworkingCheckoutResponse.parse({
      checkoutUrl: session.url,
      reservationId: booking.id,
      amountCents,
      currency: "ron",
    }));
  } catch (error) {
    if (booking) {
      await db.update(coworkingBookingsTable)
        .set({ status: "failed", updatedAt: new Date() })
        .where(eq(coworkingBookingsTable.id, booking.id));
    }
    req.log.error({ err: error }, "Could not create co-working checkout");
    res.status(503).json(apiError("The payment service is temporarily unavailable. Try again."));
  }
});

router.get("/coworking/checkout-status", async (req, res): Promise<void> => {
  const parsed = GetCoworkingCheckoutStatusQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json(apiError("The checkout session is invalid."));
    return;
  }

  try {
    const session = await retrieveCheckoutSession(parsed.data.sessionId);
    const reservationId = session.metadata?.reservationId ?? session.client_reference_id;
    if (!reservationId) {
      res.status(404).json(apiError("The reservation could not be found."));
      return;
    }
    const [booking] = await db
      .select()
      .from(coworkingBookingsTable)
      .where(eq(coworkingBookingsTable.id, reservationId));
    if (!booking || session.metadata?.reservationId !== booking.id) {
      res.status(404).json(apiError("The reservation could not be found."));
      return;
    }
    if (
      session.amount_total !== booking.amountCents
      || session.currency !== booking.currency
      || session.metadata?.bookingDate !== booking.bookingDate
    ) {
      res.status(400).json(apiError("The checkout details do not match this reservation."));
      return;
    }

    let status = booking.status;
    if (session.payment_status === "paid") {
      status = "paid";
      await db.update(coworkingBookingsTable)
        .set({
          status,
          stripeSessionId: session.id,
          stripeCustomerId: typeof session.customer === "string" ? session.customer : null,
          updatedAt: new Date(),
        })
        .where(eq(coworkingBookingsTable.id, booking.id));
    } else if (session.status === "expired" || booking.holdExpiresAt.getTime() <= Date.now()) {
      status = "expired";
      await db.update(coworkingBookingsTable)
        .set({ status, updatedAt: new Date() })
        .where(eq(coworkingBookingsTable.id, booking.id));
    }

    res.setHeader("Cache-Control", "no-store");
    res.json(GetCoworkingCheckoutStatusResponse.parse({
      reservationId: booking.id,
      status,
      date: booking.bookingDate,
      deskIds: booking.deskIds,
      amountCents: booking.amountCents,
      currency: booking.currency,
    }));
  } catch (error) {
    req.log.error({ err: error }, "Could not verify co-working payment");
    res.status(503).json(apiError("We could not verify the payment yet. Try again."));
  }
});

router.post("/coworking/checkout-cancel", async (req, res): Promise<void> => {
  const parsed = CancelCoworkingCheckoutBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(apiError("The reservation could not be identified."));
    return;
  }

  const [booking] = await db
    .select()
    .from(coworkingBookingsTable)
    .where(eq(coworkingBookingsTable.id, parsed.data.reservationId));
  if (!booking) {
    res.status(404).json(apiError("The reservation could not be found."));
    return;
  }

  let status = booking.status;
  try {
    if (status === "pending" && booking.stripeSessionId) {
      const session = await retrieveCheckoutSession(booking.stripeSessionId);
      if (session.payment_status === "paid") {
        status = "paid";
        await db.update(coworkingBookingsTable)
          .set({
            status,
            stripeCustomerId: typeof session.customer === "string" ? session.customer : null,
            updatedAt: new Date(),
          })
          .where(eq(coworkingBookingsTable.id, booking.id));
      } else if (session.status === "open") {
        await expireDailyDeskCheckout(session.id);
        status = "expired";
        await db.update(coworkingBookingsTable)
          .set({ status, updatedAt: new Date() })
          .where(and(
            eq(coworkingBookingsTable.id, booking.id),
            eq(coworkingBookingsTable.status, "pending"),
          ));
      } else if (session.status === "expired" || booking.holdExpiresAt.getTime() <= Date.now()) {
        status = "expired";
        await db.update(coworkingBookingsTable)
          .set({ status, updatedAt: new Date() })
          .where(and(
            eq(coworkingBookingsTable.id, booking.id),
            eq(coworkingBookingsTable.status, "pending"),
          ));
      }
    } else if (status === "pending" && booking.holdExpiresAt.getTime() <= Date.now()) {
      status = "expired";
      await db.update(coworkingBookingsTable)
        .set({ status, updatedAt: new Date() })
        .where(and(
          eq(coworkingBookingsTable.id, booking.id),
          eq(coworkingBookingsTable.status, "pending"),
        ));
    }

    const currentStatus = await db
      .select({ status: coworkingBookingsTable.status })
      .from(coworkingBookingsTable)
      .where(eq(coworkingBookingsTable.id, booking.id));
    status = currentStatus[0]?.status ?? status;

    res.setHeader("Cache-Control", "no-store");
    res.json(CancelCoworkingCheckoutResponse.parse({
      reservationId: booking.id,
      status,
      date: booking.bookingDate,
      deskIds: booking.deskIds,
      amountCents: booking.amountCents,
      currency: booking.currency,
    }));
  } catch (error) {
    req.log.error({ err: error }, "Could not release the co-working checkout hold");
    res.status(503).json(apiError("We could not release the desk yet. It will be checked again shortly."));
  }
});

router.post("/coworking/admin/session", async (req, res): Promise<void> => {
  const parsed = CreateCoworkingAdminSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(apiError("Enter the staff password."));
    return;
  }
  if (!passwordMatches(parsed.data.password)) {
    res.status(401).json(apiError("The staff password is incorrect."));
    return;
  }
  setAdminSessionCookie(res);
  res.setHeader("Cache-Control", "no-store");
  res.json(CreateCoworkingAdminSessionResponse.parse({ authenticated: true }));
});

router.delete("/coworking/admin/session", (_req, res): void => {
  clearAdminSessionCookie(res);
  res.status(204).end();
});

router.get("/coworking/admin/overview", async (req, res): Promise<void> => {
  if (!adminRequired(req, res)) return;
  const parsed = GetCoworkingAdminOverviewQueryParams.safeParse(req.query);
  if (!parsed.success || !isCalendarDate(parsed.data.date)) {
    res.status(400).json(apiError("Choose a valid date."));
    return;
  }

  const [settings, statuses] = await Promise.all([
    loadSettings(),
    statusesForDate(parsed.data.date),
  ]);
  res.setHeader("Cache-Control", "no-store");
  res.json(GetCoworkingAdminOverviewResponse.parse({
    date: parsed.data.date,
    dailyRateCents: settings.dailyRateCents,
    currency: "ron",
    desks: statuses.map(({ deskId, status, booking }) => ({
      deskId,
      status,
      reservationId: booking?.id ?? null,
      name: booking?.name ?? null,
      email: booking?.email ?? null,
    })),
  }));
});

router.put("/coworking/admin/settings", async (req, res): Promise<void> => {
  if (!adminRequired(req, res)) return;
  const parsed = UpdateCoworkingAdminSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(apiError("Enter a valid daily rate in bani."));
    return;
  }

  try {
    const current = await loadSettings();
    const { productId, priceId } = await createDailyDeskPrice(
      parsed.data.dailyRateCents,
      current.stripeProductId,
    );
    await db.insert(coworkingSettingsTable)
      .values({
        id: 1,
        dailyRateCents: parsed.data.dailyRateCents,
        currency: "ron",
        stripeProductId: productId,
        stripePriceId: priceId,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: coworkingSettingsTable.id,
        set: {
          dailyRateCents: parsed.data.dailyRateCents,
          currency: "ron",
          stripeProductId: productId,
          stripePriceId: priceId,
          updatedAt: new Date(),
        },
      });

    res.json(UpdateCoworkingAdminSettingsResponse.parse({
      dailyRateCents: parsed.data.dailyRateCents,
      currency: "ron",
    }));
  } catch (error) {
    req.log.error({ err: error }, "Could not update the co-working daily rate");
    res.status(503).json(apiError("The daily rate could not be saved in Stripe. Try again."));
  }
});

router.post("/coworking/admin/blocks", async (req, res): Promise<void> => {
  if (!adminRequired(req, res)) return;
  const parsed = CreateCoworkingAdminBlockBody.safeParse(req.body);
  if (!parsed.success || !isCalendarDate(parsed.data.date)) {
    res.status(400).json(apiError("Choose a valid desk and date."));
    return;
  }

  try {
    const result = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(741982302)`);
      const bookings = await tx
        .select({
          deskIds: coworkingBookingsTable.deskIds,
          status: coworkingBookingsTable.status,
          holdExpiresAt: coworkingBookingsTable.holdExpiresAt,
        })
        .from(coworkingBookingsTable)
        .where(eq(coworkingBookingsTable.bookingDate, parsed.data.date));
      const alreadyReserved = bookings.some((booking) =>
        (booking.status === "paid"
          || (booking.status === "pending" && booking.holdExpiresAt.getTime() > Date.now()))
        && booking.deskIds.includes(parsed.data.deskId),
      );
      if (alreadyReserved) return false;

      const [block] = await tx.insert(coworkingDeskBlocksTable)
        .values({ deskId: parsed.data.deskId, bookingDate: parsed.data.date })
        .onConflictDoNothing()
        .returning({ id: coworkingDeskBlocksTable.id });
      return Boolean(block);
    });

    if (!result) {
      res.status(409).json(apiError("That desk is already reserved or blocked for this day."));
      return;
    }
    res.status(201).json(CreateCoworkingAdminBlockResponse.parse({
      deskId: parsed.data.deskId,
      status: "blocked",
      reservationId: null,
      name: null,
      email: null,
    }));
  } catch (error) {
    req.log.error({ err: error }, "Could not block the co-working desk");
    res.status(500).json(apiError("The desk could not be blocked. Try again."));
  }
});

router.delete("/coworking/admin/blocks/:deskId/:date", async (req, res): Promise<void> => {
  if (!adminRequired(req, res)) return;
  const parsed = DeleteCoworkingAdminBlockParams.safeParse(req.params);
  if (!parsed.success || !isCalendarDate(parsed.data.date)) {
    res.status(400).json(apiError("Choose a valid desk and date."));
    return;
  }

  const [removed] = await db.delete(coworkingDeskBlocksTable)
    .where(and(
      eq(coworkingDeskBlocksTable.deskId, parsed.data.deskId),
      eq(coworkingDeskBlocksTable.bookingDate, parsed.data.date),
    ))
    .returning({ id: coworkingDeskBlocksTable.id });
  if (!removed) {
    res.status(404).json(apiError("The desk block was not found."));
    return;
  }
  res.status(204).end();
});

export default router;
