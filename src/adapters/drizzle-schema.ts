import { relations } from "drizzle-orm";
import { bigint, boolean, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const patrons = pgTable("patrons", {
  id: integer().primaryKey().generatedByDefaultAsIdentity(),
  name: text().notNull(),
  email: text().notNull().unique(),
});

export const events = pgTable("events", {
  id: integer().primaryKey().generatedByDefaultAsIdentity(),
  title: text().notNull(),
  startsAt: timestamp({ withTimezone: true }).notNull(),
  capacity: integer().notNull(),
  sold: integer().notNull().default(0),
});

export const tickets = pgTable("tickets", {
  id: integer().primaryKey().generatedByDefaultAsIdentity(),
  patronId: integer().notNull().references(() => patrons.id),
  eventId: integer().notNull().references(() => events.id),
  zone: text().notNull(),
  priceCents: integer().notNull(),
  status: text().notNull().default("valid"),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const payments = pgTable("payments", {
  id: integer().primaryKey().generatedByDefaultAsIdentity(),
  ticketId: integer().notNull().references(() => tickets.id),
  amountCents: integer().notNull(),
  status: text().notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const accessScans = pgTable("access_scans", {
  id: bigint({ mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  ticketId: integer().notNull().references(() => tickets.id),
  scannedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  allowed: boolean().notNull(),
});

export const patronsRelations = relations(patrons, ({ many }) => ({
  tickets: many(tickets),
}));

export const eventsRelations = relations(events, ({ many }) => ({
  tickets: many(tickets),
}));

export const ticketsRelations = relations(tickets, ({ one, many }) => ({
  patron: one(patrons, { fields: [tickets.patronId], references: [patrons.id] }),
  event: one(events, { fields: [tickets.eventId], references: [events.id] }),
  payments: many(payments),
}));

export const schema = {
  patrons,
  events,
  tickets,
  payments,
  accessScans,
  patronsRelations,
  eventsRelations,
  ticketsRelations,
};
