import knexFactory, { type Knex } from "knex";
import { POOL_MAX } from "../config";
import type { Adapter } from "../types";

let knex: Knex;

const ticketColumns = ["id", "patron_id", "event_id", "zone", "price_cents"];

const ops: Adapter["ops"] = {
  "read.patron_by_id": async ({ patronIds }) => {
    for (const id of patronIds) await knex("patrons").where({ id }).first();
  },
  "read.events_list": async () => {
    await knex("events").orderBy("starts_at").limit(200);
  },
  "aggregate.revenue_per_event": async () => {
    await knex("events as e")
      .join("tickets as t", "t.event_id", "e.id")
      .select("e.id", "e.title")
      .count("t.id as tickets")
      .sum("t.price_cents as revenue")
      .groupBy("e.id", "e.title")
      .orderBy("revenue", "desc");
  },
  "aggregate.revenue_per_ticket": async () => {
    await knex("events as e")
      .join("tickets as t", "t.event_id", "e.id")
      .select("e.id", "e.title", "t.id as ticket_id", "t.price_cents");
  },
  "aggregate.sales_by_day": async () => {
    await knex("tickets as t")
      .select(knex.raw("date_trunc('day', t.created_at) as day"))
      .count("t.id as tickets")
      .sum("t.price_cents as revenue")
      .whereNot("t.status", "refunded")
      .groupByRaw("date_trunc('day', t.created_at)")
      .orderByRaw("date_trunc('day', t.created_at)");
  },
  "paginate.tickets_keyset": async ({ pageSize, pages }) => {
    let cursor = 0;
    for (let page = 0; page < pages; page++) {
      const rows = await knex("tickets").select(ticketColumns).where("id", ">", cursor).orderBy("id").limit(pageSize);
      cursor = rows.at(-1)?.id ?? 0;
    }
  },
  "paginate.tickets_keyset_large": async ({ largePageSize, pages }) => {
    let cursor = 0;
    for (let page = 0; page < pages; page++) {
      const rows = await knex("tickets").select(ticketColumns).where("id", ">", cursor).orderBy("id").limit(largePageSize);
      cursor = rows.at(-1)?.id ?? 0;
    }
  },
  "search.fuzzy_patron": async ({ searchTerms }) => {
    for (const term of searchTerms) {
      await knex("patrons")
        .select("id", "name", knex.raw("levenshtein(name, ?) as distance", [term]))
        .whereRaw("levenshtein(name, ?) <= 3", [term])
        .orderBy([{ column: "distance" }, { column: "id" }])
        .limit(10);
    }
  },
  "nplus1.events_tickets": async ({ eventIds }) => {
    const events = await knex("events").whereIn("id", eventIds);
    for (const event of events) {
      await knex("tickets").where({ event_id: event.id });
    }
  },
  "eager.events_tickets": async ({ eventIds }) => {
    await knex("events as e")
      .leftJoin("tickets as t", "t.event_id", "e.id")
      .select("e.id", "e.title", "t.id as ticket_id", "t.zone", "t.price_cents")
      .whereIn("e.id", eventIds);
  },
  "json.patron_tickets": async ({ patronIds }) => {
    for (const id of patronIds) {
      await knex("patrons as p")
        .leftJoin("tickets as t", "t.patron_id", "p.id")
        .select("p.id", "p.name")
        .select(
          knex.raw(
            `coalesce(json_agg(json_build_object('id', t.id, 'event_id', t.event_id, 'zone', t.zone, 'price_cents', t.price_cents))
               filter (where t.id is not null), '[]') as tickets`,
          ),
        )
        .where("p.id", id)
        .groupBy("p.id", "p.name")
        .first();
    }
  },
  "fetch.tickets_export": async () => {
    await knex("tickets as t")
      .join("events as e", "e.id", "t.event_id")
      .select("t.id", "t.patron_id", "t.event_id", "e.title", "t.zone", "t.price_cents", "t.status", "t.created_at")
      .orderBy("t.id");
  },
  "join.patrons_tickets_events": async () => {
    await knex("patrons as p")
      .join("tickets as t", "t.patron_id", "p.id")
      .join("events as e", "e.id", "t.event_id")
      .select("p.id as patron_id", "p.name", "t.id as ticket_id", "t.price_cents", "e.id as event_id", "e.title");
  },
  "write.insert_patrons": async (params) => {
    await knex("patrons").insert(params.newPatrons(200));
  },
  "write.upsert_patrons": async ({ syncPatrons }) => {
    for (const p of syncPatrons) {
      await knex("patrons").insert(p).onConflict("email").merge(["name"]);
    }
  },
  "write.checkin_tickets": async ({ ticketIds }) => {
    for (const id of ticketIds) {
      await knex("tickets").where({ id }).update({ status: "used" });
    }
  },
  "write.scan_entry": async ({ ticketIds }) => {
    for (const id of ticketIds) {
      const valid = await knex("tickets").select("id").where({ id, status: "valid" }).first();
      await knex("access_scans").insert({ ticket_id: id, allowed: valid !== undefined });
    }
  },
  "tx.buy_ticket": async ({ purchases }) => {
    for (const p of purchases) {
      await knex.transaction(async (trx) => {
        await trx("events").select("sold", "capacity").where({ id: p.eventId }).forUpdate();
        const [ticketId] = await trx("tickets")
          .insert({ patron_id: p.patronId, event_id: p.eventId, zone: p.zone, price_cents: p.priceCents })
          .returning("id");
        await trx("payments").insert({ ticket_id: ticketId!.id, amount_cents: p.priceCents, status: "captured" });
        await trx("events").where({ id: p.eventId }).increment("sold", 1);
      });
    }
  },
  "concurrent.patron_lookups": async ({ patronIds }) => {
    await Promise.all(patronIds.map((id) => knex("patrons").where({ id }).first()));
  },
  "tx.rollback_purchase": async ({ purchases }) => {
    for (const p of purchases) {
      await knex
        .transaction(async (trx) => {
          const [ticketId] = await trx("tickets")
            .insert({ patron_id: p.patronId, event_id: p.eventId, zone: p.zone, price_cents: p.priceCents })
            .returning("id");
          await trx("payments").insert({ ticket_id: ticketId!.id, amount_cents: p.priceCents, status: "captured" });
          throw new Error("rollback");
        })
        .catch(() => {});
    }
  },
};

export default {
  name: "knex",
  async setup(url) {
    knex = knexFactory({ client: "pg", connection: url, pool: { min: 0, max: POOL_MAX } });
  },
  async teardown() {
    await knex.destroy();
  },
  ops,
} satisfies Adapter;
