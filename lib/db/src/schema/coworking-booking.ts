import {
  date,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const coworkingBookingsTable = pgTable(
  "coworking_bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingDate: date("booking_date", { mode: "string" }).notNull(),
    bookingDates: date("booking_dates", { mode: "string" }).array(),
    deskIds: integer("desk_ids").array().notNull(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    status: text("status").notNull().default("pending"),
    stripeSessionId: text("stripe_session_id"),
    stripeCustomerId: text("stripe_customer_id"),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("ron"),
    holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("coworking_bookings_date_idx").on(table.bookingDate),
    uniqueIndex("coworking_bookings_stripe_session_idx").on(table.stripeSessionId),
  ],
);

export const coworkingDeskBlocksTable = pgTable(
  "coworking_desk_blocks",
  {
    id: serial("id").primaryKey(),
    deskId: integer("desk_id").notNull(),
    bookingDate: date("booking_date", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("coworking_desk_blocks_desk_date_idx").on(table.deskId, table.bookingDate),
    index("coworking_desk_blocks_date_idx").on(table.bookingDate),
  ],
);

export const coworkingDeskRatesTable = pgTable("coworking_desk_rates", {
  deskId: integer("desk_id").primaryKey(),
  dailyRateCents: integer("daily_rate_cents").notNull(),
  stripePriceId: text("stripe_price_id"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const coworkingSettingsTable = pgTable("coworking_settings", {
  id: integer("id").primaryKey().default(1),
  dailyRateCents: integer("daily_rate_cents").notNull().default(0),
  currency: text("currency").notNull().default("ron"),
  stripeProductId: text("stripe_product_id"),
  stripePriceId: text("stripe_price_id"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CoworkingBooking = typeof coworkingBookingsTable.$inferSelect;
export type CoworkingDeskBlock = typeof coworkingDeskBlocksTable.$inferSelect;
export type CoworkingDeskRate = typeof coworkingDeskRatesTable.$inferSelect;
export type CoworkingSettings = typeof coworkingSettingsTable.$inferSelect;
