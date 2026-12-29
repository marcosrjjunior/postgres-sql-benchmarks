# PostgreSQL client and ORM benchmarks

Compares PostgreSQL clients, query builders, and ORMs on a small ticketing schema (patrons, events, tickets, payments, access scans). Every adapter runs the same scenarios against its own fresh database, in its own process.

Runtime: [Bun](https://bun.sh). Timing: [mitata](https://github.com/evanwashere/mitata).

## Adapters

<!-- adapters:start -->

| Name | Library | Versions |
| --- | --- | --- |
| `pg (pg)` | node-postgres (`pg`) with a pool | `pg:8.23.1` |
| `bun (bun-sql)` | Bun's built-in `SQL` driver | `bun:1.5.0` |
| `kysely (pg)` | Kysely query builder, `jsonArrayFrom` helper for nested data | `kysely:0.29.10`, `pg:8.23.1` |
| `kysely (bun-sql)` | Kysely on Bun's SQL driver, through `kysely-bun-sql` | `kysely:0.29.10`, `kysely-bun-sql:0.2.0`, `bun:1.5.0` |
| `reylo (pg)` | Reylo: SQL files imported as typed queries, run on `pg` (`src/adapters/reylo/*.sql`) | `reylo:0.13.0`, `pg:8.23.1` |
| `reylo (bun-sql)` | Reylo's SQL files, run on Bun's SQL driver | `reylo:0.13.0`, `bun:1.5.0` |
| `drizzle (pg)` | Drizzle ORM on `pg`, with relational queries | `drizzle-orm:0.45.4`, `pg:8.23.1` |
| `drizzle (bun-sql)` | Drizzle ORM on Bun's SQL driver, with relational queries | `drizzle-orm:0.45.4`, `bun:1.5.0` |
| `knex (pg)` | Knex query builder | `knex:3.3.0`, `pg:8.23.1` |
| `prisma (pg)` | Prisma ORM 8 on `pg`, through `@prisma/orm-postgres` | `@prisma/orm-postgres:8.0.1`, `pg:8.23.1` |

<!-- adapters:end -->

## Results

<!-- results:start -->

Run on 2026-12-29

- Machine: Apple M6 (darwin arm64)
- Bun: 1.5.0
- PostgreSQL: 19.0 (DBngin.app)
- Mode: external
- Passes: 1 (each adapter runs in a fresh database per pass; the table shows the median across passes, with the min–max range)

### read.patron_by_id
50 primary-key lookups

```sql
select * from patrons where id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 854.7 µs | 854.7 µs – 854.7 µs | 852.0 µs | 1.75 ms | 1.00x |
| reylo (bun-sql) | 886.9 µs | 886.9 µs – 886.9 µs | 905.0 µs | 1.88 ms | 1.04x |
| kysely (bun-sql) | 1.01 ms | 1.01 ms – 1.01 ms | 1.01 ms | 1.93 ms | 1.18x |
| drizzle (bun-sql) | 1.16 ms | 1.16 ms – 1.16 ms | 1.18 ms | 2.24 ms | 1.36x |
| pg (pg) | 1.21 ms | 1.21 ms – 1.21 ms | 1.20 ms | 2.58 ms | 1.41x |
| reylo (pg) | 1.32 ms | 1.32 ms – 1.32 ms | 1.33 ms | 2.75 ms | 1.55x |
| kysely (pg) | 1.35 ms | 1.35 ms – 1.35 ms | 1.38 ms | 2.65 ms | 1.58x |
| knex (pg) | 1.45 ms | 1.45 ms – 1.45 ms | 1.51 ms | 3.03 ms | 1.70x |
| drizzle (pg) | 1.57 ms | 1.57 ms – 1.57 ms | 1.62 ms | 3.21 ms | 1.84x |
| prisma (pg) | 2.29 ms | 2.29 ms – 2.29 ms | 2.41 ms | 4.51 ms | 2.68x |

### read.events_list
200 events ordered by start date

```sql
select * from events order by starts_at limit 200
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 7.11 ms | 7.11 ms – 7.11 ms | 7.14 ms | 7.51 ms | 1.00x |
| kysely (bun-sql) | 7.24 ms | 7.24 ms – 7.24 ms | 7.30 ms | 8.57 ms | 1.02x |
| reylo (pg) | 7.27 ms | 7.27 ms – 7.27 ms | 7.35 ms | 8.07 ms | 1.02x |
| drizzle (bun-sql) | 7.33 ms | 7.33 ms – 7.33 ms | 7.42 ms | 7.87 ms | 1.03x |
| knex (pg) | 7.38 ms | 7.38 ms – 7.38 ms | 7.44 ms | 7.93 ms | 1.04x |
| kysely (pg) | 7.39 ms | 7.39 ms – 7.39 ms | 7.49 ms | 7.81 ms | 1.04x |
| pg (pg) | 7.44 ms | 7.44 ms – 7.44 ms | 7.50 ms | 8.08 ms | 1.05x |
| drizzle (pg) | 7.60 ms | 7.60 ms – 7.60 ms | 7.74 ms | 8.13 ms | 1.07x |
| reylo (bun-sql) | 7.65 ms | 7.65 ms – 7.65 ms | 7.70 ms | 8.21 ms | 1.08x |
| prisma (pg) | 14.43 ms | 14.43 ms – 14.43 ms | 15.19 ms | 15.88 ms | 2.03x |

### aggregate.revenue_per_event
join + GROUP BY over all tickets

```sql
select e.id, e.title, count(t.id) as tickets, sum(t.price_cents) as revenue
from events e join tickets t on t.event_id = e.id
group by e.id, e.title order by revenue desc
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 166.12 ms | 166.12 ms – 166.12 ms | 164.24 ms | 168.26 ms | 1.00x |
| kysely (bun-sql) | 170.95 ms | 170.95 ms – 170.95 ms | 173.01 ms | 175.89 ms | 1.03x |
| pg (pg) | 181.38 ms | 181.38 ms – 181.38 ms | 184.28 ms | 191.67 ms | 1.09x |
| kysely (pg) | 181.88 ms | 181.88 ms – 181.88 ms | 184.31 ms | 185.08 ms | 1.09x |
| reylo (pg) | 182.92 ms | 182.92 ms – 182.92 ms | 184.73 ms | 189.96 ms | 1.10x |
| drizzle (bun-sql) | 183.03 ms | 183.03 ms – 183.03 ms | 185.71 ms | 187.16 ms | 1.10x |
| knex (pg) | 183.25 ms | 183.25 ms – 183.25 ms | 186.70 ms | 187.62 ms | 1.10x |
| drizzle (pg) | 184.66 ms | 184.66 ms – 184.66 ms | 186.40 ms | 186.82 ms | 1.11x |
| reylo (bun-sql) | 189.42 ms | 189.42 ms – 189.42 ms | 192.70 ms | 195.27 ms | 1.14x |
| prisma (pg) | 329.34 ms | 329.34 ms – 329.34 ms | 329.23 ms | 330.69 ms | 1.98x |

### aggregate.revenue_per_ticket
join with every ticket returned as its own row (no GROUP BY, ~50k rows)

```sql
select e.id, e.title, t.id as ticket_id, t.price_cents
from events e join tickets t on t.event_id = e.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| kysely (bun-sql) | 100.11 ms | 100.11 ms – 100.11 ms | 100.73 ms | 101.32 ms | 1.00x |
| knex (pg) | 105.84 ms | 105.84 ms – 105.84 ms | 106.92 ms | 108.26 ms | 1.06x |
| kysely (pg) | 107.19 ms | 107.19 ms – 107.19 ms | 109.21 ms | 110.36 ms | 1.07x |
| reylo (pg) | 107.85 ms | 107.85 ms – 107.85 ms | 110.97 ms | 111.50 ms | 1.08x |
| pg (pg) | 111.94 ms | 111.94 ms – 111.94 ms | 111.52 ms | 116.23 ms | 1.12x |
| drizzle (bun-sql) | 120.19 ms | 120.19 ms – 120.19 ms | 121.32 ms | 121.71 ms | 1.20x |
| bun (bun-sql) | 125.31 ms | 125.31 ms – 125.31 ms | 132.68 ms | 138.90 ms | 1.25x |
| drizzle (pg) | 127.67 ms | 127.67 ms – 127.67 ms | 128.54 ms | 131.78 ms | 1.28x |
| reylo (bun-sql) | 142.07 ms | 142.07 ms – 142.07 ms | 143.89 ms | 147.80 ms | 1.42x |
| prisma (pg) | 336.92 ms | 336.92 ms – 336.92 ms | 335.90 ms | 337.64 ms | 3.37x |

### aggregate.sales_by_day
tickets and revenue per day, excluding refunds

```sql
select date_trunc('day', t.created_at) as day, count(t.id) as tickets, sum(t.price_cents) as revenue
from tickets t where t.status <> 'refunded'
group by day order by day
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| pg (pg) | 40.77 ms | 40.77 ms – 40.77 ms | 40.84 ms | 40.90 ms | 1.00x |
| reylo (pg) | 41.26 ms | 41.26 ms – 41.26 ms | 41.33 ms | 41.45 ms | 1.01x |
| reylo (bun-sql) | 41.37 ms | 41.37 ms – 41.37 ms | 41.49 ms | 41.62 ms | 1.01x |
| drizzle (pg) | 41.38 ms | 41.38 ms – 41.38 ms | 41.47 ms | 41.54 ms | 1.02x |
| drizzle (bun-sql) | 41.59 ms | 41.59 ms – 41.59 ms | 41.66 ms | 41.70 ms | 1.02x |
| knex (pg) | 41.62 ms | 41.62 ms – 41.62 ms | 41.65 ms | 41.78 ms | 1.02x |
| kysely (pg) | 41.68 ms | 41.68 ms – 41.68 ms | 41.80 ms | 41.87 ms | 1.02x |
| kysely (bun-sql) | 41.77 ms | 41.77 ms – 41.77 ms | 41.94 ms | 42.11 ms | 1.02x |
| prisma (pg) | 41.87 ms | 41.87 ms – 41.87 ms | 41.98 ms | 42.08 ms | 1.03x |
| bun (bun-sql) | 47.64 ms | 47.64 ms – 47.64 ms | 49.52 ms | 51.75 ms | 1.17x |

### paginate.tickets_keyset
20 keyset pages of 100 tickets

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| kysely (bun-sql) | 1.09 ms | 1.09 ms – 1.09 ms | 1.08 ms | 1.77 ms | 1.00x |
| bun (bun-sql) | 1.16 ms | 1.16 ms – 1.16 ms | 1.23 ms | 2.50 ms | 1.06x |
| drizzle (bun-sql) | 1.30 ms | 1.30 ms – 1.30 ms | 1.32 ms | 2.05 ms | 1.20x |
| pg (pg) | 1.40 ms | 1.40 ms – 1.40 ms | 1.40 ms | 2.26 ms | 1.29x |
| reylo (pg) | 1.42 ms | 1.42 ms – 1.42 ms | 1.41 ms | 2.11 ms | 1.30x |
| kysely (pg) | 1.48 ms | 1.48 ms – 1.48 ms | 1.47 ms | 2.54 ms | 1.36x |
| knex (pg) | 1.48 ms | 1.48 ms – 1.48 ms | 1.48 ms | 2.20 ms | 1.36x |
| reylo (bun-sql) | 1.55 ms | 1.55 ms – 1.55 ms | 1.41 ms | 2.74 ms | 1.43x |
| drizzle (pg) | 1.64 ms | 1.64 ms – 1.64 ms | 1.65 ms | 2.47 ms | 1.51x |
| prisma (pg) | 3.73 ms | 3.73 ms – 3.73 ms | 3.97 ms | 5.05 ms | 3.43x |

### paginate.tickets_keyset_large
20 keyset pages of 1,000 tickets (20k rows)

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| kysely (bun-sql) | 3.75 ms | 3.75 ms – 3.75 ms | 3.82 ms | 4.02 ms | 1.00x |
| bun (bun-sql) | 4.80 ms | 4.80 ms – 4.80 ms | 5.42 ms | 6.98 ms | 1.28x |
| drizzle (bun-sql) | 5.38 ms | 5.38 ms – 5.38 ms | 5.43 ms | 5.72 ms | 1.43x |
| pg (pg) | 5.78 ms | 5.78 ms – 5.78 ms | 5.86 ms | 5.95 ms | 1.54x |
| kysely (pg) | 5.81 ms | 5.81 ms – 5.81 ms | 5.91 ms | 6.05 ms | 1.55x |
| reylo (pg) | 5.85 ms | 5.85 ms – 5.85 ms | 5.94 ms | 6.09 ms | 1.56x |
| knex (pg) | 5.94 ms | 5.94 ms – 5.94 ms | 6.05 ms | 6.17 ms | 1.58x |
| drizzle (pg) | 6.70 ms | 6.70 ms – 6.70 ms | 6.80 ms | 7.10 ms | 1.78x |
| reylo (bun-sql) | 10.62 ms | 10.62 ms – 10.62 ms | 11.54 ms | 14.53 ms | 2.83x |
| prisma (pg) | 27.74 ms | 27.74 ms – 27.74 ms | 28.54 ms | 32.47 ms | 7.39x |

### search.fuzzy_patron
20 Levenshtein searches (fuzzystrmatch)

```sql
select id, name, levenshtein(name, $1) as distance from patrons
where levenshtein(name, $1) <= 3 order by distance, id limit 10
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| kysely (pg) | 876.28 ms | 876.28 ms – 876.28 ms | 878.48 ms | 879.80 ms | 1.00x |
| kysely (bun-sql) | 880.01 ms | 880.01 ms – 880.01 ms | 882.97 ms | 885.19 ms | 1.00x |
| reylo (pg) | 882.22 ms | 882.22 ms – 882.22 ms | 885.04 ms | 887.82 ms | 1.01x |
| knex (pg) | 882.33 ms | 882.33 ms – 882.33 ms | 884.91 ms | 886.42 ms | 1.01x |
| drizzle (pg) | 883.83 ms | 883.83 ms – 883.83 ms | 883.82 ms | 884.99 ms | 1.01x |
| pg (pg) | 884.38 ms | 884.38 ms – 884.38 ms | 877.67 ms | 911.62 ms | 1.01x |
| prisma (pg) | 891.41 ms | 891.41 ms – 891.41 ms | 892.60 ms | 894.61 ms | 1.02x |
| drizzle (bun-sql) | 893.93 ms | 893.93 ms – 893.93 ms | 896.88 ms | 898.42 ms | 1.02x |
| bun (bun-sql) | 898.61 ms | 898.61 ms – 898.61 ms | 898.68 ms | 909.09 ms | 1.03x |
| reylo (bun-sql) | 909.11 ms | 909.11 ms – 909.11 ms | 913.00 ms | 913.77 ms | 1.04x |

### fetch.tickets_export
all ~50k tickets joined with their event title, in one query

```sql
select t.id, t.patron_id, t.event_id, e.title, t.zone, t.price_cents, t.status, t.created_at
from tickets t join events e on e.id = t.event_id order by t.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| kysely (bun-sql) | 206.56 ms | 206.56 ms – 206.56 ms | 207.53 ms | 209.60 ms | 1.00x |
| bun (bun-sql) | 229.68 ms | 229.68 ms – 229.68 ms | 236.70 ms | 243.06 ms | 1.11x |
| drizzle (bun-sql) | 245.44 ms | 245.44 ms – 245.44 ms | 247.33 ms | 248.05 ms | 1.19x |
| reylo (pg) | 258.31 ms | 258.31 ms – 258.31 ms | 261.45 ms | 263.83 ms | 1.25x |
| drizzle (pg) | 272.26 ms | 272.26 ms – 272.26 ms | 274.08 ms | 281.48 ms | 1.32x |
| pg (pg) | 285.00 ms | 285.00 ms – 285.00 ms | 286.60 ms | 294.63 ms | 1.38x |
| knex (pg) | 288.48 ms | 288.48 ms – 288.48 ms | 288.24 ms | 293.26 ms | 1.40x |
| kysely (pg) | 289.40 ms | 289.40 ms – 289.40 ms | 289.32 ms | 297.07 ms | 1.40x |
| reylo (bun-sql) | 314.12 ms | 314.12 ms – 314.12 ms | 320.57 ms | 321.12 ms | 1.52x |
| prisma (pg) | 1300.74 ms | 1300.74 ms – 1300.74 ms | 1300.60 ms | 1308.66 ms | 6.30x |

### join.patrons_tickets_events
patrons joined with their tickets and each ticket's event, one row per ticket (~50k rows)

```sql
select p.id as patron_id, p.name, t.id as ticket_id, t.price_cents, e.id as event_id, e.title
from patrons p join tickets t on t.patron_id = p.id
join events e on e.id = t.event_id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| kysely (bun-sql) | 90.24 ms | 90.24 ms – 90.24 ms | 91.80 ms | 92.97 ms | 1.00x |
| bun (bun-sql) | 103.22 ms | 103.22 ms – 103.22 ms | 104.51 ms | 109.57 ms | 1.14x |
| drizzle (bun-sql) | 117.88 ms | 117.88 ms – 117.88 ms | 118.40 ms | 119.14 ms | 1.31x |
| reylo (pg) | 122.65 ms | 122.65 ms – 122.65 ms | 127.01 ms | 128.83 ms | 1.36x |
| kysely (pg) | 125.08 ms | 125.08 ms – 125.08 ms | 128.65 ms | 132.99 ms | 1.39x |
| knex (pg) | 126.95 ms | 126.95 ms – 126.95 ms | 132.26 ms | 136.38 ms | 1.41x |
| pg (pg) | 128.16 ms | 128.16 ms – 128.16 ms | 134.43 ms | 137.56 ms | 1.42x |
| drizzle (pg) | 137.17 ms | 137.17 ms – 137.17 ms | 142.29 ms | 142.52 ms | 1.52x |
| reylo (bun-sql) | 159.15 ms | 159.15 ms – 159.15 ms | 160.12 ms | 162.85 ms | 1.76x |
| prisma (pg) | 368.87 ms | 368.87 ms – 368.87 ms | 371.12 ms | 371.35 ms | 4.09x |

### nplus1.events_tickets
1 + 20 queries: events, then tickets per event

```sql
select * from events where id = any($1::int[]);
-- then, once per event:
select * from tickets where event_id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| reylo (bun-sql) | 437.4 µs | 437.4 µs – 437.4 µs | 440.6 µs | 721.6 µs | 1.00x |
| bun (bun-sql) | 447.6 µs | 447.6 µs – 447.6 µs | 456.6 µs | 719.0 µs | 1.02x |
| kysely (bun-sql) | 479.9 µs | 479.9 µs – 479.9 µs | 491.2 µs | 647.3 µs | 1.10x |
| drizzle (bun-sql) | 595.3 µs | 595.3 µs – 595.3 µs | 602.7 µs | 843.8 µs | 1.36x |
| pg (pg) | 628.3 µs | 628.3 µs – 628.3 µs | 630.3 µs | 1.12 ms | 1.44x |
| reylo (pg) | 634.8 µs | 634.8 µs – 634.8 µs | 644.9 µs | 1.18 ms | 1.45x |
| kysely (pg) | 646.7 µs | 646.7 µs – 646.7 µs | 647.8 µs | 1.23 ms | 1.48x |
| knex (pg) | 667.6 µs | 667.6 µs – 667.6 µs | 674.3 µs | 1.26 ms | 1.53x |
| drizzle (pg) | 817.6 µs | 817.6 µs – 817.6 µs | 829.3 µs | 1.52 ms | 1.87x |
| prisma (pg) | 1.09 ms | 1.09 ms – 1.09 ms | 1.09 ms | 1.79 ms | 2.50x |

### eager.events_tickets
1 query: 20 events joined with their tickets

```sql
select e.id, e.title, t.id as ticket_id, t.zone, t.price_cents
from events e left join tickets t on t.event_id = e.id
where e.id = any($1::int[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 50.2 µs | 50.2 µs – 50.2 µs | 50.4 µs | 101.5 µs | 1.00x |
| reylo (bun-sql) | 53.0 µs | 53.0 µs – 53.0 µs | 52.2 µs | 67.4 µs | 1.06x |
| kysely (bun-sql) | 67.1 µs | 67.1 µs – 67.1 µs | 67.8 µs | 92.4 µs | 1.34x |
| reylo (pg) | 80.0 µs | 80.0 µs – 80.0 µs | 80.5 µs | 100.3 µs | 1.59x |
| pg (pg) | 80.0 µs | 80.0 µs – 80.0 µs | 80.2 µs | 153.0 µs | 1.60x |
| knex (pg) | 91.1 µs | 91.1 µs – 91.1 µs | 92.3 µs | 115.5 µs | 1.82x |
| kysely (pg) | 94.9 µs | 94.9 µs – 94.9 µs | 96.1 µs | 125.8 µs | 1.89x |
| drizzle (bun-sql) | 98.7 µs | 98.7 µs – 98.7 µs | 99.5 µs | 175.5 µs | 1.97x |
| drizzle (pg) | 141.5 µs | 141.5 µs – 141.5 µs | 142.3 µs | 249.6 µs | 2.82x |
| prisma (pg) | 222.0 µs | 222.0 µs – 222.0 µs | 223.6 µs | 583.9 µs | 4.42x |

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
| reylo (bun-sql) | 1.06 ms | 1.06 ms – 1.06 ms | 1.07 ms | 1.25 ms | 1.00x |
| bun (bun-sql) | 1.15 ms | 1.15 ms – 1.15 ms | 1.16 ms | 1.55 ms | 1.09x |
| kysely (bun-sql) | 1.33 ms | 1.33 ms – 1.33 ms | 1.36 ms | 1.65 ms | 1.25x |
| drizzle (bun-sql) | 2.05 ms | 2.05 ms – 2.05 ms | 2.11 ms | 2.41 ms | 1.93x |
| reylo (pg) | 2.22 ms | 2.22 ms – 2.22 ms | 2.25 ms | 2.48 ms | 2.09x |
| pg (pg) | 2.24 ms | 2.24 ms – 2.24 ms | 2.26 ms | 2.57 ms | 2.11x |
| kysely (pg) | 2.28 ms | 2.28 ms – 2.28 ms | 2.33 ms | 2.58 ms | 2.15x |
| knex (pg) | 2.41 ms | 2.41 ms – 2.41 ms | 2.46 ms | 2.69 ms | 2.27x |
| drizzle (pg) | 3.30 ms | 3.30 ms – 3.30 ms | 3.39 ms | 3.80 ms | 3.11x |
| prisma (pg) | 3.55 ms | 3.55 ms – 3.55 ms | 3.66 ms | 4.27 ms | 3.34x |

### write.insert_patrons
bulk insert of 200 patrons

```sql
insert into patrons (name, email) select * from unnest($1::text[], $2::text[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 864.9 µs | 864.9 µs – 864.9 µs | 901.2 µs | 1.17 ms | 1.00x |
| pg (pg) | 933.3 µs | 933.3 µs – 933.3 µs | 1.05 ms | 1.19 ms | 1.08x |
| reylo (bun-sql) | 940.6 µs | 940.6 µs – 940.6 µs | 1.03 ms | 1.17 ms | 1.09x |
| reylo (pg) | 988.4 µs | 988.4 µs – 988.4 µs | 1.15 ms | 1.36 ms | 1.14x |
| knex (pg) | 1.09 ms | 1.09 ms – 1.09 ms | 1.30 ms | 1.65 ms | 1.26x |
| kysely (bun-sql) | 1.11 ms | 1.11 ms – 1.11 ms | 1.38 ms | 1.70 ms | 1.28x |
| kysely (pg) | 1.18 ms | 1.18 ms – 1.18 ms | 1.47 ms | 1.80 ms | 1.36x |
| drizzle (bun-sql) | 1.67 ms | 1.67 ms – 1.67 ms | 1.94 ms | 4.06 ms | 1.93x |
| prisma (pg) | 1.80 ms | 1.80 ms – 1.80 ms | 2.41 ms | 3.13 ms | 2.09x |
| drizzle (pg) | 1.86 ms | 1.86 ms – 1.86 ms | 2.19 ms | 4.22 ms | 2.15x |

### write.checkin_tickets
50 ticket status updates

```sql
update tickets set status = 'used' where id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 2.45 ms | 2.45 ms – 2.45 ms | 2.47 ms | 4.13 ms | 1.00x |
| reylo (bun-sql) | 2.65 ms | 2.65 ms – 2.65 ms | 2.66 ms | 3.74 ms | 1.08x |
| pg (pg) | 3.44 ms | 3.44 ms – 3.44 ms | 3.57 ms | 4.19 ms | 1.40x |
| kysely (bun-sql) | 3.55 ms | 3.55 ms – 3.55 ms | 3.55 ms | 4.66 ms | 1.45x |
| drizzle (bun-sql) | 3.76 ms | 3.76 ms – 3.76 ms | 3.70 ms | 5.95 ms | 1.53x |
| reylo (pg) | 3.82 ms | 3.82 ms – 3.82 ms | 3.83 ms | 4.51 ms | 1.56x |
| kysely (pg) | 3.84 ms | 3.84 ms – 3.84 ms | 3.84 ms | 4.84 ms | 1.57x |
| knex (pg) | 3.89 ms | 3.89 ms – 3.89 ms | 3.92 ms | 4.75 ms | 1.59x |
| drizzle (pg) | 4.11 ms | 4.11 ms – 4.11 ms | 4.04 ms | 6.39 ms | 1.68x |
| prisma (pg) | 5.34 ms | 5.34 ms – 5.34 ms | 5.46 ms | 7.73 ms | 2.18x |

### write.scan_entry
50 entry checks + access_scans inserts

```sql
select exists (select 1 from tickets where id = $1 and status = 'valid') as allowed;
insert into access_scans (ticket_id, allowed) values ($1, $2)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 3.49 ms | 3.49 ms – 3.49 ms | 3.60 ms | 4.67 ms | 1.00x |
| reylo (bun-sql) | 3.66 ms | 3.66 ms – 3.66 ms | 3.70 ms | 3.85 ms | 1.05x |
| kysely (bun-sql) | 4.76 ms | 4.76 ms – 4.76 ms | 4.79 ms | 4.97 ms | 1.36x |
| pg (pg) | 4.79 ms | 4.79 ms – 4.79 ms | 4.90 ms | 5.03 ms | 1.37x |
| drizzle (bun-sql) | 5.00 ms | 5.00 ms – 5.00 ms | 5.07 ms | 5.22 ms | 1.43x |
| kysely (pg) | 5.26 ms | 5.26 ms – 5.26 ms | 5.32 ms | 5.53 ms | 1.51x |
| reylo (pg) | 5.35 ms | 5.35 ms – 5.35 ms | 5.39 ms | 5.56 ms | 1.53x |
| knex (pg) | 5.38 ms | 5.38 ms – 5.38 ms | 5.42 ms | 5.64 ms | 1.54x |
| drizzle (pg) | 5.76 ms | 5.76 ms – 5.76 ms | 5.86 ms | 6.06 ms | 1.65x |
| prisma (pg) | 6.91 ms | 6.91 ms – 6.91 ms | 7.15 ms | 8.00 ms | 1.98x |

### write.upsert_patrons
20 single-row upserts on existing emails (insert ... on conflict do update)

```sql
insert into patrons (name, email) values ($1, $2)
on conflict (email) do update set name = excluded.name
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| reylo (bun-sql) | 1.11 ms | 1.11 ms – 1.11 ms | 1.17 ms | 1.28 ms | 1.00x |
| bun (bun-sql) | 1.27 ms | 1.27 ms – 1.27 ms | 1.38 ms | 1.43 ms | 1.15x |
| kysely (bun-sql) | 1.50 ms | 1.50 ms – 1.50 ms | 1.50 ms | 1.67 ms | 1.35x |
| reylo (pg) | 1.50 ms | 1.50 ms – 1.50 ms | 1.59 ms | 1.69 ms | 1.35x |
| pg (pg) | 1.53 ms | 1.53 ms – 1.53 ms | 1.66 ms | 2.43 ms | 1.38x |
| drizzle (bun-sql) | 1.54 ms | 1.54 ms – 1.54 ms | 1.61 ms | 1.73 ms | 1.38x |
| kysely (pg) | 1.60 ms | 1.60 ms – 1.60 ms | 1.63 ms | 1.76 ms | 1.44x |
| knex (pg) | 1.60 ms | 1.60 ms – 1.60 ms | 1.63 ms | 1.78 ms | 1.44x |
| drizzle (pg) | 1.66 ms | 1.66 ms – 1.66 ms | 1.69 ms | 1.85 ms | 1.49x |
| prisma (pg) | 1.81 ms | 1.81 ms – 1.81 ms | 1.81 ms | 2.40 ms | 1.63x |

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
| reylo (bun-sql) | 3.23 ms | 3.23 ms – 3.23 ms | 3.27 ms | 3.49 ms | 1.00x |
| bun (bun-sql) | 3.36 ms | 3.36 ms – 3.36 ms | 3.39 ms | 3.60 ms | 1.04x |
| kysely (bun-sql) | 3.64 ms | 3.64 ms – 3.64 ms | 3.68 ms | 4.09 ms | 1.13x |
| pg (pg) | 3.81 ms | 3.81 ms – 3.81 ms | 3.84 ms | 4.32 ms | 1.18x |
| drizzle (bun-sql) | 3.88 ms | 3.88 ms – 3.88 ms | 3.95 ms | 4.23 ms | 1.20x |
| reylo (pg) | 4.04 ms | 4.04 ms – 4.04 ms | 4.10 ms | 4.34 ms | 1.25x |
| kysely (pg) | 4.10 ms | 4.10 ms – 4.10 ms | 4.17 ms | 4.49 ms | 1.27x |
| drizzle (pg) | 4.34 ms | 4.34 ms – 4.34 ms | 4.42 ms | 4.70 ms | 1.35x |
| knex (pg) | 4.46 ms | 4.46 ms – 4.46 ms | 4.56 ms | 5.17 ms | 1.38x |
| prisma (pg) | 6.85 ms | 6.85 ms – 6.85 ms | 7.15 ms | 7.83 ms | 2.12x |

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
| bun (bun-sql) | 1.59 ms | 1.59 ms – 1.59 ms | 1.62 ms | 1.84 ms | 1.00x |
| reylo (bun-sql) | 1.62 ms | 1.62 ms – 1.62 ms | 1.65 ms | 1.86 ms | 1.02x |
| kysely (bun-sql) | 1.73 ms | 1.73 ms – 1.73 ms | 1.76 ms | 2.01 ms | 1.09x |
| drizzle (bun-sql) | 1.84 ms | 1.84 ms – 1.84 ms | 1.87 ms | 2.10 ms | 1.15x |
| reylo (pg) | 1.90 ms | 1.90 ms – 1.90 ms | 1.93 ms | 2.16 ms | 1.19x |
| pg (pg) | 1.96 ms | 1.96 ms – 1.96 ms | 1.99 ms | 3.39 ms | 1.23x |
| kysely (pg) | 1.97 ms | 1.97 ms – 1.97 ms | 2.00 ms | 2.24 ms | 1.24x |
| drizzle (pg) | 2.17 ms | 2.17 ms – 2.17 ms | 2.22 ms | 2.48 ms | 1.36x |
| knex (pg) | 2.24 ms | 2.24 ms – 2.24 ms | 2.28 ms | 2.61 ms | 1.41x |
| prisma (pg) | 3.53 ms | 3.53 ms – 3.53 ms | 3.59 ms | 4.34 ms | 2.21x |

### concurrent.patron_lookups
50 primary-key lookups issued at once, queued on a pool of 10

```sql
select * from patrons where id = $1 (50 in parallel)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 231.7 µs | 231.7 µs – 231.7 µs | 241.8 µs | 268.7 µs | 1.00x |
| reylo (bun-sql) | 255.5 µs | 255.5 µs – 255.5 µs | 273.2 µs | 447.1 µs | 1.10x |
| kysely (bun-sql) | 420.1 µs | 420.1 µs – 420.1 µs | 421.9 µs | 683.8 µs | 1.81x |
| reylo (pg) | 430.8 µs | 430.8 µs – 430.8 µs | 428.6 µs | 734.4 µs | 1.86x |
| pg (pg) | 445.6 µs | 445.6 µs – 445.6 µs | 488.0 µs | 762.2 µs | 1.92x |
| drizzle (bun-sql) | 458.9 µs | 458.9 µs – 458.9 µs | 464.9 µs | 641.3 µs | 1.98x |
| kysely (pg) | 462.0 µs | 462.0 µs – 462.0 µs | 460.8 µs | 783.4 µs | 1.99x |
| knex (pg) | 510.4 µs | 510.4 µs – 510.4 µs | 505.9 µs | 856.8 µs | 2.20x |
| drizzle (pg) | 661.1 µs | 661.1 µs – 661.1 µs | 660.3 µs | 979.0 µs | 2.85x |
| prisma (pg) | 985.8 µs | 985.8 µs – 985.8 µs | 985.1 µs | 1.76 ms | 4.25x |

### Overall
Average finishing position across all scenarios, ordered by each scenario's median time (1.0 would mean first in every one).

| adapter | avg position | scenarios |
| --- | --- | --- |
| bun (bun-sql) | 2.5 | 20/20 |
| kysely (bun-sql) | 2.8 | 20/20 |
| pg (pg) | 4.7 | 20/20 |
| reylo (pg) | 4.7 | 20/20 |
| reylo (bun-sql) | 4.7 | 20/20 |
| drizzle (bun-sql) | 5.0 | 20/20 |
| kysely (pg) | 6.0 | 20/20 |
| knex (pg) | 6.8 | 20/20 |
| drizzle (pg) | 8.1 | 20/20 |
| prisma (pg) | 9.8 | 20/20 |

### Head-to-Head Win Rate
Each adapter is compared with every other adapter in every scenario. A matchup is a win when the adapter's median is lower; when the min–max ranges overlap, it counts as half a win. The rate is wins divided by matchups.

| adapter | wins | matchups | win rate |
| --- | --- | --- | --- |
| bun (bun-sql) | 149 | 180 | 82.8% |
| kysely (bun-sql) | 144 | 180 | 80.0% |
| pg (pg) | 107 | 180 | 59.4% |
| reylo (pg) | 107 | 180 | 59.4% |
| reylo (bun-sql) | 106 | 180 | 58.9% |
| drizzle (bun-sql) | 100 | 180 | 55.6% |
| kysely (pg) | 79 | 180 | 43.9% |
| knex (pg) | 64 | 180 | 35.6% |
| drizzle (pg) | 39 | 180 | 21.7% |
| prisma (pg) | 5 | 180 | 2.8% |

### Position Points
Each scenario awards points by finishing position: 10 points for 1st, 9 for 2nd, down to 1 for last. The total is summed across all 20 scenarios.

| adapter | points | max |
| --- | --- | --- |
| bun (bun-sql) | 169 | 200 |
| kysely (bun-sql) | 164 | 200 |
| pg (pg) | 127 | 200 |
| reylo (pg) | 127 | 200 |
| reylo (bun-sql) | 126 | 200 |
| drizzle (bun-sql) | 120 | 200 |
| kysely (pg) | 99 | 200 |
| knex (pg) | 84 | 200 |
| drizzle (pg) | 59 | 200 |
| prisma (pg) | 25 | 200 |

<!-- results:end -->

## Setup

```bash
bun install
```

Prisma needs its contract emitted before the first run. The `bench` scripts do this automatically.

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
| Relations | `join.patrons_tickets_events` | patrons joined to tickets and events, one row per ticket (~50k rows) |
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
- Each library uses its own idiomatic approach, so some scenarios measure different work. For example, in `eager.events_tickets` Prisma `include` loads the tickets as a JSON subquery, while `pg` runs a flat join. Read the scenario results together with the adapter code.
- No adapter uses named prepared statements. Drizzle and Prisma have a `.prepare()` API, but most other `pg`-based libraries here (Kysely, Knex, Reylo) have no equivalent, so Drizzle and Prisma run plain queries too.
- Bun's SQL driver prepares (saves and reuses) queries automatically, for every library that runs on it, so the `*-bun-sql` adapters all get this without asking. The exception is Reylo on Bun SQL: queries with no parameters (such as `read.events_list`) run through the simple query protocol, so Postgres parses and plans them on every call.
- Every adapter uses a connection pool of up to 10 connections.
- Scenarios run sequentially, one query at a time, over localhost. Network latency is small but not zero, so differences under about 10% are within noise. Use the min–max range to judge this: adapters whose ranges overlap are reported as a tie with the fastest.
- Everything runs over localhost. In production the database is usually 0.5–2 ms away, which makes the library's share of each request smaller, so real-world gaps between adapters are smaller than shown here.
- Results are the median of several full passes on one machine. Compare runs from the same machine and database version only.

## Structure

```
sql/schema.sql            DDL
prisma.config.ts          Prisma 8 config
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
  prisma/contract.prisma  Prisma contract (client generation only)
  generated/              Prisma contract output (git-ignored)
  adapters/               one file per library, all implementing Adapter
```
