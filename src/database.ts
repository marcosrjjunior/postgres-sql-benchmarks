import pg from "pg";
import { PRICES_CENTS, SIZES, ZONES, FIRST_NAMES, LAST_NAMES } from "./config";

export function withDatabase(url: string, database: string) {
  const parsed = new URL(url);
  parsed.pathname = `/${database}`;
  return parsed.toString();
}

export async function createDatabase(adminUrl: string, database: string) {
  const admin = new pg.Client({ connectionString: adminUrl });
  await admin.connect();
  try {
    await admin.query(`drop database if exists "${database}" with (force)`);
    await admin.query(`create database "${database}"`);
  } finally {
    await admin.end();
  }
  return withDatabase(adminUrl, database);
}

export async function dropDatabase(adminUrl: string, database: string) {
  const admin = new pg.Client({ connectionString: adminUrl });
  await admin.connect();
  try {
    await admin.query(`drop database if exists "${database}" with (force)`);
  } finally {
    await admin.end();
  }
}

async function connect(url: string) {
  for (let attempt = 1; ; attempt++) {
    const client = new pg.Client({ connectionString: url });
    try {
      await client.connect();
      return client;
    } catch (error) {
      await client.end().catch(() => {});
      if (attempt >= 60) throw error;
      await Bun.sleep(500);
    }
  }
}

export async function prepareDatabase(url: string) {
  const client = await connect(url);
  try {
    await client.query(await Bun.file("sql/schema.sql").text());
    await seed(client);
  } finally {
    await client.end();
  }
}

async function seed(client: pg.Client) {
  await client.query("select setseed(0.42)");

  await client.query(
    `insert into patrons (name, email)
     select f[1 + floor(random() * cardinality(f))::int] || ' ' || l[1 + floor(random() * cardinality(l))::int],
            'patron' || g || '@example.com'
     from generate_series(1, $1::int) g,
          lateral (select $2::text[] as f, $3::text[] as l) n`,
    [SIZES.patrons, FIRST_NAMES, LAST_NAMES],
  );

  await client.query(
    `insert into events (title, starts_at, capacity)
     select 'Event ' || g, timestamptz '2026-01-01' + g * interval '1 day', 1000000
     from generate_series(1, $1::int) g`,
    [SIZES.events],
  );

  await client.query(
    `insert into tickets (patron_id, event_id, zone, price_cents, status, created_at)
     select 1 + floor(random() * $1::int)::int,
            1 + floor(random() * $2::int)::int,
            z[1 + floor(random() * cardinality(z))::int],
            p[1 + floor(random() * cardinality(p))::int],
            case when random() < 0.01 then 'refunded' when random() < 0.1 then 'used' else 'valid' end,
            timestamptz '2025-10-01' + random() * interval '60 days'
     from generate_series(1, $3::int) g,
          lateral (select $4::text[] as z, $5::int[] as p) n`,
    [SIZES.patrons, SIZES.events, SIZES.tickets, ZONES, PRICES_CENTS],
  );

  await client.query(
    `insert into payments (ticket_id, amount_cents, status, created_at)
     select id, price_cents, 'captured', created_at from tickets`,
  );

  await client.query(
    `update events e set sold = s.n
     from (select event_id, count(*)::int as n from tickets group by event_id) s
     where s.event_id = e.id`,
  );

  await client.query(
    `insert into access_scans (ticket_id, scanned_at, allowed)
     select 1 + floor(random() * $1::int)::int,
            timestamptz '2026-01-01' + random() * interval '300 days',
            random() < 0.9
     from generate_series(1, $2::int)`,
    [SIZES.tickets, SIZES.scans],
  );

  await client.query("analyze");
}

export async function serverVersion(url: string) {
  const client = await connect(url);
  try {
    const { rows } = await client.query("show server_version");
    return rows[0].server_version as string;
  } finally {
    await client.end();
  }
}
