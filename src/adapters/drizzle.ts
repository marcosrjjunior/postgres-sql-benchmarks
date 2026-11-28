import { and, asc, count, desc, eq, gt, inArray, ne, sql, sum } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import { POOL_MAX } from "../config";
import type { Adapter } from "../types";
import { accessScans, events, patrons, payments, schema, tickets } from "./drizzle-schema";

let pool: pg.Pool;
let db: NodePgDatabase<typeof schema>;

export default {
  name: "drizzle",
  async setup(url) {
    pool = new pg.Pool({ connectionString: url, max: POOL_MAX });
    db = drizzle(pool, { schema, casing: "snake_case" });
  },
  async teardown() {
    await pool.end();
  },
  ops: {
    "read.patron_by_id": async ({ patronIds }) => {
      for (const id of patronIds) await db.select().from(patrons).where(eq(patrons.id, id));
    },
    "read.events_list": async () => {
      await db.select().from(events).orderBy(asc(events.startsAt)).limit(200);
    },
    "aggregate.revenue_per_event": async () => {
      await db
        .select({
          id: events.id,
          title: events.title,
          tickets: count(tickets.id),
          revenue: sum(tickets.priceCents),
        })
        .from(events)
        .innerJoin(tickets, eq(tickets.eventId, events.id))
        .groupBy(events.id, events.title)
        .orderBy(desc(sum(tickets.priceCents)));
    },
    "aggregate.revenue_per_ticket": async () => {
      await db
        .select({ id: events.id, title: events.title, ticketId: tickets.id, priceCents: tickets.priceCents })
        .from(events)
        .innerJoin(tickets, eq(tickets.eventId, events.id));
    },
    "aggregate.sales_by_day": async () => {
      const day = sql`date_trunc('day', ${tickets.createdAt})`;
      await db
        .select({ day, tickets: count(tickets.id), revenue: sum(tickets.priceCents) })
        .from(tickets)
        .where(ne(tickets.status, "refunded"))
        .groupBy(day)
        .orderBy(asc(day));
    },
    "paginate.tickets_keyset": async ({ pageSize, pages }) => {
      let cursor = 0;
      for (let page = 0; page < pages; page++) {
        const rows = await db
          .select({
            id: tickets.id,
            patronId: tickets.patronId,
            eventId: tickets.eventId,
            zone: tickets.zone,
            priceCents: tickets.priceCents,
          })
          .from(tickets)
          .where(gt(tickets.id, cursor))
          .orderBy(asc(tickets.id))
          .limit(pageSize);
        cursor = rows.at(-1)?.id ?? 0;
      }
    },
    "paginate.tickets_keyset_large": async ({ largePageSize, pages }) => {
      let cursor = 0;
      for (let page = 0; page < pages; page++) {
        const rows = await db
          .select({
            id: tickets.id,
            patronId: tickets.patronId,
            eventId: tickets.eventId,
            zone: tickets.zone,
            priceCents: tickets.priceCents,
          })
          .from(tickets)
          .where(gt(tickets.id, cursor))
          .orderBy(asc(tickets.id))
          .limit(largePageSize);
        cursor = rows.at(-1)?.id ?? 0;
      }
    },
    "search.fuzzy_patron": async ({ searchTerms }) => {
      for (const term of searchTerms) {
        const distance = sql<number>`levenshtein(${patrons.name}, ${term})`;
        await db
          .select({ id: patrons.id, name: patrons.name, distance })
          .from(patrons)
          .where(sql`levenshtein(${patrons.name}, ${term}) <= 3`)
          .orderBy(asc(distance), asc(patrons.id))
          .limit(10);
      }
    },
    "nplus1.events_tickets": async ({ eventIds }) => {
      const rows = await db.select().from(events).where(inArray(events.id, eventIds));
      for (const event of rows) {
        await db.select().from(tickets).where(eq(tickets.eventId, event.id));
      }
    },
    "eager.events_tickets": async ({ eventIds }) => {
      await db.query.events.findMany({
        where: inArray(events.id, eventIds),
        with: { tickets: true },
      });
    },
    "json.patron_tickets": async ({ patronIds }) => {
      for (const id of patronIds) {
        await db.query.patrons.findFirst({
          where: eq(patrons.id, id),
          columns: { id: true, name: true },
          with: {
            tickets: { columns: { id: true, eventId: true, zone: true, priceCents: true } },
          },
        });
      }
    },
    "fetch.tickets_export": async () => {
      await db
        .select({
          id: tickets.id,
          patronId: tickets.patronId,
          eventId: tickets.eventId,
          title: events.title,
          zone: tickets.zone,
          priceCents: tickets.priceCents,
          status: tickets.status,
          createdAt: tickets.createdAt,
        })
        .from(tickets)
        .innerJoin(events, eq(events.id, tickets.eventId))
        .orderBy(asc(tickets.id));
    },
    "join.patrons_tickets_events": async () => {
      await db
        .select({
          patronId: patrons.id,
          patronName: patrons.name,
          ticketId: tickets.id,
          priceCents: tickets.priceCents,
          eventId: events.id,
          title: events.title,
        })
        .from(patrons)
        .innerJoin(tickets, eq(tickets.patronId, patrons.id))
        .innerJoin(events, eq(events.id, tickets.eventId));
    },
    "write.insert_patrons": async (params) => {
      await db.insert(patrons).values(params.newPatrons(200));
    },
    "write.upsert_patrons": async ({ syncPatrons }) => {
      for (const p of syncPatrons) {
        await db
          .insert(patrons)
          .values(p)
          .onConflictDoUpdate({ target: patrons.email, set: { name: sql`excluded.name` } });
      }
    },
    "write.checkin_tickets": async ({ ticketIds }) => {
      for (const id of ticketIds) {
        await db.update(tickets).set({ status: "used" }).where(eq(tickets.id, id));
      }
    },
    "write.scan_entry": async ({ ticketIds }) => {
      for (const id of ticketIds) {
        const [valid] = await db
          .select({ id: tickets.id })
          .from(tickets)
          .where(and(eq(tickets.id, id), eq(tickets.status, "valid")))
          .limit(1);
        await db.insert(accessScans).values({ ticketId: id, allowed: valid !== undefined });
      }
    },
    "tx.buy_ticket": async ({ purchases }) => {
      for (const p of purchases) {
        await db.transaction(async (tx) => {
          await tx.execute(sql`select sold, capacity from events where id = ${p.eventId} for update`);
          const [ticket] = await tx
            .insert(tickets)
            .values({ patronId: p.patronId, eventId: p.eventId, zone: p.zone, priceCents: p.priceCents })
            .returning({ id: tickets.id });
          await tx.insert(payments).values({ ticketId: ticket!.id, amountCents: p.priceCents, status: "captured" });
          await tx.update(events).set({ sold: sql`${events.sold} + 1` }).where(eq(events.id, p.eventId));
        });
      }
    },
    "concurrent.patron_lookups": async ({ patronIds }) => {
      await Promise.all(patronIds.map((id) => db.select().from(patrons).where(eq(patrons.id, id))));
    },
    "tx.rollback_purchase": async ({ purchases }) => {
      for (const p of purchases) {
        await db
          .transaction(async (tx) => {
            const [ticket] = await tx
              .insert(tickets)
              .values({ patronId: p.patronId, eventId: p.eventId, zone: p.zone, priceCents: p.priceCents })
              .returning({ id: tickets.id });
            await tx.insert(payments).values({ ticketId: ticket!.id, amountCents: p.priceCents, status: "captured" });
            throw new Error("rollback");
          })
          .catch(() => {});
      }
    },
  },
} satisfies Adapter;
