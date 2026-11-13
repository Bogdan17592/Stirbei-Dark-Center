import { index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const coworkingReservationsTable = pgTable(
  "coworking_reservations",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),
    people: integer("people").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("coworking_reservations_start_at_idx").on(table.startAt),
    index("coworking_reservations_end_at_idx").on(table.endAt),
  ],
);

export type CoworkingReservation = typeof coworkingReservationsTable.$inferSelect;
