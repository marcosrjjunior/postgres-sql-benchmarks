import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "../generated/prisma/contract";
import contractJson from "../generated/prisma/contract.json";
import { POOL_MAX } from "../config";
import type { Adapter } from "../types";

const contract = contractFromJson<Contract>(contractJson);

// The benchmark creates its tables from sql/schema.sql, so the database has no Prisma contract signature to check.
const createClient = (url: string) =>
  postgres({ contract, url, poolOptions: { max: POOL_MAX }, verifyContractSignature: false });

let db: ReturnType<typeof createClient>;

export default {
  name: "prisma",
  async setup(url) {
    db = createClient(url);
  },
  async teardown() {
    await db.close();
  },
  ops: {
    "read.patron_by_id": async ({ patronIds }) => {
      for (const id of patronIds) await db.orm.public.Patron.whereUnique({ id }).first();
    },
    "read.events_list": async () => {
      await db.orm.public.Event.orderBy((e) => e.startsAt.asc()).limit(200).all();
    },
    "aggregate.revenue_per_event": async () => {
      await db.query(
        db.raw.sql`select e.id, e.title, count(t.id)::int as tickets, sum(t.price_cents)::int as revenue
          from events e join tickets t on t.event_id = e.id
          group by e.id, e.title order by revenue desc`
          .returnsRow({ id: "pg/int4@1", title: "pg/text@1", tickets: "pg/int4@1", revenue: "pg/int4@1" })
          .build(),
      );
    },
    "aggregate.revenue_per_ticket": async () => {
      await db.query(
        db.raw.sql`select e.id, e.title, t.id as ticket_id, t.price_cents
          from events e join tickets t on t.event_id = e.id`
          .returnsRow({ id: "pg/int4@1", title: "pg/text@1", ticket_id: "pg/int4@1", price_cents: "pg/int4@1" })
          .build(),
      );
    },
    "aggregate.sales_by_day": async () => {
      await db.query(
        db.raw.sql`select date_trunc('day', t.created_at) as day, count(t.id)::int as tickets, sum(t.price_cents)::int as revenue
          from tickets t where t.status <> 'refunded'
          group by day order by day`
          .returnsRow({ day: "pg/timestamptz-date@1", tickets: "pg/int4@1", revenue: "pg/int4@1" })
          .build(),
      );
    },
    "paginate.tickets_keyset": async ({ pageSize, pages }) => {
      let cursor = 0;
      for (let page = 0; page < pages; page++) {
        const rows = await db.orm.public.Ticket.select("id", "patronId", "eventId", "zone", "priceCents")
          .where((t) => t.id.gt(cursor))
          .orderBy((t) => t.id.asc())
          .limit(pageSize)
          .all();
        cursor = rows.at(-1)?.id ?? 0;
      }
    },
    "paginate.tickets_keyset_large": async ({ largePageSize, pages }) => {
      let cursor = 0;
      for (let page = 0; page < pages; page++) {
        const rows = await db.orm.public.Ticket.select("id", "patronId", "eventId", "zone", "priceCents")
          .where((t) => t.id.gt(cursor))
          .orderBy((t) => t.id.asc())
          .limit(largePageSize)
          .all();
        cursor = rows.at(-1)?.id ?? 0;
      }
    },
    "search.fuzzy_patron": async ({ searchTerms }) => {
      for (const term of searchTerms) {
        await db.query(
          db.raw.sql`select id, name, levenshtein(name, ${term}) as distance from patrons
            where levenshtein(name, ${term}) <= 3 order by distance, id limit 10`
            .returnsRow({ id: "pg/int4@1", name: "pg/text@1", distance: "pg/int4@1" })
            .build(),
        );
      }
    },
    "nplus1.events_tickets": async ({ eventIds }) => {
      const events = await db.orm.public.Event.where((e) => e.id.in(eventIds)).all();
      for (const event of events) {
        await db.orm.public.Ticket.where({ eventId: event.id }).all();
      }
    },
    "eager.events_tickets": async ({ eventIds }) => {
      await db.orm.public.Event.where((e) => e.id.in(eventIds)).include("tickets").all();
    },
    "json.patron_tickets": async ({ patronIds }) => {
      for (const id of patronIds) {
        await db.orm.public.Patron.select("id", "name")
          .whereUnique({ id })
          .include("tickets", (tickets) => tickets.select("id", "eventId", "zone", "priceCents"))
          .first();
      }
    },
    "fetch.tickets_export": async () => {
      await db.orm.public.Ticket.select("id", "patronId", "eventId", "zone", "priceCents", "status", "createdAt")
        .include("event", (event) => event.select("title"))
        .orderBy((t) => t.id.asc())
        .all();
    },
    "join.patrons_tickets_events": async () => {
      await db.query(
        db.raw.sql`select p.id as patron_id, p.name, t.id as ticket_id, t.price_cents, e.id as event_id, e.title
          from patrons p join tickets t on t.patron_id = p.id
          join events e on e.id = t.event_id`
          .returnsRow({
            patron_id: "pg/int4@1",
            name: "pg/text@1",
            ticket_id: "pg/int4@1",
            price_cents: "pg/int4@1",
            event_id: "pg/int4@1",
            title: "pg/text@1",
          })
          .build(),
      );
    },
    "write.insert_patrons": async (params) => {
      await db.orm.public.Patron.createAndCount(params.newPatrons(200));
    },
    "write.upsert_patrons": async ({ syncPatrons }) => {
      for (const p of syncPatrons) {
        await db.orm.public.Patron.upsert({ create: p, update: { name: p.name }, conflictOn: ["email"] });
      }
    },
    "write.checkin_tickets": async ({ ticketIds }) => {
      for (const id of ticketIds) {
        await db.orm.public.Ticket.whereUnique({ id }).updateFirst({ status: "used" });
      }
    },
    "write.scan_entry": async ({ ticketIds }) => {
      for (const id of ticketIds) {
        const valid = await db.orm.public.Ticket.select("id").where({ id, status: "valid" }).first();
        await db.orm.public.AccessScan.create({ ticketId: id, allowed: valid !== null });
      }
    },
    "tx.buy_ticket": async ({ purchases }) => {
      for (const p of purchases) {
        await db.transaction(async (tx) => {
          await tx.orm.public.Event.select("sold", "capacity").where({ id: p.eventId }).forUpdate().first();
          const ticket = await tx.orm.public.Ticket.create({
            patronId: p.patronId,
            eventId: p.eventId,
            zone: p.zone,
            priceCents: p.priceCents,
          });
          await tx.orm.public.Payment.create({ ticketId: ticket.id, amountCents: p.priceCents, status: "captured" });
          await tx.orm.public.Event.whereUnique({ id: p.eventId }).updateFirst((e, { fns }) => ({ sold: fns.add(e.sold, 1) }));
        });
      }
    },
    "concurrent.patron_lookups": async ({ patronIds }) => {
      await Promise.all(patronIds.map((id) => db.orm.public.Patron.whereUnique({ id }).first()));
    },
    "tx.rollback_purchase": async ({ purchases }) => {
      for (const p of purchases) {
        await db
          .transaction(async (tx) => {
            const ticket = await tx.orm.public.Ticket.create({
              patronId: p.patronId,
              eventId: p.eventId,
              zone: p.zone,
              priceCents: p.priceCents,
            });
            await tx.orm.public.Payment.create({ ticketId: ticket.id, amountCents: p.priceCents, status: "captured" });
            throw new Error("rollback");
          })
          .catch(() => {});
      }
    },
  },
} satisfies Adapter;
