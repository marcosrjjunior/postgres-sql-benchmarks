# PostgreSQL client and ORM benchmarks

Compares PostgreSQL clients, query builders, and ORMs on a small ticketing schema (patrons, events, tickets, payments, access scans). Every adapter runs the same scenarios against its own fresh database, in its own process.

Runtime: [Bun](https://bun.sh). Timing: [mitata](https://github.com/evanwashere/mitata).

## Adapters

<!-- adapters:start -->

| Name | Library | Versions |
| --- | --- | --- |
| `pg (pg)` | node-postgres (`pg`) with a pool | `pg:8.23.1` |
| `bun (bun-sql)` | Bun's built-in `SQL` driver | `bun:1.4.5` |
| `kysely (pg)` | Kysely query builder, `jsonArrayFrom` helper for nested data | `kysely:0.29.9`, `pg:8.23.1` |
| `kysely (bun-sql)` | Kysely on Bun's SQL driver, through `kysely-bun-sql` | `kysely:0.29.9`, `kysely-bun-sql:0.2.0`, `bun:1.4.5` |
| `reylo (pg)` | Reylo: SQL files imported as typed queries, run on `pg` (`src/adapters/reylo/*.sql`) | `reylo:0.8.3`, `pg:8.23.1` |
| `reylo (bun-sql)` | Reylo's SQL files, run on Bun's SQL driver | `reylo:0.8.3`, `bun:1.4.5` |
| `drizzle (pg)` | Drizzle ORM on `pg`, with relational queries | `drizzle-orm:0.45.4`, `pg:8.23.1` |
| `drizzle (bun-sql)` | Drizzle ORM on Bun's SQL driver, with relational queries | `drizzle-orm:0.45.4`, `bun:1.4.5` |
| `knex (pg)` | Knex query builder | `knex:3.3.0`, `pg:8.23.1` |
| `prisma (pg)` | Prisma with `@prisma/adapter-pg` | `@prisma/client:7.10.1`, `@prisma/adapter-pg:7.10.1`, `pg:8.23.1` |

<!-- adapters:end -->

## Results

<!-- results:start -->

Run on 2026-11-25

- Machine: Apple M6 (darwin arm64)
- Bun: 1.4.5
- PostgreSQL: 18.4 (DBngin.app)
- Mode: external
- Passes: 3 (each adapter runs in a fresh database per pass; the table shows the median across passes, with the min–max range)

### read.patron_by_id
50 primary-key lookups

```sql
select * from patrons where id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 824.7 µs | 818.2 µs – 827.2 µs | 820.9 µs | 1.70 ms | 1.00x |
| reylo (bun-sql) | 886.3 µs | 883.4 µs – 924.2 µs | 895.6 µs | 1.83 ms | 1.07x |
| kysely (bun-sql) | 1.03 ms | 1.03 ms – 1.03 ms | 1.03 ms | 1.77 ms | 1.25x |
| drizzle (bun-sql) | 1.17 ms | 1.17 ms – 1.21 ms | 1.19 ms | 2.33 ms | 1.42x |
| pg (pg) | 1.21 ms | 1.20 ms – 1.22 ms | 1.22 ms | 2.30 ms | 1.46x |
| reylo (pg) | 1.32 ms | 1.32 ms – 1.37 ms | 1.36 ms | 2.76 ms | 1.60x |
| kysely (pg) | 1.34 ms | 1.34 ms – 1.34 ms | 1.37 ms | 2.74 ms | 1.63x |
| knex (pg) | 1.46 ms | 1.44 ms – 1.51 ms | 1.52 ms | 3.08 ms | 1.77x |
| drizzle (pg) | 1.55 ms | 1.55 ms – 1.56 ms | 1.61 ms | 3.01 ms | 1.88x |
| prisma (pg) | 1.96 ms | 1.87 ms – 2.19 ms | 2.09 ms | 3.50 ms | 2.38x |

### read.events_list
200 events ordered by start date

```sql
select * from events order by starts_at limit 200
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 61.4 µs | 61.2 µs – 61.9 µs | 61.8 µs | 74.6 µs | 1.00x |
| kysely (bun-sql) | 67.5 µs | 67.3 µs – 67.6 µs | 67.6 µs | 87.4 µs | 1.10x |
| drizzle (bun-sql) | 93.8 µs | 93.2 µs – 96.9 µs | 93.0 µs | 174.5 µs | 1.53x |
| reylo (pg) | 106.1 µs | 105.2 µs – 107.7 µs | 105.3 µs | 180.3 µs | 1.73x |
| pg (pg) | 117.0 µs | 116.7 µs – 121.7 µs | 116.6 µs | 211.2 µs | 1.91x |
| reylo (bun-sql) | 121.9 µs | 120.6 µs – 121.9 µs | 121.8 µs | 226.8 µs | 1.99x |
| kysely (pg) | 123.0 µs | 122.9 µs – 123.3 µs | 122.8 µs | 220.0 µs | 2.00x |
| knex (pg) | 124.6 µs | 124.0 µs – 130.3 µs | 124.3 µs | 237.8 µs | 2.03x |
| drizzle (pg) | 128.2 µs | 127.0 µs – 130.7 µs | 127.5 µs | 240.2 µs | 2.09x |
| prisma (pg) | 159.3 µs | 159.1 µs – 162.2 µs | 158.5 µs | 314.2 µs | 2.60x |

### aggregate.revenue_per_event
join + GROUP BY over all tickets

```sql
select e.id, e.title, count(t.id) as tickets, sum(t.price_cents) as revenue
from events e join tickets t on t.event_id = e.id
group by e.id, e.title order by revenue desc
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 4.78 ms | 4.77 ms – 4.80 ms | 4.85 ms | 4.94 ms | 1.00x |
| pg (pg) | 4.84 ms | 4.80 ms – 4.85 ms | 4.92 ms | 4.99 ms | 1.01x |
| kysely (bun-sql) | 4.90 ms | 4.88 ms – 4.93 ms | 4.98 ms | 5.11 ms | 1.03x |
| reylo (pg) | 4.92 ms | 4.90 ms – 5.01 ms | 4.99 ms | 5.27 ms | 1.03x |
| kysely (pg) | 4.92 ms | 4.90 ms – 4.93 ms | 5.02 ms | 5.15 ms | 1.03x |
| knex (pg) | 4.94 ms | 4.92 ms – 5.12 ms | 5.03 ms | 5.17 ms | 1.03x |
| reylo (bun-sql) | 4.96 ms | 4.93 ms – 5.10 ms | 5.09 ms | 5.18 ms | 1.04x |
| prisma (pg) | 5.11 ms | 5.03 ms – 5.12 ms | 5.23 ms | 5.39 ms | 1.07x |
| drizzle (pg) | 5.13 ms | 5.09 ms – 5.18 ms | 5.37 ms | 5.50 ms | 1.07x |
| drizzle (bun-sql) | 5.13 ms | 5.11 ms – 5.13 ms | 5.34 ms | 5.46 ms | 1.07x |

### aggregate.revenue_per_ticket
join with every ticket returned as its own row (no GROUP BY, ~50k rows)

```sql
select e.id, e.title, t.id as ticket_id, t.price_cents
from events e join tickets t on t.event_id = e.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 7.18 ms | 7.18 ms – 7.52 ms | 7.31 ms | 7.64 ms | 1.00x |
| kysely (bun-sql) | 7.71 ms | 7.68 ms – 7.94 ms | 7.81 ms | 8.29 ms | 1.07x |
| kysely (pg) | 9.64 ms | 9.53 ms – 10.07 ms | 10.17 ms | 10.72 ms | 1.34x |
| knex (pg) | 9.79 ms | 9.60 ms – 9.83 ms | 10.29 ms | 10.81 ms | 1.36x |
| pg (pg) | 9.80 ms | 9.77 ms – 9.89 ms | 10.31 ms | 10.65 ms | 1.36x |
| reylo (pg) | 10.42 ms | 10.32 ms – 10.78 ms | 10.90 ms | 11.53 ms | 1.45x |
| prisma (pg) | 11.30 ms | 11.06 ms – 11.62 ms | 11.83 ms | 12.87 ms | 1.57x |
| drizzle (bun-sql) | 11.73 ms | 11.45 ms – 11.92 ms | 12.03 ms | 12.63 ms | 1.63x |
| reylo (bun-sql) | 14.22 ms | 13.47 ms – 14.47 ms | 14.73 ms | 15.22 ms | 1.98x |
| drizzle (pg) | 14.38 ms | 14.13 ms – 14.44 ms | 14.86 ms | 15.55 ms | 2.00x |

### aggregate.sales_by_day
tickets and revenue per day, excluding refunds

```sql
select date_trunc('day', t.created_at) as day, count(t.id) as tickets, sum(t.price_cents) as revenue
from tickets t where t.status <> 'refunded'
group by day order by day
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 7.45 ms | 7.45 ms – 7.65 ms | 7.47 ms | 7.55 ms | 1.00x |
| pg (pg) | 7.54 ms | 7.51 ms – 7.70 ms | 7.64 ms | 7.72 ms | 1.01x (tie) |
| reylo (bun-sql) | 7.60 ms | 7.55 ms – 7.62 ms | 7.64 ms | 7.73 ms | 1.02x (tie) |
| reylo (pg) | 7.63 ms | 7.46 ms – 7.87 ms | 7.67 ms | 7.75 ms | 1.02x (tie) |
| prisma (pg) | 7.68 ms | 7.66 ms – 7.69 ms | 7.70 ms | 7.93 ms | 1.03x |
| kysely (pg) | 7.69 ms | 7.63 ms – 7.69 ms | 7.75 ms | 7.86 ms | 1.03x (tie) |
| knex (pg) | 7.74 ms | 7.74 ms – 7.79 ms | 7.87 ms | 8.01 ms | 1.04x |
| drizzle (bun-sql) | 7.75 ms | 7.66 ms – 7.86 ms | 7.82 ms | 7.90 ms | 1.04x |
| drizzle (pg) | 7.76 ms | 7.63 ms – 7.77 ms | 7.81 ms | 8.01 ms | 1.04x (tie) |
| kysely (bun-sql) | 7.76 ms | 7.75 ms – 7.86 ms | 7.90 ms | 8.14 ms | 1.04x |

### paginate.tickets_keyset
20 keyset pages of 100 tickets

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 981.6 µs | 965.6 µs – 991.1 µs | 972.8 µs | 1.75 ms | 1.00x |
| kysely (bun-sql) | 1.14 ms | 1.12 ms – 1.15 ms | 1.15 ms | 1.78 ms | 1.16x |
| pg (pg) | 1.37 ms | 1.31 ms – 1.37 ms | 1.35 ms | 1.96 ms | 1.40x |
| drizzle (bun-sql) | 1.39 ms | 1.38 ms – 1.41 ms | 1.40 ms | 2.27 ms | 1.42x |
| kysely (pg) | 1.40 ms | 1.40 ms – 1.42 ms | 1.40 ms | 2.06 ms | 1.43x |
| reylo (pg) | 1.44 ms | 1.40 ms – 1.58 ms | 1.43 ms | 2.16 ms | 1.46x |
| knex (pg) | 1.47 ms | 1.44 ms – 1.48 ms | 1.48 ms | 2.14 ms | 1.50x |
| drizzle (pg) | 1.69 ms | 1.69 ms – 1.76 ms | 1.70 ms | 2.57 ms | 1.73x |
| reylo (bun-sql) | 1.70 ms | 1.69 ms – 1.71 ms | 1.54 ms | 3.02 ms | 1.74x |
| prisma (pg) | 1.87 ms | 1.86 ms – 1.88 ms | 1.86 ms | 2.62 ms | 1.90x |

### paginate.tickets_keyset_large
20 keyset pages of 1,000 tickets (20k rows)

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 3.89 ms | 3.88 ms – 3.90 ms | 3.93 ms | 4.06 ms | 1.00x |
| kysely (bun-sql) | 4.22 ms | 4.10 ms – 4.28 ms | 4.25 ms | 4.66 ms | 1.09x |
| pg (pg) | 5.77 ms | 5.75 ms – 5.84 ms | 5.87 ms | 6.01 ms | 1.48x |
| kysely (pg) | 5.86 ms | 5.82 ms – 5.93 ms | 5.96 ms | 6.15 ms | 1.51x |
| knex (pg) | 6.03 ms | 5.98 ms – 6.56 ms | 6.15 ms | 6.33 ms | 1.55x |
| drizzle (bun-sql) | 6.03 ms | 5.95 ms – 6.11 ms | 6.05 ms | 6.92 ms | 1.55x |
| reylo (pg) | 6.11 ms | 6.09 ms – 6.22 ms | 6.21 ms | 6.32 ms | 1.57x |
| drizzle (pg) | 7.62 ms | 7.58 ms – 7.62 ms | 7.72 ms | 7.92 ms | 1.96x |
| prisma (pg) | 9.40 ms | 9.35 ms – 9.46 ms | 9.31 ms | 11.90 ms | 2.41x |
| reylo (bun-sql) | 12.93 ms | 12.49 ms – 13.01 ms | 14.45 ms | 20.97 ms | 3.32x |

### search.fuzzy_patron
20 Levenshtein searches (fuzzystrmatch)

```sql
select id, name, levenshtein(name, $1) as distance from patrons
where levenshtein(name, $1) <= 3 order by distance, id limit 10
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 12.02 ms | 11.65 ms – 12.06 ms | 12.52 ms | 12.71 ms | 1.00x |
| pg (pg) | 12.16 ms | 12.11 ms – 12.25 ms | 12.88 ms | 13.05 ms | 1.01x |
| reylo (pg) | 12.47 ms | 12.27 ms – 12.48 ms | 13.33 ms | 13.42 ms | 1.04x |
| kysely (bun-sql) | 12.52 ms | 12.48 ms – 12.58 ms | 13.43 ms | 13.61 ms | 1.04x |
| kysely (pg) | 12.61 ms | 12.48 ms – 12.64 ms | 13.55 ms | 13.71 ms | 1.05x |
| knex (pg) | 12.62 ms | 12.48 ms – 12.66 ms | 13.69 ms | 13.83 ms | 1.05x |
| drizzle (bun-sql) | 12.84 ms | 12.80 ms – 12.88 ms | 14.05 ms | 14.29 ms | 1.07x |
| prisma (pg) | 12.85 ms | 12.80 ms – 12.91 ms | 13.61 ms | 13.93 ms | 1.07x |
| reylo (bun-sql) | 12.99 ms | 12.80 ms – 13.05 ms | 13.19 ms | 14.27 ms | 1.08x |
| drizzle (pg) | 13.13 ms | 13.09 ms – 13.28 ms | 14.39 ms | 14.56 ms | 1.09x |

### fetch.tickets_export
all ~50k tickets joined with their event title, in one query

```sql
select t.id, t.patron_id, t.event_id, e.title, t.zone, t.price_cents, t.status, t.created_at
from tickets t join events e on e.id = t.event_id order by t.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 13.40 ms | 13.37 ms – 13.52 ms | 13.59 ms | 14.02 ms | 1.00x |
| kysely (bun-sql) | 17.01 ms | 17.00 ms – 17.13 ms | 17.19 ms | 17.59 ms | 1.27x |
| reylo (pg) | 23.88 ms | 23.20 ms – 23.91 ms | 24.39 ms | 24.87 ms | 1.78x |
| drizzle (bun-sql) | 25.88 ms | 25.21 ms – 25.89 ms | 26.17 ms | 26.69 ms | 1.93x |
| pg (pg) | 27.60 ms | 27.51 ms – 28.18 ms | 28.31 ms | 28.64 ms | 2.06x |
| kysely (pg) | 27.99 ms | 27.66 ms – 28.40 ms | 28.56 ms | 28.99 ms | 2.09x |
| knex (pg) | 28.30 ms | 27.78 ms – 28.45 ms | 28.81 ms | 29.21 ms | 2.11x |
| drizzle (pg) | 31.97 ms | 31.29 ms – 32.01 ms | 32.66 ms | 33.28 ms | 2.39x |
| reylo (bun-sql) | 34.47 ms | 34.42 ms – 36.20 ms | 35.05 ms | 35.90 ms | 2.57x |
| prisma (pg) | 70.81 ms | 70.78 ms – 71.18 ms | 73.75 ms | 74.97 ms | 5.29x |

### nplus1.events_tickets
1 + 20 queries: events, then tickets per event

```sql
select * from events where id = any($1::int[]);
-- then, once per event:
select * from tickets where event_id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 1.85 ms | 1.85 ms – 1.91 ms | 1.87 ms | 2.00 ms | 1.00x |
| kysely (bun-sql) | 1.97 ms | 1.96 ms – 1.97 ms | 1.98 ms | 2.25 ms | 1.07x |
| drizzle (bun-sql) | 2.73 ms | 2.72 ms – 2.91 ms | 2.80 ms | 3.08 ms | 1.48x |
| reylo (pg) | 3.41 ms | 3.30 ms – 3.78 ms | 3.50 ms | 3.81 ms | 1.85x |
| pg (pg) | 3.56 ms | 3.54 ms – 3.61 ms | 3.64 ms | 3.79 ms | 1.93x |
| kysely (pg) | 3.68 ms | 3.65 ms – 4.03 ms | 3.78 ms | 4.13 ms | 1.99x |
| knex (pg) | 3.74 ms | 3.72 ms – 3.87 ms | 3.84 ms | 4.31 ms | 2.02x |
| drizzle (pg) | 3.96 ms | 3.96 ms – 4.12 ms | 4.09 ms | 4.40 ms | 2.14x |
| prisma (pg) | 5.10 ms | 5.05 ms – 5.24 ms | 5.25 ms | 5.66 ms | 2.76x |
| reylo (bun-sql) | 6.04 ms | 5.94 ms – 6.06 ms | 6.32 ms | 8.15 ms | 3.27x |

### eager.events_tickets
1 query: 20 events joined with their tickets

```sql
select e.id, e.title, t.id as ticket_id, t.zone, t.price_cents
from events e left join tickets t on t.event_id = e.id
where e.id = any($1::int[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 1.71 ms | 1.69 ms – 1.86 ms | 1.72 ms | 1.98 ms | 1.00x |
| pg (pg) | 1.79 ms | 1.78 ms – 1.88 ms | 1.81 ms | 2.02 ms | 1.05x (tie) |
| reylo (pg) | 1.89 ms | 1.83 ms – 1.94 ms | 1.91 ms | 2.29 ms | 1.10x (tie) |
| knex (pg) | 1.91 ms | 1.89 ms – 2.07 ms | 1.94 ms | 2.18 ms | 1.12x |
| kysely (bun-sql) | 1.95 ms | 1.94 ms – 1.95 ms | 1.96 ms | 2.12 ms | 1.14x |
| kysely (pg) | 1.98 ms | 1.98 ms – 2.02 ms | 1.99 ms | 2.15 ms | 1.16x |
| drizzle (pg) | 4.45 ms | 4.41 ms – 4.62 ms | 4.52 ms | 6.60 ms | 2.60x |
| drizzle (bun-sql) | 4.50 ms | 4.47 ms – 4.51 ms | 4.51 ms | 7.02 ms | 2.63x |
| reylo (bun-sql) | 4.93 ms | 4.56 ms – 5.58 ms | 5.56 ms | 7.85 ms | 2.88x |
| prisma (pg) | 5.28 ms | 5.21 ms – 5.57 ms | 6.14 ms | 7.92 ms | 3.08x |

### json.patron_tickets
50 patrons with tickets as a json_agg array

```sql
select p.id, p.name,
  coalesce(json_agg(json_build_object('id', t.id, 'event_id', t.event_id, 'zone', t.zone, 'price_cents', t.price_cents))
    filter (where t.id is not null), '[]') as tickets
from patrons p left join tickets t on t.patron_id = p.id
where p.id = $1 group by p.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 1.38 ms | 1.36 ms – 1.41 ms | 1.41 ms | 1.54 ms | 1.00x |
| reylo (bun-sql) | 1.44 ms | 1.44 ms – 1.48 ms | 1.47 ms | 1.66 ms | 1.04x |
| kysely (bun-sql) | 1.66 ms | 1.65 ms – 1.75 ms | 1.69 ms | 1.99 ms | 1.20x |
| pg (pg) | 2.66 ms | 2.63 ms – 2.71 ms | 2.69 ms | 2.81 ms | 1.93x |
| drizzle (bun-sql) | 2.69 ms | 2.66 ms – 2.71 ms | 2.72 ms | 4.35 ms | 1.95x |
| reylo (pg) | 2.72 ms | 2.64 ms – 2.72 ms | 2.72 ms | 3.03 ms | 1.97x |
| kysely (pg) | 2.74 ms | 2.68 ms – 2.80 ms | 2.81 ms | 3.24 ms | 1.99x |
| knex (pg) | 3.20 ms | 2.91 ms – 3.26 ms | 3.32 ms | 4.49 ms | 2.32x |
| drizzle (pg) | 3.81 ms | 3.80 ms – 4.01 ms | 3.89 ms | 4.76 ms | 2.77x |
| prisma (pg) | 4.09 ms | 4.09 ms – 4.40 ms | 4.20 ms | 5.15 ms | 2.97x |

### write.insert_patrons
bulk insert of 200 patrons

```sql
insert into patrons (name, email) select * from unnest($1::text[], $2::text[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 841.7 µs | 835.4 µs – 842.7 µs | 991.4 µs | 1.11 ms | 1.00x |
| pg (pg) | 844.6 µs | 823.3 µs – 865.2 µs | 946.3 µs | 1.13 ms | 1.00x (tie) |
| reylo (pg) | 996.1 µs | 962.0 µs – 1.00 ms | 1.14 ms | 1.66 ms | 1.18x |
| reylo (bun-sql) | 1.01 ms | 974.0 µs – 1.01 ms | 1.31 ms | 1.69 ms | 1.20x |
| knex (pg) | 1.05 ms | 1.01 ms – 1.07 ms | 1.21 ms | 1.67 ms | 1.24x |
| kysely (bun-sql) | 1.09 ms | 1.09 ms – 1.09 ms | 1.45 ms | 2.04 ms | 1.30x |
| kysely (pg) | 1.14 ms | 1.12 ms – 1.14 ms | 1.30 ms | 2.09 ms | 1.35x |
| drizzle (bun-sql) | 1.50 ms | 1.50 ms – 1.52 ms | 1.40 ms | 4.24 ms | 1.78x |
| drizzle (pg) | 1.88 ms | 1.84 ms – 1.89 ms | 2.16 ms | 4.66 ms | 2.23x |
| prisma (pg) | 3.95 ms | 3.93 ms – 3.98 ms | 5.15 ms | 9.17 ms | 4.69x |

### write.checkin_tickets
50 ticket status updates

```sql
update tickets set status = 'used' where id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 3.31 ms | 3.18 ms – 3.33 ms | 3.33 ms | 3.70 ms | 1.00x |
| reylo (bun-sql) | 3.34 ms | 3.33 ms – 3.36 ms | 3.33 ms | 4.25 ms | 1.01x |
| kysely (bun-sql) | 3.56 ms | 3.48 ms – 3.58 ms | 3.52 ms | 5.70 ms | 1.08x |
| pg (pg) | 3.65 ms | 3.17 ms – 3.67 ms | 3.68 ms | 4.09 ms | 1.10x (tie) |
| drizzle (bun-sql) | 3.66 ms | 3.55 ms – 3.68 ms | 3.60 ms | 5.85 ms | 1.11x |
| kysely (pg) | 3.72 ms | 3.58 ms – 3.83 ms | 3.76 ms | 5.67 ms | 1.13x |
| reylo (pg) | 3.80 ms | 3.73 ms – 3.81 ms | 3.90 ms | 4.85 ms | 1.15x |
| knex (pg) | 3.87 ms | 3.71 ms – 4.06 ms | 3.96 ms | 5.08 ms | 1.17x |
| drizzle (pg) | 4.14 ms | 4.01 ms – 4.16 ms | 4.04 ms | 6.83 ms | 1.25x |
| prisma (pg) | 4.99 ms | 4.98 ms – 5.07 ms | 4.93 ms | 7.78 ms | 1.51x |

### write.scan_entry
50 entry checks + access_scans inserts

```sql
select exists (select 1 from tickets where id = $1 and status = 'valid') as allowed;
insert into access_scans (ticket_id, allowed) values ($1, $2)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 4.13 ms | 3.98 ms – 4.27 ms | 4.20 ms | 4.39 ms | 1.00x |
| reylo (bun-sql) | 4.39 ms | 4.38 ms – 4.45 ms | 4.43 ms | 4.56 ms | 1.06x |
| kysely (bun-sql) | 4.78 ms | 4.71 ms – 4.79 ms | 4.82 ms | 5.07 ms | 1.16x |
| drizzle (bun-sql) | 5.02 ms | 4.96 ms – 5.03 ms | 5.06 ms | 5.28 ms | 1.22x |
| pg (pg) | 5.12 ms | 4.83 ms – 5.15 ms | 5.14 ms | 5.27 ms | 1.24x |
| kysely (pg) | 5.23 ms | 5.00 ms – 5.41 ms | 5.27 ms | 5.63 ms | 1.27x |
| reylo (pg) | 5.27 ms | 5.11 ms – 5.33 ms | 5.30 ms | 5.54 ms | 1.28x |
| knex (pg) | 5.44 ms | 5.27 ms – 5.75 ms | 5.46 ms | 7.76 ms | 1.32x |
| drizzle (pg) | 5.84 ms | 5.83 ms – 5.87 ms | 5.92 ms | 6.16 ms | 1.41x |
| prisma (pg) | 6.57 ms | 6.54 ms – 6.64 ms | 6.68 ms | 7.03 ms | 1.59x |

### write.upsert_patrons
20 single-row upserts on existing emails (insert ... on conflict do update)

```sql
insert into patrons (name, email) values ($1, $2)
on conflict (email) do update set name = excluded.name
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 1.33 ms | 1.13 ms – 1.34 ms | 1.36 ms | 1.42 ms | 1.00x |
| reylo (bun-sql) | 1.34 ms | 1.30 ms – 1.36 ms | 1.35 ms | 1.47 ms | 1.00x (tie) |
| kysely (bun-sql) | 1.45 ms | 1.42 ms – 1.47 ms | 1.47 ms | 1.68 ms | 1.09x |
| drizzle (bun-sql) | 1.45 ms | 1.43 ms – 1.46 ms | 1.47 ms | 1.60 ms | 1.09x |
| pg (pg) | 1.46 ms | 1.34 ms – 1.47 ms | 1.48 ms | 1.56 ms | 1.10x |
| reylo (pg) | 1.50 ms | 1.48 ms – 1.54 ms | 1.52 ms | 1.64 ms | 1.13x |
| knex (pg) | 1.53 ms | 1.47 ms – 1.58 ms | 1.55 ms | 1.77 ms | 1.15x |
| kysely (pg) | 1.55 ms | 1.53 ms – 1.57 ms | 1.58 ms | 1.75 ms | 1.17x |
| drizzle (pg) | 1.64 ms | 1.58 ms – 1.66 ms | 1.66 ms | 1.81 ms | 1.23x |
| prisma (pg) | 1.83 ms | 1.79 ms – 1.83 ms | 1.89 ms | 2.14 ms | 1.37x |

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

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 3.57 ms | 3.52 ms – 3.64 ms | 3.60 ms | 3.77 ms | 1.00x |
| reylo (bun-sql) | 3.68 ms | 3.65 ms – 3.74 ms | 3.71 ms | 3.98 ms | 1.03x |
| kysely (bun-sql) | 3.74 ms | 3.73 ms – 3.75 ms | 3.80 ms | 4.17 ms | 1.05x |
| drizzle (bun-sql) | 4.06 ms | 3.95 ms – 4.22 ms | 4.29 ms | 5.08 ms | 1.14x |
| pg (pg) | 4.08 ms | 3.86 ms – 4.09 ms | 4.09 ms | 4.24 ms | 1.14x |
| reylo (pg) | 4.21 ms | 4.17 ms – 4.23 ms | 4.26 ms | 4.53 ms | 1.18x |
| kysely (pg) | 4.30 ms | 4.29 ms – 4.41 ms | 4.40 ms | 4.80 ms | 1.20x |
| drizzle (pg) | 4.61 ms | 4.60 ms – 4.66 ms | 4.69 ms | 5.03 ms | 1.29x |
| knex (pg) | 4.92 ms | 4.69 ms – 5.41 ms | 4.98 ms | 6.15 ms | 1.38x |
| prisma (pg) | 6.08 ms | 6.01 ms – 6.09 ms | 6.21 ms | 6.72 ms | 1.70x |

### tx.rollback_purchase
20 purchases rolled back after the payment insert

```sql
begin;
insert into tickets (patron_id, event_id, zone, price_cents) values ($1, $2, $3, $4) returning id;
insert into payments (ticket_id, amount_cents, status) values ($1, $2, 'captured');
rollback;
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 1.72 ms | 1.71 ms – 1.80 ms | 1.77 ms | 2.02 ms | 1.00x |
| reylo (bun-sql) | 1.81 ms | 1.75 ms – 1.89 ms | 1.88 ms | 2.14 ms | 1.05x (tie) |
| kysely (bun-sql) | 1.84 ms | 1.84 ms – 1.84 ms | 1.88 ms | 2.12 ms | 1.07x |
| pg (pg) | 1.88 ms | 1.87 ms – 1.88 ms | 1.90 ms | 2.09 ms | 1.09x |
| drizzle (bun-sql) | 1.92 ms | 1.90 ms – 2.02 ms | 1.96 ms | 2.15 ms | 1.12x |
| reylo (pg) | 1.99 ms | 1.98 ms – 2.08 ms | 2.02 ms | 2.28 ms | 1.16x |
| kysely (pg) | 2.08 ms | 2.07 ms – 2.12 ms | 2.11 ms | 2.46 ms | 1.21x |
| drizzle (pg) | 2.28 ms | 2.27 ms – 2.37 ms | 2.32 ms | 2.57 ms | 1.33x |
| knex (pg) | 2.40 ms | 2.33 ms – 2.65 ms | 2.45 ms | 2.92 ms | 1.40x |
| prisma (pg) | 3.09 ms | 3.04 ms – 3.17 ms | 3.10 ms | 3.60 ms | 1.80x |

### concurrent.patron_lookups
50 primary-key lookups issued at once, queued on a pool of 10

```sql
select * from patrons where id = $1 (50 in parallel)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| prisma (pg) | 231.1 µs | 230.9 µs – 238.5 µs | 230.3 µs | 643.5 µs | 1.00x |
| bun (bun-sql) | 231.7 µs | 230.8 µs – 233.4 µs | 245.2 µs | 274.6 µs | 1.00x (tie) |
| reylo (bun-sql) | 290.3 µs | 289.9 µs – 292.2 µs | 295.6 µs | 521.7 µs | 1.26x |
| pg (pg) | 400.3 µs | 400.2 µs – 400.4 µs | 403.2 µs | 687.5 µs | 1.73x |
| kysely (bun-sql) | 447.9 µs | 446.4 µs – 449.9 µs | 450.0 µs | 721.7 µs | 1.94x |
| reylo (pg) | 454.8 µs | 454.7 µs – 458.7 µs | 455.4 µs | 796.2 µs | 1.97x |
| kysely (pg) | 487.8 µs | 484.7 µs – 490.4 µs | 482.1 µs | 859.5 µs | 2.11x |
| drizzle (bun-sql) | 492.6 µs | 492.1 µs – 497.7 µs | 499.3 µs | 732.5 µs | 2.13x |
| knex (pg) | 539.6 µs | 539.3 µs – 547.4 µs | 533.0 µs | 957.2 µs | 2.33x |
| drizzle (pg) | 697.5 µs | 691.2 µs – 704.0 µs | 700.6 µs | 1.08 ms | 3.02x |

### Overall
Average finishing position across all scenarios, ordered by each scenario's median time (1.0 would mean first in every one).

| adapter | avg position | scenarios |
| --- | --- | --- |
| bun (bun-sql) | 1.1 | 19/19 |
| kysely (bun-sql) | 3.5 | 19/19 |
| pg (pg) | 3.8 | 19/19 |
| reylo (pg) | 5.1 | 19/19 |
| reylo (bun-sql) | 5.4 | 19/19 |
| drizzle (bun-sql) | 5.7 | 19/19 |
| kysely (pg) | 6.1 | 19/19 |
| knex (pg) | 6.9 | 19/19 |
| drizzle (pg) | 8.7 | 19/19 |
| prisma (pg) | 8.8 | 19/19 |

### Head-to-Head Win Rate
Each adapter is compared with every other adapter in every scenario. A matchup is a win when the adapter's median is lower; when the min–max ranges overlap, it counts as half a win. The rate is wins divided by matchups.

| adapter | wins | matchups | win rate |
| --- | --- | --- | --- |
| bun (bun-sql) | 165 | 171 | 96.5% |
| kysely (bun-sql) | 122.5 | 171 | 71.6% |
| pg (pg) | 117 | 171 | 68.4% |
| reylo (pg) | 89.5 | 171 | 52.3% |
| reylo (bun-sql) | 89 | 171 | 52.0% |
| drizzle (bun-sql) | 81 | 171 | 47.4% |
| kysely (pg) | 80 | 171 | 46.8% |
| knex (pg) | 60.5 | 171 | 35.4% |
| drizzle (pg) | 28.5 | 171 | 16.7% |
| prisma (pg) | 22 | 171 | 12.9% |

### Position Points
Each scenario awards points by finishing position: 10 points for 1st, 9 for 2nd, down to 1 for last. The total is summed across all 19 scenarios.

| adapter | points | max |
| --- | --- | --- |
| bun (bun-sql) | 189 | 190 |
| kysely (bun-sql) | 143 | 190 |
| pg (pg) | 137 | 190 |
| reylo (pg) | 112 | 190 |
| reylo (bun-sql) | 107 | 190 |
| drizzle (bun-sql) | 101 | 190 |
| kysely (pg) | 94 | 190 |
| knex (pg) | 77 | 190 |
| drizzle (pg) | 43 | 190 |
| prisma (pg) | 42 | 190 |

<!-- results:end -->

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

In external mode, each adapter's `bench_<adapter>` database is dropped after its run. Pass `--keep-databases` to leave them in place for inspection:

```bash
bun run src/bench.ts --external --keep-databases
```

Each run makes `--passes=N` full passes (default 3). A pass runs every adapter once, each against a freshly seeded database, and the tables report the median across passes with the min–max range. Passes are run one after another, so the adapters' order repeats within each pass.

```bash
bun run src/bench.ts --external --passes=5
```

Per-pass results are written to `results/pass-<n>/<adapter>.json`, and the comparison tables to `results/report.md`. Each run clears the previous `pass-*` directories and replaces the **Results** section of this README. The `results/` directory is git-ignored.

## Scenarios

Defined in `src/scenarios.ts`. Each adapter implements all of them in `src/adapters/<name>.ts`, using that library's idiomatic API.

Each result section below shows the scenario's reference SQL, as run by the `pg` and `bun-sql` adapters. Query builders and ORMs generate their own equivalent SQL, which can differ in column lists, quoting, or (for relations) query shape.

| Group | Scenario | Work per iteration |
| --- | --- | --- |
| Reads | `read.patron_by_id` | 50 primary-key lookups |
| Reads | `read.events_list` | 200 events ordered by start date |
| Aggregates | `aggregate.revenue_per_event` | join + GROUP BY over all tickets |
| Aggregates | `aggregate.sales_by_day` | GROUP BY day (`date_trunc`) over all non-refunded tickets |
| Aggregates | `paginate.tickets_keyset` | 20 keyset pages of 100 tickets |
| Search | `search.fuzzy_patron` | 20 `levenshtein()` searches (`fuzzystrmatch`) |
| Relations | `nplus1.events_tickets` | 1 + 20 queries |
| Relations | `eager.events_tickets` | 1 query, 20 events joined with tickets |
| Relations | `json.patron_tickets` | 50 patrons with tickets as a `json_agg` array |
| Exports | `fetch.tickets_export` | all ~50k tickets joined with their event title, in one query |
| Writes | `write.insert_patrons` | bulk insert of 200 patrons |
| Writes | `write.checkin_tickets` | 50 ticket status updates |
| Writes | `write.scan_entry` | 50 entry checks + `access_scans` inserts |
| Writes | `write.upsert_patrons` | 20 single-row upserts on existing emails (`insert ... on conflict do update`) |
| Transactions | `tx.buy_ticket` | 20 purchases: lock event, insert ticket and payment, bump `sold` |
| Transactions | `tx.rollback_purchase` | 20 purchases rolled back after the payment insert |
| Concurrency | `concurrent.patron_lookups` | 50 primary-key lookups issued at once, queued on a pool of 10 |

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
- Scenarios run sequentially, one query at a time, over localhost. Network latency is small but not zero, so differences under about 10% are within noise. Use the min–max range to judge this: adapters whose ranges overlap are reported as a tie with the fastest.
- Everything runs over localhost. In production the database is usually 0.5–2 ms away, which makes the library's share of each request smaller, so real-world gaps between adapters are smaller than shown here.
- Results are the median of several full passes on one machine. Compare runs from the same machine and database version only.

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
