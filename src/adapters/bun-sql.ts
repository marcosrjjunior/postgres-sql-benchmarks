import { SQL } from "bun";
import { POOL_MAX } from "../config";
import type { Adapter } from "../types";

let sql: InstanceType<typeof SQL>;

const ops: Adapter["ops"] = {
  "read.patron_by_id": async ({ patronIds }) => {
    for (const id of patronIds) await sql`select * from patrons where id = ${id}`;
  },
  "read.events_list": async () => {
    await sql`select * from events order by starts_at limit 200`;
  },
  "aggregate.revenue_per_event": async () => {
    await sql`select e.id, e.title, count(t.id) as tickets, sum(t.price_cents) as revenue
              from events e join tickets t on t.event_id = e.id
              group by e.id, e.title order by revenue desc`;
  },
  "aggregate.revenue_per_ticket": async () => {
    await sql`select e.id, e.title, t.id as ticket_id, t.price_cents
              from events e join tickets t on t.event_id = e.id`;
  },
  "aggregate.sales_by_day": async () => {
    await sql`select date_trunc('day', t.created_at) as day, count(t.id) as tickets, sum(t.price_cents) as revenue
              from tickets t where t.status <> 'refunded'
              group by day order by day`;
  },
  "paginate.tickets_keyset": async ({ pageSize, pages }) => {
    let cursor = 0;
    for (let page = 0; page < pages; page++) {
      const rows = await sql`select id, patron_id, event_id, zone, price_cents from tickets
                             where id > ${cursor} order by id limit ${pageSize}`;
      cursor = rows.at(-1)?.id ?? 0;
    }
  },
  "paginate.tickets_keyset_large": async ({ largePageSize, pages }) => {
    let cursor = 0;
    for (let page = 0; page < pages; page++) {
      const rows = await sql`select id, patron_id, event_id, zone, price_cents from tickets
                             where id > ${cursor} order by id limit ${largePageSize}`;
      cursor = rows.at(-1)?.id ?? 0;
    }
  },
  "search.fuzzy_patron": async ({ searchTerms }) => {
    for (const term of searchTerms) {
      await sql`select id, name, levenshtein(name, ${term}) as distance from patrons
                where levenshtein(name, ${term}) <= 3 order by distance, id limit 10`;
    }
  },
  "nplus1.events_tickets": async ({ eventIds }) => {
    const events = await sql`select * from events where id = any(${eventIds})`;
    for (const event of events) {
      await sql`select * from tickets where event_id = ${event.id}`;
    }
  },
  "eager.events_tickets": async ({ eventIds }) => {
    await sql`select e.id, e.title, t.id as ticket_id, t.zone, t.price_cents
              from events e left join tickets t on t.event_id = e.id
              where e.id = any(${eventIds})`;
  },
  "json.patron_tickets": async ({ patronIds }) => {
    for (const id of patronIds) {
      await sql`select p.id, p.name,
                  coalesce(json_agg(json_build_object('id', t.id, 'event_id', t.event_id, 'zone', t.zone, 'price_cents', t.price_cents))
                    filter (where t.id is not null), '[]') as tickets
                from patrons p left join tickets t on t.patron_id = p.id
                where p.id = ${id} group by p.id`;
    }
  },
  "fetch.tickets_export": async () => {
    await sql`select t.id, t.patron_id, t.event_id, e.title, t.zone, t.price_cents, t.status, t.created_at
              from tickets t join events e on e.id = t.event_id order by t.id`;
  },
  "join.patrons_tickets_events": async () => {
    await sql`select p.id as patron_id, p.name, t.id as ticket_id, t.price_cents, e.id as event_id, e.title
              from patrons p join tickets t on t.patron_id = p.id
              join events e on e.id = t.event_id`;
  },
  "write.insert_patrons": async (params) => {
    const rows = params.newPatrons(200);
    await sql`insert into patrons ${sql(rows)}`;
  },
  "write.upsert_patrons": async ({ syncPatrons }) => {
    for (const p of syncPatrons) {
      await sql`insert into patrons ${sql(p)} on conflict (email) do update set name = excluded.name`;
    }
  },
  "write.checkin_tickets": async ({ ticketIds }) => {
    for (const id of ticketIds) {
      await sql`update tickets set status = 'used' where id = ${id}`;
    }
  },
  "write.scan_entry": async ({ ticketIds }) => {
    for (const id of ticketIds) {
      const [{ allowed }] = await sql`select exists (select 1 from tickets where id = ${id} and status = 'valid') as allowed`;
      await sql`insert into access_scans ${sql({ ticket_id: id, allowed })}`;
    }
  },
  "tx.buy_ticket": async ({ purchases }) => {
    for (const p of purchases) {
      await sql.begin(async (tx) => {
        await tx`select sold, capacity from events where id = ${p.eventId} for update`;
        const [ticket] = await tx`insert into tickets ${tx({
          patron_id: p.patronId,
          event_id: p.eventId,
          zone: p.zone,
          price_cents: p.priceCents,
        })} returning id`;
        await tx`insert into payments ${tx({ ticket_id: ticket.id, amount_cents: p.priceCents, status: "captured" })}`;
        await tx`update events set sold = sold + 1 where id = ${p.eventId}`;
      });
    }
  },
  "concurrent.patron_lookups": async ({ patronIds }) => {
    await Promise.all(patronIds.map((id) => sql`select * from patrons where id = ${id}`));
  },
  "tx.rollback_purchase": async ({ purchases }) => {
    for (const p of purchases) {
      await sql
        .begin(async (tx) => {
          const [ticket] = await tx`insert into tickets ${tx({
            patron_id: p.patronId,
            event_id: p.eventId,
            zone: p.zone,
            price_cents: p.priceCents,
          })} returning id`;
          await tx`insert into payments ${tx({ ticket_id: ticket.id, amount_cents: p.priceCents, status: "captured" })}`;
          throw new Error("rollback");
        })
        .catch(() => {});
    }
  },
};

export default {
  name: "bun-sql",
  async setup(url) {
    sql = new SQL({ url, max: POOL_MAX });
  },
  async teardown() {
    await sql.close();
  },
  ops,
} satisfies Adapter;
