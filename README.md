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
| `reylo (pg)` | Reylo: SQL files imported as typed queries, run on `pg` (`src/adapters/reylo/*.sql`) | `reylo:0.9.0`, `pg:8.23.1` |
| `reylo (bun-sql)` | Reylo's SQL files, run on Bun's SQL driver | `reylo:0.9.0`, `bun:1.4.5` |
| `drizzle (pg)` | Drizzle ORM on `pg`, with relational queries | `drizzle-orm:0.45.4`, `pg:8.23.1` |
| `drizzle (bun-sql)` | Drizzle ORM on Bun's SQL driver, with relational queries | `drizzle-orm:0.45.4`, `bun:1.4.5` |
| `knex (pg)` | Knex query builder | `knex:3.3.0`, `pg:8.23.1` |
| `prisma (pg)` | Prisma with `@prisma/adapter-pg` | `@prisma/client:7.10.1`, `@prisma/adapter-pg:7.10.1`, `pg:8.23.1` |

<!-- adapters:end -->

## Results

<!-- results:start -->

Run on 2026-11-26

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
| bun (bun-sql) | 822.4 µs | 821.1 µs – 830.4 µs | 806.3 µs | 1.70 ms | 1.00x |
| reylo (bun-sql) | 871.0 µs | 860.4 µs – 872.4 µs | 880.0 µs | 1.83 ms | 1.06x |
| kysely (bun-sql) | 1.02 ms | 1.01 ms – 1.02 ms | 1.01 ms | 1.83 ms | 1.24x |
| drizzle (bun-sql) | 1.14 ms | 1.14 ms – 1.17 ms | 1.17 ms | 2.19 ms | 1.39x |
| pg (pg) | 1.16 ms | 1.16 ms – 1.17 ms | 1.17 ms | 2.26 ms | 1.41x |
| reylo (pg) | 1.29 ms | 1.29 ms – 1.29 ms | 1.32 ms | 2.73 ms | 1.57x |
| kysely (pg) | 1.30 ms | 1.29 ms – 1.31 ms | 1.33 ms | 2.69 ms | 1.58x |
| knex (pg) | 1.39 ms | 1.38 ms – 1.40 ms | 1.46 ms | 2.91 ms | 1.70x |
| drizzle (pg) | 1.53 ms | 1.53 ms – 1.55 ms | 1.60 ms | 3.06 ms | 1.86x |
| prisma (pg) | 1.82 ms | 1.81 ms – 1.83 ms | 1.89 ms | 3.60 ms | 2.21x |

### read.events_list
200 events ordered by start date

```sql
select * from events order by starts_at limit 200
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 7.52 ms | 7.43 ms – 7.75 ms | 7.60 ms | 8.52 ms | 1.00x |
| reylo (pg) | 7.62 ms | 7.59 ms – 7.66 ms | 7.65 ms | 8.30 ms | 1.01x (tie) |
| pg (pg) | 7.68 ms | 7.63 ms – 7.73 ms | 7.68 ms | 8.50 ms | 1.02x (tie) |
| kysely (bun-sql) | 7.70 ms | 7.61 ms – 7.74 ms | 7.66 ms | 8.82 ms | 1.02x (tie) |
| knex (pg) | 7.77 ms | 7.69 ms – 7.90 ms | 7.83 ms | 8.58 ms | 1.03x (tie) |
| drizzle (bun-sql) | 7.78 ms | 7.75 ms – 7.97 ms | 7.87 ms | 8.55 ms | 1.03x (tie) |
| kysely (pg) | 7.82 ms | 7.77 ms – 8.13 ms | 7.86 ms | 8.47 ms | 1.04x |
| reylo (bun-sql) | 7.91 ms | 7.84 ms – 7.91 ms | 7.96 ms | 8.49 ms | 1.05x |
| drizzle (pg) | 7.94 ms | 7.88 ms – 7.98 ms | 8.08 ms | 8.50 ms | 1.06x |
| prisma (pg) | 8.10 ms | 8.00 ms – 8.19 ms | 8.19 ms | 8.77 ms | 1.08x |

### aggregate.revenue_per_event
join + GROUP BY over all tickets

```sql
select e.id, e.title, count(t.id) as tickets, sum(t.price_cents) as revenue
from events e join tickets t on t.event_id = e.id
group by e.id, e.title order by revenue desc
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 189.08 ms | 188.26 ms – 193.80 ms | 190.40 ms | 192.47 ms | 1.00x |
| kysely (bun-sql) | 195.02 ms | 194.10 ms – 195.77 ms | 195.65 ms | 200.22 ms | 1.03x |
| knex (pg) | 199.17 ms | 196.67 ms – 199.96 ms | 203.49 ms | 207.83 ms | 1.05x |
| pg (pg) | 199.60 ms | 199.47 ms – 201.93 ms | 203.33 ms | 206.26 ms | 1.06x |
| kysely (pg) | 200.21 ms | 197.60 ms – 200.31 ms | 203.02 ms | 204.92 ms | 1.06x |
| prisma (pg) | 200.96 ms | 200.23 ms – 201.87 ms | 204.92 ms | 206.44 ms | 1.06x |
| reylo (pg) | 202.48 ms | 201.53 ms – 202.73 ms | 205.36 ms | 206.87 ms | 1.07x |
| drizzle (bun-sql) | 205.41 ms | 204.85 ms – 205.73 ms | 206.97 ms | 208.41 ms | 1.09x |
| drizzle (pg) | 208.16 ms | 207.44 ms – 209.32 ms | 210.48 ms | 211.74 ms | 1.10x |
| reylo (bun-sql) | 208.74 ms | 206.80 ms – 209.39 ms | 209.28 ms | 214.21 ms | 1.10x |

### aggregate.revenue_per_ticket
join with every ticket returned as its own row (no GROUP BY, ~50k rows)

```sql
select e.id, e.title, t.id as ticket_id, t.price_cents
from events e join tickets t on t.event_id = e.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 100.08 ms | 99.91 ms – 107.74 ms | 100.89 ms | 101.13 ms | 1.00x |
| kysely (bun-sql) | 108.31 ms | 106.84 ms – 108.57 ms | 108.42 ms | 109.72 ms | 1.08x (tie) |
| knex (pg) | 109.35 ms | 107.43 ms – 113.96 ms | 110.31 ms | 110.97 ms | 1.09x (tie) |
| kysely (pg) | 110.39 ms | 109.03 ms – 111.66 ms | 111.72 ms | 112.91 ms | 1.10x |
| pg (pg) | 111.61 ms | 108.95 ms – 112.53 ms | 113.18 ms | 115.52 ms | 1.12x |
| reylo (pg) | 111.95 ms | 111.53 ms – 112.96 ms | 113.29 ms | 115.45 ms | 1.12x |
| prisma (pg) | 126.05 ms | 125.25 ms – 128.30 ms | 127.00 ms | 130.28 ms | 1.26x |
| drizzle (bun-sql) | 130.57 ms | 129.81 ms – 131.66 ms | 130.97 ms | 132.12 ms | 1.30x |
| drizzle (pg) | 140.67 ms | 136.25 ms – 144.90 ms | 142.86 ms | 144.44 ms | 1.41x |
| reylo (bun-sql) | 148.48 ms | 147.83 ms – 149.01 ms | 150.07 ms | 152.47 ms | 1.48x |

### aggregate.sales_by_day
tickets and revenue per day, excluding refunds

```sql
select date_trunc('day', t.created_at) as day, count(t.id) as tickets, sum(t.price_cents) as revenue
from tickets t where t.status <> 'refunded'
group by day order by day
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 52.69 ms | 52.57 ms – 52.94 ms | 52.72 ms | 52.77 ms | 1.00x |
| reylo (pg) | 53.15 ms | 52.96 ms – 53.18 ms | 53.17 ms | 53.35 ms | 1.01x |
| pg (pg) | 53.24 ms | 52.93 ms – 54.51 ms | 53.44 ms | 53.48 ms | 1.01x (tie) |
| drizzle (pg) | 53.27 ms | 53.13 ms – 53.80 ms | 53.34 ms | 53.37 ms | 1.01x |
| knex (pg) | 53.30 ms | 52.85 ms – 53.58 ms | 53.44 ms | 53.57 ms | 1.01x (tie) |
| kysely (bun-sql) | 53.55 ms | 53.18 ms – 53.82 ms | 53.74 ms | 53.90 ms | 1.02x |
| kysely (pg) | 53.58 ms | 53.56 ms – 54.00 ms | 53.78 ms | 54.32 ms | 1.02x |
| reylo (bun-sql) | 53.63 ms | 53.04 ms – 53.81 ms | 53.92 ms | 54.20 ms | 1.02x |
| prisma (pg) | 53.73 ms | 52.70 ms – 53.81 ms | 53.89 ms | 54.31 ms | 1.02x (tie) |
| drizzle (bun-sql) | 53.80 ms | 53.57 ms – 54.16 ms | 53.91 ms | 54.04 ms | 1.02x |

### paginate.tickets_keyset
20 keyset pages of 100 tickets

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 1.03 ms | 1.02 ms – 1.09 ms | 1.01 ms | 1.80 ms | 1.00x |
| kysely (bun-sql) | 1.16 ms | 1.15 ms – 1.16 ms | 1.14 ms | 1.91 ms | 1.12x |
| pg (pg) | 1.33 ms | 1.33 ms – 1.36 ms | 1.32 ms | 2.36 ms | 1.29x |
| drizzle (bun-sql) | 1.40 ms | 1.38 ms – 1.42 ms | 1.41 ms | 2.18 ms | 1.36x |
| reylo (pg) | 1.42 ms | 1.42 ms – 1.44 ms | 1.41 ms | 2.15 ms | 1.38x |
| kysely (pg) | 1.43 ms | 1.41 ms – 1.46 ms | 1.42 ms | 2.19 ms | 1.39x |
| knex (pg) | 1.43 ms | 1.43 ms – 1.44 ms | 1.43 ms | 2.18 ms | 1.39x |
| drizzle (pg) | 1.71 ms | 1.70 ms – 1.71 ms | 1.71 ms | 2.62 ms | 1.66x |
| reylo (bun-sql) | 1.73 ms | 1.73 ms – 1.73 ms | 1.57 ms | 3.03 ms | 1.68x |
| prisma (pg) | 1.85 ms | 1.84 ms – 1.86 ms | 1.85 ms | 2.58 ms | 1.80x |

### paginate.tickets_keyset_large
20 keyset pages of 1,000 tickets (20k rows)

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 3.85 ms | 3.83 ms – 3.89 ms | 3.87 ms | 4.05 ms | 1.00x |
| kysely (bun-sql) | 4.04 ms | 4.03 ms – 4.04 ms | 4.09 ms | 4.81 ms | 1.05x |
| pg (pg) | 5.57 ms | 5.57 ms – 5.64 ms | 5.66 ms | 5.81 ms | 1.45x |
| kysely (pg) | 5.66 ms | 5.66 ms – 5.80 ms | 5.78 ms | 5.90 ms | 1.47x |
| knex (pg) | 5.73 ms | 5.73 ms – 5.83 ms | 5.84 ms | 5.99 ms | 1.49x |
| drizzle (bun-sql) | 5.86 ms | 5.85 ms – 5.88 ms | 5.91 ms | 6.09 ms | 1.52x |
| reylo (pg) | 5.96 ms | 5.96 ms – 5.98 ms | 6.07 ms | 6.17 ms | 1.55x |
| drizzle (pg) | 7.41 ms | 7.41 ms – 7.44 ms | 7.52 ms | 7.64 ms | 1.93x |
| prisma (pg) | 8.78 ms | 8.74 ms – 8.79 ms | 8.86 ms | 9.01 ms | 2.28x |
| reylo (bun-sql) | 12.03 ms | 11.90 ms – 12.16 ms | 13.76 ms | 18.03 ms | 3.12x |

### search.fuzzy_patron
20 Levenshtein searches (fuzzystrmatch)

```sql
select id, name, levenshtein(name, $1) as distance from patrons
where levenshtein(name, $1) <= 3 order by distance, id limit 10
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| pg (pg) | 849.18 ms | 824.77 ms – 855.65 ms | 851.00 ms | 851.51 ms | 1.00x |
| reylo (pg) | 854.35 ms | 847.11 ms – 862.76 ms | 856.37 ms | 857.27 ms | 1.01x (tie) |
| bun (bun-sql) | 854.46 ms | 838.53 ms – 861.71 ms | 856.54 ms | 857.24 ms | 1.01x (tie) |
| kysely (bun-sql) | 854.84 ms | 850.04 ms – 860.15 ms | 855.91 ms | 858.22 ms | 1.01x (tie) |
| knex (pg) | 858.25 ms | 842.48 ms – 884.85 ms | 859.48 ms | 862.46 ms | 1.01x (tie) |
| kysely (pg) | 859.85 ms | 838.86 ms – 875.98 ms | 860.33 ms | 864.91 ms | 1.01x (tie) |
| drizzle (bun-sql) | 865.01 ms | 862.89 ms – 867.22 ms | 866.83 ms | 867.75 ms | 1.02x |
| reylo (bun-sql) | 865.85 ms | 858.00 ms – 868.81 ms | 865.98 ms | 870.22 ms | 1.02x |
| prisma (pg) | 866.36 ms | 852.80 ms – 883.85 ms | 870.61 ms | 873.39 ms | 1.02x (tie) |
| drizzle (pg) | 867.34 ms | 843.64 ms – 869.46 ms | 866.90 ms | 868.95 ms | 1.02x (tie) |

### fetch.tickets_export
all ~50k tickets joined with their event title, in one query

```sql
select t.id, t.patron_id, t.event_id, e.title, t.zone, t.price_cents, t.status, t.created_at
from tickets t join events e on e.id = t.event_id order by t.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 190.97 ms | 190.68 ms – 194.73 ms | 191.68 ms | 196.36 ms | 1.00x |
| kysely (bun-sql) | 220.61 ms | 219.37 ms – 221.17 ms | 221.92 ms | 222.45 ms | 1.16x |
| drizzle (bun-sql) | 267.50 ms | 267.29 ms – 267.92 ms | 269.10 ms | 270.19 ms | 1.40x |
| reylo (pg) | 276.37 ms | 275.64 ms – 283.30 ms | 281.04 ms | 282.19 ms | 1.45x |
| pg (pg) | 304.58 ms | 303.28 ms – 304.80 ms | 307.93 ms | 309.54 ms | 1.59x |
| knex (pg) | 306.19 ms | 303.52 ms – 344.70 ms | 309.94 ms | 312.12 ms | 1.60x |
| kysely (pg) | 308.80 ms | 305.71 ms – 309.77 ms | 311.54 ms | 314.95 ms | 1.62x |
| drizzle (pg) | 323.81 ms | 320.79 ms – 334.36 ms | 327.09 ms | 330.05 ms | 1.70x |
| reylo (bun-sql) | 327.51 ms | 326.11 ms – 338.84 ms | 330.49 ms | 335.30 ms | 1.72x |
| prisma (pg) | 690.84 ms | 685.41 ms – 700.14 ms | 695.65 ms | 705.18 ms | 3.62x |

### nplus1.events_tickets
1 + 20 queries: events, then tickets per event

```sql
select * from events where id = any($1::int[]);
-- then, once per event:
select * from tickets where event_id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 377.3 µs | 374.0 µs – 462.7 µs | 376.5 µs | 697.7 µs | 1.00x |
| reylo (bun-sql) | 446.0 µs | 443.1 µs – 455.1 µs | 437.5 µs | 903.0 µs | 1.18x (tie) |
| kysely (bun-sql) | 454.4 µs | 453.6 µs – 454.7 µs | 453.8 µs | 615.5 µs | 1.20x (tie) |
| drizzle (bun-sql) | 562.1 µs | 561.4 µs – 563.8 µs | 568.1 µs | 736.7 µs | 1.49x |
| pg (pg) | 582.2 µs | 582.1 µs – 599.4 µs | 581.8 µs | 1.20 ms | 1.54x |
| reylo (pg) | 615.0 µs | 613.1 µs – 619.0 µs | 608.7 µs | 1.24 ms | 1.63x |
| kysely (pg) | 618.5 µs | 611.6 µs – 628.1 µs | 609.3 µs | 1.22 ms | 1.64x |
| knex (pg) | 648.9 µs | 647.2 µs – 658.2 µs | 646.4 µs | 1.23 ms | 1.72x |
| drizzle (pg) | 812.0 µs | 807.3 µs – 813.8 µs | 810.2 µs | 1.50 ms | 2.15x |
| prisma (pg) | 916.2 µs | 908.8 µs – 1.05 ms | 902.0 µs | 2.16 ms | 2.43x |

### eager.events_tickets
1 query: 20 events joined with their tickets

```sql
select e.id, e.title, t.id as ticket_id, t.zone, t.price_cents
from events e left join tickets t on t.event_id = e.id
where e.id = any($1::int[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 43.8 µs | 42.5 µs – 57.4 µs | 43.9 µs | 57.7 µs | 1.00x |
| reylo (bun-sql) | 54.8 µs | 54.2 µs – 55.2 µs | 53.5 µs | 70.8 µs | 1.25x (tie) |
| kysely (bun-sql) | 65.9 µs | 65.8 µs – 67.1 µs | 65.7 µs | 92.0 µs | 1.50x |
| pg (pg) | 77.4 µs | 75.6 µs – 81.2 µs | 78.0 µs | 93.3 µs | 1.77x |
| reylo (pg) | 81.1 µs | 81.1 µs – 81.1 µs | 81.4 µs | 98.0 µs | 1.85x |
| knex (pg) | 88.2 µs | 87.3 µs – 90.2 µs | 88.6 µs | 113.0 µs | 2.01x |
| kysely (pg) | 94.7 µs | 94.5 µs – 95.8 µs | 95.0 µs | 123.8 µs | 2.16x |
| drizzle (bun-sql) | 104.2 µs | 103.7 µs – 104.2 µs | 104.4 µs | 190.5 µs | 2.38x |
| prisma (pg) | 137.9 µs | 137.8 µs – 149.0 µs | 139.2 µs | 180.8 µs | 3.15x |
| drizzle (pg) | 139.3 µs | 138.1 µs – 141.0 µs | 140.5 µs | 243.9 µs | 3.18x |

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
| bun (bun-sql) | 983.5 µs | 979.0 µs – 1.14 ms | 988.0 µs | 1.08 ms | 1.00x |
| reylo (bun-sql) | 1.04 ms | 1.04 ms – 1.08 ms | 1.04 ms | 1.20 ms | 1.06x (tie) |
| kysely (bun-sql) | 1.28 ms | 1.27 ms – 1.29 ms | 1.29 ms | 1.52 ms | 1.30x |
| pg (pg) | 2.14 ms | 2.11 ms – 2.18 ms | 2.16 ms | 2.31 ms | 2.17x |
| drizzle (bun-sql) | 2.15 ms | 2.14 ms – 2.16 ms | 2.22 ms | 2.50 ms | 2.19x |
| reylo (pg) | 2.17 ms | 2.17 ms – 2.17 ms | 2.18 ms | 2.34 ms | 2.21x |
| kysely (pg) | 2.36 ms | 2.36 ms – 2.37 ms | 2.37 ms | 2.56 ms | 2.40x |
| knex (pg) | 2.40 ms | 2.39 ms – 2.40 ms | 2.41 ms | 2.69 ms | 2.44x |
| drizzle (pg) | 3.33 ms | 3.31 ms – 3.40 ms | 3.40 ms | 3.69 ms | 3.39x |
| prisma (pg) | 3.80 ms | 3.78 ms – 3.88 ms | 3.83 ms | 4.22 ms | 3.87x |

### write.insert_patrons
bulk insert of 200 patrons

```sql
insert into patrons (name, email) select * from unnest($1::text[], $2::text[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| pg (pg) | 929.2 µs | 928.7 µs – 932.0 µs | 1.05 ms | 1.17 ms | 1.00x |
| bun (bun-sql) | 930.0 µs | 923.1 µs – 1.05 ms | 1.04 ms | 1.17 ms | 1.00x (tie) |
| knex (pg) | 1.10 ms | 1.05 ms – 1.11 ms | 1.33 ms | 1.59 ms | 1.19x |
| reylo (bun-sql) | 1.17 ms | 1.16 ms – 1.21 ms | 1.46 ms | 1.81 ms | 1.26x |
| reylo (pg) | 1.19 ms | 1.12 ms – 1.26 ms | 1.42 ms | 1.89 ms | 1.28x |
| kysely (pg) | 1.25 ms | 1.17 ms – 1.30 ms | 1.67 ms | 1.99 ms | 1.34x |
| kysely (bun-sql) | 1.26 ms | 1.19 ms – 1.27 ms | 1.63 ms | 2.07 ms | 1.36x |
| drizzle (bun-sql) | 1.58 ms | 1.57 ms – 1.64 ms | 1.88 ms | 3.84 ms | 1.70x |
| drizzle (pg) | 1.90 ms | 1.84 ms – 2.11 ms | 2.37 ms | 4.26 ms | 2.05x |
| prisma (pg) | 3.89 ms | 3.55 ms – 4.09 ms | 5.10 ms | 8.05 ms | 4.19x |

### write.checkin_tickets
50 ticket status updates

```sql
update tickets set status = 'used' where id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 3.31 ms | 3.18 ms – 3.33 ms | 3.36 ms | 3.98 ms | 1.00x |
| reylo (bun-sql) | 3.32 ms | 3.16 ms – 3.41 ms | 3.31 ms | 4.22 ms | 1.00x (tie) |
| kysely (bun-sql) | 3.53 ms | 3.52 ms – 3.59 ms | 3.49 ms | 5.31 ms | 1.07x |
| pg (pg) | 3.54 ms | 3.50 ms – 3.64 ms | 3.61 ms | 4.05 ms | 1.07x |
| drizzle (bun-sql) | 3.63 ms | 3.43 ms – 3.69 ms | 3.56 ms | 5.72 ms | 1.09x |
| kysely (pg) | 3.64 ms | 3.11 ms – 3.85 ms | 3.78 ms | 5.44 ms | 1.10x (tie) |
| reylo (pg) | 3.75 ms | 3.59 ms – 3.82 ms | 3.75 ms | 4.88 ms | 1.13x |
| knex (pg) | 3.85 ms | 3.20 ms – 3.90 ms | 3.85 ms | 4.81 ms | 1.16x (tie) |
| drizzle (pg) | 4.16 ms | 3.34 ms – 4.19 ms | 4.07 ms | 6.74 ms | 1.25x |
| prisma (pg) | 4.86 ms | 3.99 ms – 4.99 ms | 4.88 ms | 6.98 ms | 1.47x |

### write.scan_entry
50 entry checks + access_scans inserts

```sql
select exists (select 1 from tickets where id = $1 and status = 'valid') as allowed;
insert into access_scans (ticket_id, allowed) values ($1, $2)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 4.20 ms | 4.19 ms – 4.23 ms | 4.22 ms | 4.31 ms | 1.00x |
| reylo (bun-sql) | 4.41 ms | 4.27 ms – 4.56 ms | 4.44 ms | 4.77 ms | 1.05x |
| kysely (bun-sql) | 4.77 ms | 4.76 ms – 4.93 ms | 4.81 ms | 4.99 ms | 1.14x |
| drizzle (bun-sql) | 4.85 ms | 4.83 ms – 4.98 ms | 5.07 ms | 5.27 ms | 1.16x |
| pg (pg) | 5.07 ms | 5.07 ms – 5.17 ms | 5.10 ms | 5.22 ms | 1.21x |
| kysely (pg) | 5.22 ms | 4.55 ms – 5.24 ms | 5.26 ms | 5.48 ms | 1.24x |
| reylo (pg) | 5.25 ms | 4.92 ms – 5.42 ms | 5.29 ms | 5.41 ms | 1.25x |
| knex (pg) | 5.35 ms | 4.78 ms – 5.35 ms | 5.39 ms | 5.60 ms | 1.27x |
| drizzle (pg) | 5.91 ms | 4.98 ms – 6.05 ms | 5.96 ms | 6.16 ms | 1.41x |
| prisma (pg) | 6.53 ms | 5.60 ms – 6.66 ms | 6.61 ms | 6.91 ms | 1.56x |

### write.upsert_patrons
20 single-row upserts on existing emails (insert ... on conflict do update)

```sql
insert into patrons (name, email) values ($1, $2)
on conflict (email) do update set name = excluded.name
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 1.34 ms | 1.33 ms – 1.52 ms | 1.35 ms | 1.41 ms | 1.00x |
| reylo (bun-sql) | 1.37 ms | 1.25 ms – 1.42 ms | 1.36 ms | 1.57 ms | 1.02x (tie) |
| pg (pg) | 1.46 ms | 1.41 ms – 1.49 ms | 1.50 ms | 1.58 ms | 1.09x (tie) |
| kysely (bun-sql) | 1.47 ms | 1.46 ms – 1.47 ms | 1.48 ms | 1.66 ms | 1.10x (tie) |
| drizzle (bun-sql) | 1.49 ms | 1.41 ms – 1.49 ms | 1.49 ms | 1.62 ms | 1.11x (tie) |
| reylo (pg) | 1.49 ms | 1.46 ms – 1.57 ms | 1.58 ms | 1.70 ms | 1.12x (tie) |
| kysely (pg) | 1.53 ms | 1.32 ms – 1.62 ms | 1.61 ms | 1.77 ms | 1.15x (tie) |
| knex (pg) | 1.57 ms | 1.27 ms – 1.58 ms | 1.58 ms | 1.75 ms | 1.17x (tie) |
| drizzle (pg) | 1.73 ms | 1.39 ms – 1.75 ms | 1.77 ms | 1.89 ms | 1.29x (tie) |
| prisma (pg) | 1.87 ms | 1.56 ms – 1.91 ms | 1.89 ms | 2.09 ms | 1.40x |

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
| bun (bun-sql) | 3.33 ms | 3.32 ms – 3.64 ms | 3.35 ms | 3.53 ms | 1.00x |
| kysely (bun-sql) | 3.51 ms | 3.51 ms – 3.52 ms | 3.57 ms | 3.92 ms | 1.06x (tie) |
| reylo (bun-sql) | 3.53 ms | 3.37 ms – 3.53 ms | 3.58 ms | 3.88 ms | 1.06x (tie) |
| drizzle (bun-sql) | 3.71 ms | 3.70 ms – 3.71 ms | 3.76 ms | 4.07 ms | 1.11x |
| pg (pg) | 3.79 ms | 3.77 ms – 3.89 ms | 3.80 ms | 4.04 ms | 1.14x |
| kysely (pg) | 3.99 ms | 3.74 ms – 4.01 ms | 4.04 ms | 4.45 ms | 1.20x |
| reylo (pg) | 4.04 ms | 3.87 ms – 4.06 ms | 4.09 ms | 4.30 ms | 1.21x |
| drizzle (pg) | 4.32 ms | 4.04 ms – 4.43 ms | 4.40 ms | 4.66 ms | 1.30x |
| knex (pg) | 4.37 ms | 4.14 ms – 4.37 ms | 4.47 ms | 4.86 ms | 1.31x |
| prisma (pg) | 5.71 ms | 5.60 ms – 6.06 ms | 5.92 ms | 6.25 ms | 1.72x |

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
| bun (bun-sql) | 1.65 ms | 1.63 ms – 2.54 ms | 1.66 ms | 1.84 ms | 1.00x |
| reylo (bun-sql) | 1.68 ms | 1.68 ms – 1.78 ms | 1.69 ms | 1.89 ms | 1.02x (tie) |
| kysely (bun-sql) | 1.78 ms | 1.77 ms – 1.78 ms | 1.79 ms | 2.03 ms | 1.08x (tie) |
| pg (pg) | 1.78 ms | 1.78 ms – 1.79 ms | 1.79 ms | 1.97 ms | 1.08x (tie) |
| drizzle (bun-sql) | 1.87 ms | 1.86 ms – 1.87 ms | 1.89 ms | 2.08 ms | 1.13x (tie) |
| reylo (pg) | 1.89 ms | 1.89 ms – 1.89 ms | 1.91 ms | 2.10 ms | 1.14x (tie) |
| kysely (pg) | 1.99 ms | 1.98 ms – 2.00 ms | 2.01 ms | 2.25 ms | 1.21x (tie) |
| drizzle (pg) | 2.16 ms | 2.16 ms – 2.17 ms | 2.20 ms | 2.47 ms | 1.31x (tie) |
| knex (pg) | 2.23 ms | 2.23 ms – 2.24 ms | 2.26 ms | 2.54 ms | 1.35x (tie) |
| prisma (pg) | 2.97 ms | 2.92 ms – 3.28 ms | 2.99 ms | 3.39 ms | 1.80x |

### concurrent.patron_lookups
50 primary-key lookups issued at once, queued on a pool of 10

```sql
select * from patrons where id = $1 (50 in parallel)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| prisma (pg) | 233.8 µs | 233.6 µs – 281.7 µs | 232.3 µs | 601.1 µs | 1.00x |
| bun (bun-sql) | 234.7 µs | 234.5 µs – 253.6 µs | 245.0 µs | 266.8 µs | 1.00x (tie) |
| reylo (bun-sql) | 287.0 µs | 285.6 µs – 293.6 µs | 291.0 µs | 474.8 µs | 1.23x |
| pg (pg) | 393.4 µs | 393.1 µs – 398.9 µs | 395.6 µs | 662.4 µs | 1.68x |
| kysely (bun-sql) | 437.9 µs | 437.1 µs – 438.1 µs | 438.8 µs | 704.7 µs | 1.87x |
| reylo (pg) | 443.8 µs | 443.1 µs – 443.9 µs | 443.3 µs | 762.1 µs | 1.90x |
| kysely (pg) | 473.7 µs | 470.3 µs – 477.9 µs | 467.6 µs | 805.2 µs | 2.03x |
| drizzle (bun-sql) | 482.1 µs | 476.5 µs – 482.2 µs | 485.1 µs | 675.2 µs | 2.06x |
| knex (pg) | 517.4 µs | 515.0 µs – 595.0 µs | 510.1 µs | 906.1 µs | 2.21x |
| drizzle (pg) | 676.5 µs | 668.8 µs – 680.0 µs | 669.7 µs | 1.01 ms | 2.89x |

### Overall
Average finishing position across all scenarios, ordered by each scenario's median time (1.0 would mean first in every one).

| adapter | avg position | scenarios |
| --- | --- | --- |
| bun (bun-sql) | 1.2 | 19/19 |
| kysely (bun-sql) | 3.3 | 19/19 |
| pg (pg) | 3.7 | 19/19 |
| reylo (bun-sql) | 5.2 | 19/19 |
| reylo (pg) | 5.4 | 19/19 |
| drizzle (bun-sql) | 5.9 | 19/19 |
| kysely (pg) | 6.3 | 19/19 |
| knex (pg) | 6.5 | 19/19 |
| drizzle (pg) | 8.6 | 19/19 |
| prisma (pg) | 8.9 | 19/19 |

### Head-to-Head Win Rate
Each adapter is compared with every other adapter in every scenario. A matchup is a win when the adapter's median is lower; when the min–max ranges overlap, it counts as half a win. The rate is wins divided by matchups.

| adapter | wins | matchups | win rate |
| --- | --- | --- | --- |
| bun (bun-sql) | 148.5 | 171 | 86.8% |
| kysely (bun-sql) | 124 | 171 | 72.5% |
| pg (pg) | 104.5 | 171 | 61.1% |
| reylo (bun-sql) | 95 | 171 | 55.6% |
| reylo (pg) | 85.5 | 171 | 50.0% |
| drizzle (bun-sql) | 79 | 171 | 46.2% |
| kysely (pg) | 76.5 | 171 | 44.7% |
| knex (pg) | 73 | 171 | 42.7% |
| drizzle (pg) | 39 | 171 | 22.8% |
| prisma (pg) | 30 | 171 | 17.5% |

### Position Points
Each scenario awards points by finishing position: 10 points for 1st, 9 for 2nd, down to 1 for last. The total is summed across all 19 scenarios.

| adapter | points | max |
| --- | --- | --- |
| bun (bun-sql) | 186 | 190 |
| kysely (bun-sql) | 146 | 190 |
| pg (pg) | 138 | 190 |
| reylo (bun-sql) | 111 | 190 |
| reylo (pg) | 107 | 190 |
| drizzle (bun-sql) | 97 | 190 |
| kysely (pg) | 90 | 190 |
| knex (pg) | 86 | 190 |
| drizzle (pg) | 45 | 190 |
| prisma (pg) | 39 | 190 |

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
