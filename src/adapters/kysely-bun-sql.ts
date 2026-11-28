import { Kysely, sql, type Generated } from "kysely";
import { jsonArrayFrom } from "kysely/helpers/postgres";
import { BunPostgresDialect } from "kysely-bun-sql";
import { POOL_MAX } from "../config";
import type { Adapter } from "../types";

interface Database {
  patrons: { id: Generated<number>; name: string; email: string };
  events: { id: Generated<number>; title: string; starts_at: Date; capacity: number; sold: Generated<number> };
  tickets: {
    id: Generated<number>;
    patron_id: number;
    event_id: number;
    zone: string;
    price_cents: number;
    status: Generated<string>;
    created_at: Generated<Date>;
  };
  payments: { id: Generated<number>; ticket_id: number; amount_cents: number; status: string; created_at: Generated<Date> };
  access_scans: { id: Generated<number>; ticket_id: number; scanned_at: Generated<Date>; allowed: boolean };
}

let db: Kysely<Database>;

const ticketFields = ["tickets.id", "tickets.event_id", "tickets.zone", "tickets.price_cents"] as const;

export default {
  name: "kysely-bun-sql",
  async setup(url) {
    db = new Kysely<Database>({
      dialect: new BunPostgresDialect({ url, clientOptions: { max: POOL_MAX } }),
    });
  },
  async teardown() {
    await db.destroy();
  },
  ops: {
    "read.patron_by_id": async ({ patronIds }) => {
      for (const id of patronIds) {
        await db.selectFrom("patrons").selectAll().where("id", "=", id).executeTakeFirst();
      }
    },
    "read.events_list": async () => {
      await db.selectFrom("events").selectAll().orderBy("starts_at").limit(200).execute();
    },
    "aggregate.revenue_per_event": async () => {
      await db
        .selectFrom("events as e")
        .innerJoin("tickets as t", "t.event_id", "e.id")
        .select(["e.id", "e.title"])
        .select((eb) => [eb.fn.count<number>("t.id").as("tickets"), eb.fn.sum<number>("t.price_cents").as("revenue")])
        .groupBy(["e.id", "e.title"])
        .orderBy("revenue", "desc")
        .execute();
    },
    "aggregate.revenue_per_ticket": async () => {
      await db
        .selectFrom("events as e")
        .innerJoin("tickets as t", "t.event_id", "e.id")
        .select(["e.id", "e.title", "t.id as ticket_id", "t.price_cents"])
        .execute();
    },
    "aggregate.sales_by_day": async () => {
      const day = sql<Date>`date_trunc('day', t.created_at)`;
      await db
        .selectFrom("tickets as t")
        .select(day.as("day"))
        .select((eb) => [eb.fn.count<number>("t.id").as("tickets"), eb.fn.sum<number>("t.price_cents").as("revenue")])
        .where("t.status", "<>", "refunded")
        .groupBy(day)
        .orderBy(day)
        .execute();
    },
    "paginate.tickets_keyset": async ({ pageSize, pages }) => {
      let cursor = 0;
      for (let page = 0; page < pages; page++) {
        const rows = await db
          .selectFrom("tickets")
          .select(["id", "patron_id", "event_id", "zone", "price_cents"])
          .where("id", ">", cursor)
          .orderBy("id")
          .limit(pageSize)
          .execute();
        cursor = rows.at(-1)?.id ?? 0;
      }
    },
    "paginate.tickets_keyset_large": async ({ largePageSize, pages }) => {
      let cursor = 0;
      for (let page = 0; page < pages; page++) {
        const rows = await db
          .selectFrom("tickets")
          .select(["id", "patron_id", "event_id", "zone", "price_cents"])
          .where("id", ">", cursor)
          .orderBy("id")
          .limit(largePageSize)
          .execute();
        cursor = rows.at(-1)?.id ?? 0;
      }
    },
    "search.fuzzy_patron": async ({ searchTerms }) => {
      for (const term of searchTerms) {
        await db
          .selectFrom("patrons")
          .select(["id", "name"])
          .select(sql<number>`levenshtein(name, ${term})`.as("distance"))
          .where(sql<boolean>`levenshtein(name, ${term}) <= 3`)
          .orderBy("distance")
          .orderBy("id")
          .limit(10)
          .execute();
      }
    },
    "nplus1.events_tickets": async ({ eventIds }) => {
      const events = await db.selectFrom("events").selectAll().where("id", "in", eventIds).execute();
      for (const event of events) {
        await db.selectFrom("tickets").selectAll().where("event_id", "=", event.id).execute();
      }
    },
    "eager.events_tickets": async ({ eventIds }) => {
      await db
        .selectFrom("events")
        .selectAll()
        .where("id", "in", eventIds)
        .select((eb) => [
          jsonArrayFrom(
            eb.selectFrom("tickets").select(ticketFields).whereRef("tickets.event_id", "=", "events.id"),
          ).as("tickets"),
        ])
        .execute();
    },
    "json.patron_tickets": async ({ patronIds }) => {
      for (const id of patronIds) {
        await db
          .selectFrom("patrons")
          .select(["id", "name"])
          .select((eb) => [
            jsonArrayFrom(
              eb.selectFrom("tickets").select(ticketFields).whereRef("tickets.patron_id", "=", "patrons.id"),
            ).as("tickets"),
          ])
          .where("id", "=", id)
          .executeTakeFirst();
      }
    },
    "fetch.tickets_export": async () => {
      await db
        .selectFrom("tickets as t")
        .innerJoin("events as e", "e.id", "t.event_id")
        .select(["t.id", "t.patron_id", "t.event_id", "e.title", "t.zone", "t.price_cents", "t.status", "t.created_at"])
        .orderBy("t.id")
        .execute();
    },
    "join.patrons_tickets_events": async () => {
      await db
        .selectFrom("patrons as p")
        .innerJoin("tickets as t", "t.patron_id", "p.id")
        .innerJoin("events as e", "e.id", "t.event_id")
        .select(["p.id as patron_id", "p.name", "t.id as ticket_id", "t.price_cents", "e.id as event_id", "e.title"])
        .execute();
    },
    "write.insert_patrons": async (params) => {
      await db.insertInto("patrons").values(params.newPatrons(200)).execute();
    },
    "write.upsert_patrons": async ({ syncPatrons }) => {
      for (const p of syncPatrons) {
        await db
          .insertInto("patrons")
          .values(p)
          .onConflict((oc) => oc.column("email").doUpdateSet({ name: (eb) => eb.ref("excluded.name") }))
          .execute();
      }
    },
    "write.checkin_tickets": async ({ ticketIds }) => {
      for (const id of ticketIds) {
        await db.updateTable("tickets").set({ status: "used" }).where("id", "=", id).execute();
      }
    },
    "write.scan_entry": async ({ ticketIds }) => {
      for (const id of ticketIds) {
        const valid = await db
          .selectFrom("tickets")
          .select("id")
          .where("id", "=", id)
          .where("status", "=", "valid")
          .executeTakeFirst();
        await db.insertInto("access_scans").values({ ticket_id: id, allowed: valid !== undefined }).execute();
      }
    },
    "tx.buy_ticket": async ({ purchases }) => {
      for (const p of purchases) {
        await db.transaction().execute(async (trx) => {
          await sql`select sold, capacity from events where id = ${p.eventId} for update`.execute(trx);
          const ticket = await trx
            .insertInto("tickets")
            .values({ patron_id: p.patronId, event_id: p.eventId, zone: p.zone, price_cents: p.priceCents })
            .returning("id")
            .executeTakeFirstOrThrow();
          await trx
            .insertInto("payments")
            .values({ ticket_id: ticket.id, amount_cents: p.priceCents, status: "captured" })
            .execute();
          await trx.updateTable("events").set((eb) => ({ sold: eb("sold", "+", 1) })).where("id", "=", p.eventId).execute();
        });
      }
    },
    "concurrent.patron_lookups": async ({ patronIds }) => {
      await Promise.all(
        patronIds.map((id) => db.selectFrom("patrons").selectAll().where("id", "=", id).executeTakeFirst()),
      );
    },
    "tx.rollback_purchase": async ({ purchases }) => {
      for (const p of purchases) {
        await db
          .transaction()
          .execute(async (trx) => {
            const ticket = await trx
              .insertInto("tickets")
              .values({ patron_id: p.patronId, event_id: p.eventId, zone: p.zone, price_cents: p.priceCents })
              .returning("id")
              .executeTakeFirstOrThrow();
            await trx
              .insertInto("payments")
              .values({ ticket_id: ticket.id, amount_cents: p.priceCents, status: "captured" })
              .execute();
            throw new Error("rollback");
          })
          .catch(() => {});
      }
    },
  },
} satisfies Adapter;
