import pg from "pg";
import { POOL_MAX } from "../config";
import type { Adapter } from "../types";

let pool: pg.Pool;

export const withTransaction = async (pool: pg.Pool, fn: (client: pg.PoolClient) => Promise<void>) => {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await fn(client);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
};

const ops: Adapter["ops"] = {
  "read.patron_by_id": async ({ patronIds }) => {
    for (const id of patronIds) await pool.query("select * from patrons where id = $1", [id]);
  },
  "read.events_list": async () => {
    await pool.query("select * from events order by starts_at limit 200");
  },
  "aggregate.revenue_per_event": async () => {
    await pool.query(
      `select e.id, e.title, count(t.id) as tickets, sum(t.price_cents) as revenue
       from events e join tickets t on t.event_id = e.id
       group by e.id, e.title order by revenue desc`,
    );
  },
  "aggregate.revenue_per_ticket": async () => {
    await pool.query(
      `select e.id, e.title, t.id as ticket_id, t.price_cents
       from events e join tickets t on t.event_id = e.id`,
    );
  },
  "aggregate.sales_by_day": async () => {
    await pool.query(
      `select date_trunc('day', t.created_at) as day, count(t.id) as tickets, sum(t.price_cents) as revenue
       from tickets t where t.status <> 'refunded'
       group by day order by day`,
    );
  },
  "paginate.tickets_keyset": async ({ pageSize, pages }) => {
    let cursor = 0;
    for (let page = 0; page < pages; page++) {
      const { rows } = await pool.query(
        "select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2",
        [cursor, pageSize],
      );
      cursor = rows.at(-1)?.id ?? 0;
    }
  },
  "paginate.tickets_keyset_large": async ({ largePageSize, pages }) => {
    let cursor = 0;
    for (let page = 0; page < pages; page++) {
      const { rows } = await pool.query(
        "select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2",
        [cursor, largePageSize],
      );
      cursor = rows.at(-1)?.id ?? 0;
    }
  },
  "search.fuzzy_patron": async ({ searchTerms }) => {
    for (const term of searchTerms) {
      await pool.query(
        `select id, name, levenshtein(name, $1) as distance from patrons
         where levenshtein(name, $1) <= 3 order by distance, id limit 10`,
        [term],
      );
    }
  },
  "nplus1.events_tickets": async ({ eventIds }) => {
    const { rows } = await pool.query("select * from events where id = any($1::int[])", [eventIds]);
    for (const event of rows) {
      await pool.query("select * from tickets where event_id = $1", [event.id]);
    }
  },
  "eager.events_tickets": async ({ eventIds }) => {
    await pool.query(
      `select e.id, e.title, t.id as ticket_id, t.zone, t.price_cents
       from events e left join tickets t on t.event_id = e.id
       where e.id = any($1::int[])`,
      [eventIds],
    );
  },
  "json.patron_tickets": async ({ patronIds }) => {
    for (const id of patronIds) {
      await pool.query(
        `select p.id, p.name,
                coalesce(json_agg(json_build_object('id', t.id, 'event_id', t.event_id, 'zone', t.zone, 'price_cents', t.price_cents))
                  filter (where t.id is not null), '[]') as tickets
         from patrons p left join tickets t on t.patron_id = p.id
         where p.id = $1 group by p.id`,
        [id],
      );
    }
  },
  "fetch.tickets_export": async () => {
    await pool.query(
      `select t.id, t.patron_id, t.event_id, e.title, t.zone, t.price_cents, t.status, t.created_at
       from tickets t join events e on e.id = t.event_id order by t.id`,
    );
  },
  "join.patrons_tickets_events": async () => {
    await pool.query(
      `select p.id as patron_id, p.name, t.id as ticket_id, t.price_cents, e.id as event_id, e.title
       from patrons p join tickets t on t.patron_id = p.id
       join events e on e.id = t.event_id`,
    );
  },
  "write.insert_patrons": async (params) => {
    const rows = params.newPatrons(200);
    await pool.query(
      `insert into patrons (name, email)
       select * from unnest($1::text[], $2::text[])`,
      [rows.map((r) => r.name), rows.map((r) => r.email)],
    );
  },
  "write.upsert_patrons": async ({ syncPatrons }) => {
    for (const p of syncPatrons) {
      await pool.query(
        `insert into patrons (name, email) values ($1, $2)
         on conflict (email) do update set name = excluded.name`,
        [p.name, p.email],
      );
    }
  },
  "write.checkin_tickets": async ({ ticketIds }) => {
    for (const id of ticketIds) {
      await pool.query("update tickets set status = 'used' where id = $1", [id]);
    }
  },
  "write.scan_entry": async ({ ticketIds }) => {
    for (const id of ticketIds) {
      const { rows } = await pool.query(
        "select exists (select 1 from tickets where id = $1 and status = 'valid') as allowed",
        [id],
      );
      await pool.query("insert into access_scans (ticket_id, allowed) values ($1, $2)", [id, rows[0].allowed]);
    }
  },
  "tx.buy_ticket": async ({ purchases }) => {
    for (const p of purchases) {
      await withTransaction(pool, async (client) => {
        await client.query("select sold, capacity from events where id = $1 for update", [p.eventId]);
        const { rows } = await client.query(
          "insert into tickets (patron_id, event_id, zone, price_cents) values ($1, $2, $3, $4) returning id",
          [p.patronId, p.eventId, p.zone, p.priceCents],
        );
        await client.query(
          "insert into payments (ticket_id, amount_cents, status) values ($1, $2, 'captured')",
          [rows[0].id, p.priceCents],
        );
        await client.query("update events set sold = sold + 1 where id = $1", [p.eventId]);
      });
    }
  },
  "concurrent.patron_lookups": async ({ patronIds }) => {
    await Promise.all(patronIds.map((id) => pool.query("select * from patrons where id = $1", [id])));
  },
  "tx.rollback_purchase": async ({ purchases }) => {
    for (const p of purchases) {
      await withTransaction(pool, async (client) => {
        const { rows } = await client.query(
          "insert into tickets (patron_id, event_id, zone, price_cents) values ($1, $2, $3, $4) returning id",
          [p.patronId, p.eventId, p.zone, p.priceCents],
        );
        await client.query(
          "insert into payments (ticket_id, amount_cents, status) values ($1, $2, 'captured')",
          [rows[0].id, p.priceCents],
        );
        throw new Error("rollback");
      }).catch(() => {});
    }
  },
};

const adapter: Adapter = {
  name: "pg",
  async setup(url) {
    pool = new pg.Pool({ connectionString: url, max: POOL_MAX });
  },
  async teardown() {
    await pool.end();
  },
  ops,
};

export default adapter;
