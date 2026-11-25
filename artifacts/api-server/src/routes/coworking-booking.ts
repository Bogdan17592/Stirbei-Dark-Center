import { and, arrayContains, eq, gt, inArray, lt, or, sql } from "drizzle-orm";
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
  coworkingDeskRatesTable,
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
const DEFAULT_DAILY_RATES_CENTS = [7500, 8000, 8500, 9000, 7000, 9500, 8000, 10500, 9000, 7500, 8500, 10000];
type CoworkingTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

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

function withDefaultDeskRates(rows: { deskId: number; dailyRateCents: number }[]) {
  const storedRates = new Map(rows.map((row) => [row.deskId, row.dailyRateCents]));
  return DESK_IDS.map((deskId) => ({
    deskId,
    dailyRateCents: storedRates.get(deskId) ?? DEFAULT_DAILY_RATES_CENTS[deskId - 1],
  }));
}

async function ensureStripeDeskPrices(
  tx: CoworkingTransaction,
  rates: { deskId: number; dailyRateCents: number }[],
) {
  const [settings] = await tx.select().from(coworkingSettingsTable)
    .where(eq(coworkingSettingsTable.id, 1));
  const storedRates = await tx.select().from(coworkingDeskRatesTable);
  const storedByDesk = new Map(storedRates.map((row) => [row.deskId, row]));
  const resolved = new Map<number, { dailyRateCents: number; stripePriceId: string }>();
  let stripeProductId = settings?.stripeProductId ?? null;

  for (const rate of rates) {
    const existing = storedByDesk.get(rate.deskId);
    let stripePriceId = existing?.dailyRateCents === rate.dailyRateCents
      ? existing.stripePriceId
      : null;
    if (!stripePriceId) {
      const stripePrice = await createDailyDeskPrice(rate.dailyRateCents, stripeProductId);
      stripeProductId = stripePrice.productId;
      stripePriceId = stripePrice.priceId;
      await tx.insert(coworkingDeskRatesTable)
        .values({ ...rate, stripePriceId, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: coworkingDeskRatesTable.deskId,
          set: { dailyRateCents: rate.dailyRateCents, stripePriceId, updatedAt: new Date() },
        });
    }
    resolved.set(rate.deskId, { dailyRateCents: rate.dailyRateCents, stripePriceId });
  }

  if (stripeProductId && stripeProductId !== settings?.stripeProductId) {
    await tx.insert(coworkingSettingsTable)
      .values({
        id: 1,
        dailyRateCents: Math.min(...rates.map((rate) => rate.dailyRateCents)),
        currency: "ron",
        stripeProductId,
        stripePriceId: settings?.stripePriceId ?? null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: coworkingSettingsTable.id,
        set: {
          dailyRateCents: Math.min(...rates.map((rate) => rate.dailyRateCents)),
          stripeProductId,
          updatedAt: new Date(),
        },
      });
  }

  return rates.map((rate) => ({
    ...rate,
    stripePriceId: resolved.get(rate.deskId)!.stripePriceId,
  }));
}

async function loadDeskRates() {
  const rows = await db.select({
    deskId: coworkingDeskRatesTable.deskId,
    dailyRateCents: coworkingDeskRatesTable.dailyRateCents,
  }).from(coworkingDeskRatesTable);
  return withDefaultDeskRates(rows);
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

function dateSelectionFilter(dates: string[]) {
  return or(...dates.flatMap((date) => [
    eq(coworkingBookingsTable.bookingDate, date),
    arrayContains(coworkingBookingsTable.bookingDates, [date]),
  ]));
}

function datesForBooking(booking: { bookingDate: string; bookingDates: string[] | null }) {
  return booking.bookingDates?.length ? booking.bookingDates : [booking.bookingDate];
}

async function activeBookingsForDates(dates: string[]) {
  const now = new Date();
  const bookings = await db
    .select({
      id: coworkingBookingsTable.id,
      deskIds: coworkingBookingsTable.deskIds,
      name: coworkingBookingsTable.name,
      email: coworkingBookingsTable.email,
      status: coworkingBookingsTable.status,
      holdExpiresAt: coworkingBookingsTable.holdExpiresAt,
      bookingDate: coworkingBookingsTable.bookingDate,
      bookingDates: coworkingBookingsTable.bookingDates,
    })
    .from(coworkingBookingsTable)
    .where(dateSelectionFilter(dates));
  return bookings.filter((booking) =>
    datesForBooking(booking).some((date) => dates.includes(date))
    && (booking.status === "paid"
      || (booking.status === "pending" && booking.holdExpiresAt.getTime() > now.getTime())),
  );
}

async function statusesForDate(bookingDate: string) {
  await expirePendingBookings();
  const [bookings, blocks] = await Promise.all([
    activeBookingsForDates([bookingDate]),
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

  const [rates, statuses] = await Promise.all([
    loadDeskRates(),
    statusesForDate(parsed.data.date),
  ]);
  res.setHeader("Cache-Control", "no-store");
  res.json(GetCoworkingAvailabilityResponse.parse({
    date: parsed.data.date,
    dailyRateCents: Math.min(...rates.map((rate) => rate.dailyRateCents)),
    currency: "ron",
    desks: statuses.map(({ deskId, status }) => ({
      deskId,
      status,
      dailyRateCents: rates[deskId - 1].dailyRateCents,
    })),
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
    dates: [...new Set(parsed.data.dates)].sort(),
  };
  if (
    input.dates.length !== parsed.data.dates.length
    || input.dates.some((date) => !isCalendarDate(date) || date < bucharestToday())
    || input.deskIds.length !== parsed.data.deskIds.length
    || input.deskIds.length === 0
    || input.deskIds.some((deskId) => !DESK_IDS.includes(deskId))
    || input.name.length < 2
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)
  ) {
    res.status(400).json(apiError("Check the selected desks, date, and contact details."));
    return;
  }

  const holdExpiresAt = new Date(Date.now() + HOLD_LENGTH_MS);
  let booking: typeof coworkingBookingsTable.$inferSelect | null = null;
  let amountCents = 0;
  try {
    const reservationResult = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(741982302)`);
      const rateRows = await tx.select({
        deskId: coworkingDeskRatesTable.deskId,
        dailyRateCents: coworkingDeskRatesTable.dailyRateCents,
      }).from(coworkingDeskRatesTable);
      const rates = await ensureStripeDeskPrices(tx, withDefaultDeskRates(rateRows));
      const rateByDesk = new Map(rates.map((rate) => [rate.deskId, rate.dailyRateCents]));
      const priceByDesk = new Map(rates.map((rate) => [rate.deskId, rate.stripePriceId]));
      const bookingAmountCents = input.deskIds.reduce(
        (sum, deskId) => sum + (rateByDesk.get(deskId) ?? 0) * input.dates.length,
        0,
      );
      if (!Number.isSafeInteger(bookingAmountCents) || bookingAmountCents < 1) return null;
      if (bookingAmountCents !== input.expectedAmountCents) return { priceChanged: true as const };
      const existingBookings = await tx
        .select({
          deskIds: coworkingBookingsTable.deskIds,
          status: coworkingBookingsTable.status,
          holdExpiresAt: coworkingBookingsTable.holdExpiresAt,
          bookingDate: coworkingBookingsTable.bookingDate,
          bookingDates: coworkingBookingsTable.bookingDates,
        })
        .from(coworkingBookingsTable)
        .where(dateSelectionFilter(input.dates));
      const reservedByDate = new Map(input.dates.map((date) => [date, new Set<number>()]));
      for (const row of existingBookings) {
        if (row.status !== "paid" && !(row.status === "pending" && row.holdExpiresAt.getTime() > Date.now())) continue;
        for (const date of datesForBooking(row)) {
          if (!input.dates.includes(date)) continue;
          for (const deskId of row.deskIds) reservedByDate.get(date)?.add(deskId);
        }
      }
      const blocks = await tx
        .select({ deskId: coworkingDeskBlocksTable.deskId, bookingDate: coworkingDeskBlocksTable.bookingDate })
        .from(coworkingDeskBlocksTable)
        .where(and(
          inArray(coworkingDeskBlocksTable.bookingDate, input.dates),
          inArray(coworkingDeskBlocksTable.deskId, input.deskIds),
        ));
      const blockedByDate = new Map(input.dates.map((date) => [date, new Set<number>()]));
      for (const block of blocks) blockedByDate.get(block.bookingDate)?.add(block.deskId);
      if (input.dates.some((date) => input.deskIds.some((deskId) =>
        reservedByDate.get(date)?.has(deskId) || blockedByDate.get(date)?.has(deskId),
      ))) return null;

      const [created] = await tx
        .insert(coworkingBookingsTable)
        .values({
          bookingDate: input.dates[0],
          bookingDates: input.dates,
          deskIds: input.deskIds,
          name: input.name,
          email: input.email,
          status: "pending",
          amountCents: bookingAmountCents,
          currency: "ron",
          holdExpiresAt,
        })
        .returning();
      return {
        booking: created,
        amountCents: bookingAmountCents,
        lineItems: input.deskIds.map((deskId) => ({
          priceId: priceByDesk.get(deskId)!,
          quantity: input.dates.length,
        })),
      };
    });

    if (reservationResult && "priceChanged" in reservationResult) {
      res.status(409).json(apiError("Desk prices changed. Review the updated total and try again."));
      return;
    }
    if (!reservationResult) {
      res.status(409).json(apiError("One or more selected desks are no longer available."));
      return;
    }
    booking = reservationResult.booking;
    amountCents = reservationResult.amountCents;
    const origin = requestOrigin(req);
    if (!origin) {
      await db.update(coworkingBookingsTable)
        .set({ status: "failed", updatedAt: new Date() })
        .where(eq(coworkingBookingsTable.id, booking.id));
      res.status(400).json(apiError("The checkout return address is invalid."));
      return;
    }

    const session = await createDailyDeskCheckout({
      lineItems: reservationResult.lineItems,
      amountCents,
      customerEmail: input.email,
      reservationId: booking.id,
      bookingDates: input.dates,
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
    const bookingDates = datesForBooking(booking);
    const metadataDates = session.metadata?.bookingDates?.split(",").filter(Boolean)
      ?? [session.metadata?.bookingDate ?? booking.bookingDate];
    if (
      session.amount_total !== booking.amountCents
      || session.currency !== booking.currency
      || JSON.stringify([...metadataDates].sort()) !== JSON.stringify([...bookingDates].sort())
      || session.metadata?.deskIds !== booking.deskIds.join(",")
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
      dates: bookingDates,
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
      dates: datesForBooking(booking),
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

  const [rates, statuses] = await Promise.all([
    loadDeskRates(),
    statusesForDate(parsed.data.date),
  ]);
  res.setHeader("Cache-Control", "no-store");
  res.json(GetCoworkingAdminOverviewResponse.parse({
    date: parsed.data.date,
    dailyRateCents: Math.min(...rates.map((rate) => rate.dailyRateCents)),
    currency: "ron",
    desks: statuses.map(({ deskId, status, booking }) => ({
      deskId,
      dailyRateCents: rates[deskId - 1].dailyRateCents,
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
  if (!parsed.success || new Set(parsed.data.rates.map((rate) => rate.deskId)).size !== DESK_IDS.length
    || parsed.data.rates.some((rate) => !DESK_IDS.includes(rate.deskId))) {
    res.status(400).json(apiError("Enter one valid daily rate for each desk."));
    return;
  }

  try {
    const savedRates = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(741982302)`);
      const rates = await ensureStripeDeskPrices(tx, parsed.data.rates);
      return rates.map(({ deskId, dailyRateCents }) => ({ deskId, dailyRateCents }));
    });

    res.json(UpdateCoworkingAdminSettingsResponse.parse({ rates: savedRates, currency: "ron" }));
  } catch (error) {
    req.log.error({ err: error }, "Could not update co-working desk rates");
    res.status(503).json(apiError("Desk rates could not be saved in Stripe. Try again."));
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
        .where(dateSelectionFilter([parsed.data.date]));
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
    const rates = await loadDeskRates();
    res.status(201).json(CreateCoworkingAdminBlockResponse.parse({
      deskId: parsed.data.deskId,
      dailyRateCents: rates[parsed.data.deskId - 1].dailyRateCents,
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
