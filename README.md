# PostgreSQL client and ORM benchmarks

Compares PostgreSQL clients and ORMs on a small ticketing schema (patrons, events, tickets, payments, access scans). Every adapter runs the same scenarios against its own fresh database, in its own process.

Runtime: [Bun](https://bun.sh). Timing: [mitata](https://github.com/evanwashere/mitata).

## Results

<!-- results:start -->

Run on 2026-11-23

- Machine: Apple M6 (darwin arm64)
- Bun: 1.4.5
- PostgreSQL: 18.4 (DBngin.app)
- Mode: external

### read.patron_by_id
50 primary-key lookups

```sql
select * from patrons where id = $1
```

| adapter | avg | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- |
| bun-sql | 807.6 µs | 793.4 µs | 1.72 ms | 1.00x |
| reylo-bun-sql | 909.5 µs | 917.7 µs | 1.98 ms | 1.13x |
| pg | 1.16 ms | 1.19 ms | 2.16 ms | 1.44x |
| drizzle-bun-sql | 1.24 ms | 1.22 ms | 2.76 ms | 1.54x |
| kysely-bun-sql | 1.34 ms | 1.38 ms | 2.53 ms | 1.66x |
| knex | 1.39 ms | 1.45 ms | 3.04 ms | 1.72x |
| kysely | 1.51 ms | 1.52 ms | 3.03 ms | 1.87x |
| reylo | 1.52 ms | 1.54 ms | 3.14 ms | 1.89x |
| drizzle | 1.54 ms | 1.60 ms | 2.89 ms | 1.90x |
| prisma | 1.80 ms | 1.85 ms | 3.59 ms | 2.23x |

### read.events_list
200 events ordered by start date

```sql
select * from events order by starts_at limit 200
```

| adapter | avg | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- |
| bun-sql | 60.3 µs | 60.7 µs | 67.7 µs | 1.00x |
| kysely-bun-sql | 71.2 µs | 72.0 µs | 128.5 µs | 1.18x |
| drizzle-bun-sql | 106.3 µs | 105.7 µs | 262.5 µs | 1.76x |
| reylo | 108.8 µs | 107.5 µs | 205.9 µs | 1.80x |
| pg | 120.3 µs | 119.8 µs | 208.0 µs | 2.00x |
| reylo-bun-sql | 120.5 µs | 120.3 µs | 211.8 µs | 2.00x |
| knex | 123.7 µs | 123.2 µs | 245.1 µs | 2.05x |
| drizzle | 127.3 µs | 127.0 µs | 232.7 µs | 2.11x |
| kysely | 127.8 µs | 127.7 µs | 232.8 µs | 2.12x |
| prisma | 158.7 µs | 157.1 µs | 312.0 µs | 2.63x |

### aggregate.revenue_per_event
join + GROUP BY over all tickets

```sql
select e.id, e.title, count(t.id) as tickets, sum(t.price_cents) as revenue
from events e join tickets t on t.event_id = e.id
group by e.id, e.title order by revenue desc
```

| adapter | avg | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- |
| bun-sql | 4.67 ms | 4.73 ms | 4.83 ms | 1.00x |
| pg | 4.70 ms | 4.79 ms | 4.89 ms | 1.01x |
| kysely | 4.87 ms | 4.98 ms | 5.11 ms | 1.04x |
| knex | 4.93 ms | 4.98 ms | 6.27 ms | 1.05x |
| reylo | 4.93 ms | 5.02 ms | 5.25 ms | 1.05x |
| reylo-bun-sql | 4.96 ms | 5.08 ms | 5.58 ms | 1.06x |
| prisma | 5.05 ms | 5.16 ms | 5.30 ms | 1.08x |
| kysely-bun-sql | 5.06 ms | 5.12 ms | 5.66 ms | 1.08x |
| drizzle-bun-sql | 5.06 ms | 5.16 ms | 5.32 ms | 1.08x |
| drizzle | 5.08 ms | 5.30 ms | 5.42 ms | 1.09x |

### paginate.tickets_keyset
20 keyset pages of 100 tickets

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- |
| bun-sql | 967.8 µs | 952.5 µs | 1.77 ms | 1.00x |
| kysely-bun-sql | 1.16 ms | 1.14 ms | 2.25 ms | 1.20x |
| pg | 1.24 ms | 1.23 ms | 2.22 ms | 1.28x |
| kysely | 1.33 ms | 1.35 ms | 1.90 ms | 1.38x |
| reylo | 1.34 ms | 1.34 ms | 1.89 ms | 1.38x |
| drizzle-bun-sql | 1.40 ms | 1.40 ms | 2.07 ms | 1.44x |
| knex | 1.49 ms | 1.52 ms | 2.39 ms | 1.54x |
| drizzle | 1.60 ms | 1.61 ms | 2.45 ms | 1.65x |
| reylo-bun-sql | 1.72 ms | 1.60 ms | 3.32 ms | 1.78x |
| prisma | 1.75 ms | 1.76 ms | 2.57 ms | 1.81x |

### search.fuzzy_patron
20 Levenshtein searches (fuzzystrmatch)

```sql
select id, name, levenshtein(name, $1) as distance from patrons
where levenshtein(name, $1) <= 3 order by distance, id limit 10
```

| adapter | avg | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- |
| bun-sql | 11.86 ms | 12.27 ms | 15.63 ms | 1.00x |
| pg | 11.95 ms | 12.51 ms | 12.61 ms | 1.01x |
| reylo-bun-sql | 12.21 ms | 12.76 ms | 13.31 ms | 1.03x |
| kysely-bun-sql | 12.53 ms | 13.11 ms | 14.04 ms | 1.06x |
| reylo | 12.55 ms | 13.26 ms | 13.48 ms | 1.06x |
| kysely | 12.71 ms | 13.24 ms | 17.21 ms | 1.07x |
| prisma | 12.77 ms | 13.68 ms | 14.22 ms | 1.08x |
| knex | 13.00 ms | 13.24 ms | 14.26 ms | 1.10x |
| drizzle | 13.08 ms | 14.08 ms | 14.64 ms | 1.10x |
| drizzle-bun-sql | 13.48 ms | 13.81 ms | 17.01 ms | 1.14x |

### nplus1.events_tickets
1 + 20 queries: events, then tickets per event

```sql
select * from events where id = any($1::int[]);
-- then, once per event:
select * from tickets where event_id = $1
```

| adapter | avg | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- |
| bun-sql | 2.13 ms | 2.06 ms | 5.46 ms | 1.00x |
| kysely-bun-sql | 2.44 ms | 2.66 ms | 3.66 ms | 1.14x |
| drizzle-bun-sql | 2.84 ms | 2.87 ms | 3.45 ms | 1.33x |
| pg | 3.58 ms | 3.63 ms | 4.46 ms | 1.68x |
| kysely | 3.65 ms | 3.72 ms | 4.52 ms | 1.71x |
| knex | 3.80 ms | 3.88 ms | 4.65 ms | 1.79x |
| reylo | 3.90 ms | 4.01 ms | 4.79 ms | 1.83x |
| drizzle | 4.62 ms | 4.74 ms | 5.33 ms | 2.17x |
| prisma | 5.08 ms | 5.14 ms | 6.49 ms | 2.39x |
| reylo-bun-sql | 6.44 ms | 7.01 ms | 8.74 ms | 3.02x |

### eager.events_tickets
1 query: 20 events joined with their tickets

```sql
select e.id, e.title, t.id as ticket_id, t.zone, t.price_cents
from events e left join tickets t on t.event_id = e.id
where e.id = any($1::int[])
```

| adapter | avg | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- |
| bun-sql | 1.69 ms | 1.69 ms | 1.91 ms | 1.00x |
| pg | 1.79 ms | 1.78 ms | 1.98 ms | 1.06x |
| kysely | 1.98 ms | 1.98 ms | 2.12 ms | 1.17x |
| kysely-bun-sql | 2.03 ms | 2.05 ms | 2.36 ms | 1.20x |
| knex | 2.14 ms | 2.13 ms | 4.44 ms | 1.26x |
| reylo | 2.57 ms | 3.10 ms | 3.32 ms | 1.52x |
| drizzle-bun-sql | 4.48 ms | 4.48 ms | 7.37 ms | 2.65x |
| drizzle | 4.74 ms | 4.85 ms | 6.89 ms | 2.80x |
| prisma | 5.11 ms | 5.66 ms | 8.18 ms | 3.02x |
| reylo-bun-sql | 5.47 ms | 5.75 ms | 8.10 ms | 3.23x |

### json.patron_tickets
50 patrons with tickets as a json_agg array

```sql
select p.id, p.name,
  coalesce(json_agg(json_build_object('id', t.id, 'event_id', t.event_id, 'zone', t.zone, 'price_cents', t.price_cents))
    filter (where t.id is not null), '[]') as tickets
from patrons p left join tickets t on t.patron_id = p.id
where p.id = $1 group by p.id
```

| adapter | avg | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- |
| bun-sql | 1.40 ms | 1.44 ms | 1.76 ms | 1.00x |
| reylo-bun-sql | 1.49 ms | 1.53 ms | 2.07 ms | 1.07x |
| kysely-bun-sql | 1.70 ms | 1.74 ms | 1.93 ms | 1.21x |
| pg | 2.58 ms | 2.60 ms | 2.75 ms | 1.84x |
| kysely | 2.67 ms | 2.71 ms | 3.01 ms | 1.91x |
| reylo | 2.68 ms | 2.71 ms | 3.30 ms | 1.92x |
| drizzle-bun-sql | 2.73 ms | 2.76 ms | 4.21 ms | 1.95x |
| knex | 3.08 ms | 3.17 ms | 3.96 ms | 2.20x |
| drizzle | 3.79 ms | 3.82 ms | 5.77 ms | 2.71x |
| prisma | 4.01 ms | 4.12 ms | 4.76 ms | 2.87x |

### write.insert_patrons
bulk insert of 200 patrons

```sql
insert into patrons (name, email) select * from unnest($1::text[], $2::text[])
```

| adapter | avg | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- |
| reylo | 949.8 µs | 1.07 ms | 1.50 ms | 1.00x |
| pg | 961.3 µs | 1.09 ms | 1.33 ms | 1.01x |
| bun-sql | 979.3 µs | 1.09 ms | 1.65 ms | 1.03x |
| reylo-bun-sql | 987.2 µs | 1.23 ms | 1.48 ms | 1.04x |
| knex | 1.02 ms | 1.14 ms | 1.47 ms | 1.08x |
| kysely-bun-sql | 1.08 ms | 1.36 ms | 2.03 ms | 1.13x |
| kysely | 1.18 ms | 1.57 ms | 2.04 ms | 1.24x |
| drizzle-bun-sql | 1.63 ms | 1.90 ms | 4.25 ms | 1.72x |
| drizzle | 1.82 ms | 2.10 ms | 4.44 ms | 1.92x |
| prisma | 3.98 ms | 5.72 ms | 9.02 ms | 4.19x |

### write.checkin_tickets
50 ticket status updates

```sql
update tickets set status = 'used' where id = $1
```

| adapter | avg | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- |
| reylo-bun-sql | 2.80 ms | 3.30 ms | 4.33 ms | 1.00x |
| kysely-bun-sql | 3.33 ms | 3.31 ms | 5.31 ms | 1.19x |
| drizzle-bun-sql | 3.39 ms | 3.56 ms | 6.38 ms | 1.21x |
| bun-sql | 3.40 ms | 3.49 ms | 4.64 ms | 1.21x |
| pg | 3.57 ms | 3.61 ms | 4.33 ms | 1.28x |
| reylo | 3.57 ms | 3.68 ms | 4.64 ms | 1.28x |
| kysely | 3.81 ms | 3.74 ms | 6.50 ms | 1.36x |
| knex | 3.89 ms | 4.02 ms | 4.77 ms | 1.39x |
| drizzle | 4.00 ms | 3.92 ms | 7.05 ms | 1.43x |
| prisma | 4.87 ms | 4.89 ms | 8.20 ms | 1.74x |

### write.scan_entry
50 entry checks + access_scans inserts

```sql
select exists (select 1 from tickets where id = $1 and status = 'valid') as allowed;
insert into access_scans (ticket_id, allowed) values ($1, $2)
```

| adapter | avg | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- |
| bun-sql | 4.15 ms | 4.18 ms | 4.37 ms | 1.00x |
| reylo-bun-sql | 4.23 ms | 4.41 ms | 4.98 ms | 1.02x |
| kysely-bun-sql | 4.51 ms | 4.56 ms | 4.77 ms | 1.09x |
| pg | 4.95 ms | 5.00 ms | 5.12 ms | 1.19x |
| reylo | 5.01 ms | 5.15 ms | 6.41 ms | 1.21x |
| drizzle-bun-sql | 5.01 ms | 5.19 ms | 5.35 ms | 1.21x |
| kysely | 5.18 ms | 5.32 ms | 5.60 ms | 1.25x |
| knex | 5.46 ms | 5.80 ms | 6.83 ms | 1.32x |
| drizzle | 5.88 ms | 6.00 ms | 6.18 ms | 1.42x |
| prisma | 6.77 ms | 7.06 ms | 8.88 ms | 1.63x |

### tx.buy_ticket
20 purchases: lock event, ticket, payment, bump sold

```sql
begin;
select sold, capacity from events where id = $1 for update;
insert into tickets (patron_id, event_id, zone, price_cents) values ($1, $2, $3, $4) returning id;
insert into payments (ticket_id, amount_cents, status) values ($1, $2, 'captured');
update events set sold = sold + 1 where id = $1;
commit;
```

| adapter | avg | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- |
| kysely-bun-sql | 3.60 ms | 3.73 ms | 4.23 ms | 1.00x |
| bun-sql | 3.69 ms | 3.74 ms | 3.89 ms | 1.03x |
| pg | 4.03 ms | 4.06 ms | 4.24 ms | 1.12x |
| drizzle-bun-sql | 4.08 ms | 4.16 ms | 4.70 ms | 1.13x |
| reylo | 4.08 ms | 4.15 ms | 4.38 ms | 1.13x |
| kysely | 4.34 ms | 4.36 ms | 4.67 ms | 1.21x |
| reylo-bun-sql | 4.37 ms | 4.74 ms | 6.48 ms | 1.22x |
| drizzle | 4.65 ms | 4.70 ms | 5.14 ms | 1.29x |
| knex | 4.69 ms | 4.80 ms | 6.19 ms | 1.30x |
| prisma | 6.53 ms | 6.77 ms | 8.15 ms | 1.81x |

### tx.rollback_purchase
20 purchases rolled back after the payment insert

```sql
begin;
insert into tickets (patron_id, event_id, zone, price_cents) values ($1, $2, $3, $4) returning id;
insert into payments (ticket_id, amount_cents, status) values ($1, $2, 'captured');
rollback;
```

| adapter | avg | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- |
| bun-sql | 1.72 ms | 1.74 ms | 1.94 ms | 1.00x |
| kysely-bun-sql | 1.80 ms | 1.82 ms | 2.05 ms | 1.04x |
| pg | 1.85 ms | 1.86 ms | 2.12 ms | 1.08x |
| reylo | 2.00 ms | 2.06 ms | 2.30 ms | 1.16x |
| kysely | 2.03 ms | 2.04 ms | 2.35 ms | 1.18x |
| drizzle-bun-sql | 2.03 ms | 2.06 ms | 2.58 ms | 1.18x |
| reylo-bun-sql | 2.19 ms | 2.40 ms | 3.51 ms | 1.27x |
| drizzle | 2.24 ms | 2.29 ms | 2.58 ms | 1.30x |
| knex | 2.41 ms | 2.46 ms | 3.58 ms | 1.40x |
| prisma | 3.08 ms | 3.12 ms | 3.58 ms | 1.79x |

### Overall
Geometric mean of each adapter's "vs fastest" ratio across all scenarios (1.00x would mean fastest in every one).

| adapter | overall vs fastest | avg rank | fastest in | scenarios |
| --- | --- | --- | --- | --- |
| bun-sql | 1.02x | 1.5 | 10 | 13/13 |
| kysely-bun-sql | 1.16x | 3.4 | 1 | 13/13 |
| pg | 1.27x | 3.2 | 0 | 13/13 |
| reylo | 1.36x | 5.2 | 1 | 13/13 |
| kysely | 1.39x | 5.7 | 0 | 13/13 |
| reylo-bun-sql | 1.39x | 5.3 | 1 | 13/13 |
| drizzle-bun-sql | 1.44x | 5.8 | 0 | 13/13 |
| knex | 1.44x | 6.9 | 0 | 13/13 |
| drizzle | 1.68x | 8.6 | 0 | 13/13 |
| prisma | 2.03x | 9.4 | 0 | 13/13 |

<!-- results:end -->

## Adapters

<!-- adapters:start -->

| Name | Library | Versions |
| --- | --- | --- |
| `pg` | node-postgres (`pg`) with a pool | `pg:8.23.1` |
| `bun-sql` | Bun's built-in `SQL` driver | `bun:1.4.5` |
| `kysely` | Kysely query builder, `jsonArrayFrom` helper for nested data | `kysely:0.29.9`, `pg:8.23.1` |
| `kysely-bun-sql` | Kysely on Bun's SQL driver, through `kysely-bun-sql` | `kysely:0.29.9`, `kysely-bun-sql:0.2.0`, `bun:1.4.5` |
| `reylo` | Reylo: SQL files imported as typed queries, run on `pg` (`src/adapters/reylo/*.sql`) | `reylo:0.8.2`, `pg:8.23.1` |
| `reylo-bun-sql` | Reylo's SQL files, run on Bun's SQL driver | `reylo:0.8.2`, `bun:1.4.5` |
| `drizzle` | Drizzle ORM on `pg`, with relational queries | `drizzle-orm:0.45.4`, `pg:8.23.1` |
| `drizzle-bun-sql` | Drizzle ORM on Bun's SQL driver, with relational queries | `drizzle-orm:0.45.4`, `bun:1.4.5` |
| `knex` | Knex query builder | `knex:3.3.0`, `pg:8.23.1` |
| `prisma` | Prisma with `@prisma/adapter-pg` | `@prisma/client:7.10.1`, `@prisma/adapter-pg:7.10.1`, `pg:8.23.1` |

<!-- adapters:end -->

## Setup

```bash
bun install
```

Prisma needs its client generated before the first run. The `bench` scripts do this automatically.

Reylo reads the schema from a live dev database, so `bun run typecheck` needs `DATABASE_URL` set to a database with the benchmark schema. Run the benchmark once first, which creates `bench_reylo`, then:

```bash
DATABASE_URL=postgres://postgres:secret@localhost:5432/bench_reylo bun run typecheck
```

## Running

Against an existing PostgreSQL server (creates one `bench_<adapter>` database per adapter, and needs the `fuzzystrmatch` extension available):

```bash
# .env
BENCH_ADMIN_URL=postgres://postgres:postgres@localhost:5432/postgres

bun run bench:external
```

Or, with Docker (one `postgres:19` container per adapter, override with `BENCH_IMAGE`):

```bash
bun run bench:docker
```

Run a subset with `--only`:

```bash
bun run src/bench.ts --external --only=pg,drizzle
```

Results are written to `results/<adapter>.json`, and the comparison tables to `results/report.md`. Each run also replaces the **Results** section of this README. The `results/` directory is git-ignored.

## Scenarios

Defined in `src/scenarios.ts`. Each adapter implements all of them in `src/adapters/<name>.ts`, using that library's idiomatic API.

Each result section below shows the scenario's reference SQL, as run by the `pg` and `bun-sql` adapters. Query builders and ORMs generate their own equivalent SQL, which can differ in column lists, quoting, or (for relations) query shape.

| Group | Scenario | Work per iteration |
| --- | --- | --- |
| Reads | `read.patron_by_id` | 50 primary-key lookups |
| Reads | `read.events_list` | 200 events ordered by start date |
| Aggregates | `aggregate.revenue_per_event` | join + GROUP BY over all tickets |
| Aggregates | `paginate.tickets_keyset` | 20 keyset pages of 100 tickets |
| Search | `search.fuzzy_patron` | 20 `levenshtein()` searches (`fuzzystrmatch`) |
| Relations | `nplus1.events_tickets` | 1 + 20 queries |
| Relations | `eager.events_tickets` | 1 query, 20 events joined with tickets |
| Relations | `json.patron_tickets` | 50 patrons with tickets as a `json_agg` array |
| Writes | `write.insert_patrons` | bulk insert of 200 patrons |
| Writes | `write.checkin_tickets` | 50 ticket status updates |
| Writes | `write.scan_entry` | 50 entry checks + `access_scans` inserts |
| Transactions | `tx.buy_ticket` | 20 purchases: lock event, insert ticket and payment, bump `sold` |
| Transactions | `tx.rollback_purchase` | 20 purchases rolled back after the payment insert |

## Data

- `sql/schema.sql`: DDL, including `create extension fuzzystrmatch`.
- `src/database.ts`: seeds the database deterministically (`setseed`), with 5,000 patrons, 200 events, 50,000 tickets, 300,000 scans.
- `src/params.ts`: deterministic ids and search terms used by the scenarios, so every adapter queries the same rows.

Write scenarios change the data during a run (new patrons, tickets, scans, checked-in statuses). Each adapter starts from a freshly seeded database.

## Notes on fairness

- Every adapter except `bun-sql` uses `pg` underneath. Kysely, Knex, and Prisma require it, so the `pg` group is the fairest comparison. `bun-sql` is a separate Bun-native baseline, not directly comparable to the others.
- Each library uses its own idiomatic approach, so some scenarios measure different work. For example, Prisma `include` issues separate queries internally, while `eager.events_tickets` is one join for the other libraries. Read the scenario results together with the adapter code.
- No adapter uses named prepared statements. Drizzle supports them through `.prepare()`, but most other `pg`-based libraries here (Kysely, Knex, Prisma, Reylo) have no equivalent, so Drizzle runs plain queries too.
- Bun's SQL driver prepares (saves and reuses) queries automatically, for every library that runs on it, so the `*-bun-sql` adapters all get this without asking. The exception is Reylo on Bun SQL: queries with no parameters (such as `read.events_list`) run through the simple query protocol, so Postgres parses and plans them on every call.
- Every adapter uses a connection pool of up to 10 connections.
- Scenarios run sequentially, one query at a time, over localhost. Network latency is small but not zero, so differences under about 10% are within noise.
- Everything runs over localhost. In production the database is usually 0.5–2 ms away, which makes the library's share of each request smaller, so real-world gaps between adapters are smaller than shown here.
- Results come from one run per machine. Compare runs from the same machine and database version only.

## Structure

```
sql/schema.sql            DDL
prisma.config.ts          Prisma 7 config
src/
  bench.ts                orchestrator: starts a database per adapter, spawns runners, writes report
  runner.ts               runs one adapter's scenarios in its own process
  database.ts             create databases, schema + seed
  docker.ts               Docker CLI helpers
  params.ts               deterministic inputs
  scenarios.ts            scenario list
  types.ts                Adapter, Params and result types
  report.ts               markdown comparison tables
  config.ts               sizes and connection defaults
  prisma/schema.prisma    Prisma models (client generation only)
  generated/              Prisma client output (git-ignored)
  adapters/               one file per library, all implementing Adapter
```
