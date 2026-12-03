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
| `reylo (pg)` | Reylo: SQL files imported as typed queries, run on `pg` (`src/adapters/reylo/*.sql`) | `reylo:0.10.0`, `pg:8.23.1` |
| `reylo (bun-sql)` | Reylo's SQL files, run on Bun's SQL driver | `reylo:0.10.0`, `bun:1.4.5` |
| `drizzle (pg)` | Drizzle ORM on `pg`, with relational queries | `drizzle-orm:0.45.4`, `pg:8.23.1` |
| `drizzle (bun-sql)` | Drizzle ORM on Bun's SQL driver, with relational queries | `drizzle-orm:0.45.4`, `bun:1.4.5` |
| `knex (pg)` | Knex query builder | `knex:3.3.0`, `pg:8.23.1` |
| `prisma (pg)` | Prisma with `@prisma/adapter-pg` | `@prisma/client:7.10.1`, `@prisma/adapter-pg:7.10.1`, `pg:8.23.1` |

<!-- adapters:end -->

## Results

<!-- results:start -->

Run on 2026-12-03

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
| bun (bun-sql) | 846.3 µs | 843.2 µs – 846.4 µs | 837.5 µs | 1.71 ms | 1.00x |
| reylo (bun-sql) | 1.02 ms | 1.01 ms – 1.37 ms | 1.04 ms | 2.04 ms | 1.20x |
| kysely (bun-sql) | 1.04 ms | 1.03 ms – 1.05 ms | 1.04 ms | 1.87 ms | 1.23x |
| drizzle (bun-sql) | 1.17 ms | 1.17 ms – 1.22 ms | 1.21 ms | 2.24 ms | 1.39x |
| pg (pg) | 1.22 ms | 1.22 ms – 1.24 ms | 1.24 ms | 2.39 ms | 1.44x |
| kysely (pg) | 1.37 ms | 1.36 ms – 1.76 ms | 1.42 ms | 2.80 ms | 1.61x |
| reylo (pg) | 1.43 ms | 1.42 ms – 1.48 ms | 1.50 ms | 2.91 ms | 1.69x |
| knex (pg) | 1.45 ms | 1.45 ms – 1.70 ms | 1.52 ms | 3.02 ms | 1.71x |
| drizzle (pg) | 1.61 ms | 1.60 ms – 1.70 ms | 1.69 ms | 3.11 ms | 1.90x |
| prisma (pg) | 1.90 ms | 1.87 ms – 1.96 ms | 1.97 ms | 3.50 ms | 2.24x |

### read.events_list
200 events ordered by start date

```sql
select * from events order by starts_at limit 200
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 7.80 ms | 7.68 ms – 8.08 ms | 7.86 ms | 8.94 ms | 1.00x |
| reylo (pg) | 7.86 ms | 7.84 ms – 8.27 ms | 7.95 ms | 8.64 ms | 1.01x (tie) |
| pg (pg) | 7.89 ms | 7.74 ms – 8.48 ms | 8.01 ms | 8.76 ms | 1.01x (tie) |
| kysely (bun-sql) | 7.94 ms | 7.86 ms – 8.08 ms | 8.00 ms | 8.99 ms | 1.02x (tie) |
| kysely (pg) | 7.99 ms | 7.84 ms – 8.53 ms | 8.11 ms | 8.72 ms | 1.02x (tie) |
| knex (pg) | 8.24 ms | 8.00 ms – 9.47 ms | 8.34 ms | 8.94 ms | 1.06x (tie) |
| drizzle (bun-sql) | 8.29 ms | 8.27 ms – 8.45 ms | 8.36 ms | 9.16 ms | 1.06x |
| prisma (pg) | 8.41 ms | 8.38 ms – 8.44 ms | 8.54 ms | 8.94 ms | 1.08x |
| reylo (bun-sql) | 8.41 ms | 8.21 ms – 9.14 ms | 8.52 ms | 8.97 ms | 1.08x |
| drizzle (pg) | 8.49 ms | 8.42 ms – 8.90 ms | 8.63 ms | 9.64 ms | 1.09x |

### aggregate.revenue_per_event
join + GROUP BY over all tickets

```sql
select e.id, e.title, count(t.id) as tickets, sum(t.price_cents) as revenue
from events e join tickets t on t.event_id = e.id
group by e.id, e.title order by revenue desc
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 190.04 ms | 189.21 ms – 193.35 ms | 191.81 ms | 193.80 ms | 1.00x |
| kysely (bun-sql) | 195.90 ms | 194.13 ms – 204.33 ms | 197.35 ms | 200.44 ms | 1.03x |
| prisma (pg) | 203.57 ms | 202.45 ms – 204.28 ms | 207.33 ms | 208.33 ms | 1.07x |
| knex (pg) | 203.80 ms | 200.07 ms – 210.68 ms | 205.53 ms | 209.53 ms | 1.07x |
| kysely (pg) | 204.38 ms | 198.17 ms – 207.57 ms | 207.41 ms | 208.54 ms | 1.08x |
| pg (pg) | 205.99 ms | 200.77 ms – 207.40 ms | 213.56 ms | 216.71 ms | 1.08x |
| reylo (pg) | 207.64 ms | 205.92 ms – 209.24 ms | 209.52 ms | 213.69 ms | 1.09x |
| drizzle (bun-sql) | 209.58 ms | 206.75 ms – 210.68 ms | 211.07 ms | 212.32 ms | 1.10x |
| reylo (bun-sql) | 212.01 ms | 209.52 ms – 218.55 ms | 213.20 ms | 217.24 ms | 1.12x |
| drizzle (pg) | 214.48 ms | 210.97 ms – 226.13 ms | 215.00 ms | 216.92 ms | 1.13x |

### aggregate.revenue_per_ticket
join with every ticket returned as its own row (no GROUP BY, ~50k rows)

```sql
select e.id, e.title, t.id as ticket_id, t.price_cents
from events e join tickets t on t.event_id = e.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 104.37 ms | 103.94 ms – 104.41 ms | 104.61 ms | 106.36 ms | 1.00x |
| kysely (bun-sql) | 111.15 ms | 111.14 ms – 112.35 ms | 112.76 ms | 113.98 ms | 1.07x |
| kysely (pg) | 113.07 ms | 110.99 ms – 113.56 ms | 113.37 ms | 114.95 ms | 1.08x |
| pg (pg) | 113.67 ms | 110.90 ms – 128.90 ms | 113.60 ms | 116.03 ms | 1.09x |
| knex (pg) | 113.84 ms | 111.04 ms – 115.29 ms | 114.84 ms | 115.42 ms | 1.09x |
| reylo (pg) | 116.54 ms | 113.22 ms – 131.91 ms | 117.67 ms | 119.12 ms | 1.12x |
| prisma (pg) | 129.64 ms | 126.43 ms – 129.78 ms | 129.47 ms | 131.83 ms | 1.24x |
| drizzle (bun-sql) | 133.68 ms | 133.46 ms – 135.80 ms | 134.65 ms | 135.33 ms | 1.28x |
| drizzle (pg) | 141.93 ms | 141.28 ms – 146.58 ms | 145.03 ms | 146.79 ms | 1.36x |
| reylo (bun-sql) | 154.45 ms | 152.95 ms – 156.61 ms | 156.28 ms | 159.82 ms | 1.48x |

### aggregate.sales_by_day
tickets and revenue per day, excluding refunds

```sql
select date_trunc('day', t.created_at) as day, count(t.id) as tickets, sum(t.price_cents) as revenue
from tickets t where t.status <> 'refunded'
group by day order by day
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| pg (pg) | 54.16 ms | 53.98 ms – 59.03 ms | 54.10 ms | 55.26 ms | 1.00x |
| bun (bun-sql) | 54.80 ms | 54.41 ms – 57.01 ms | 54.93 ms | 55.52 ms | 1.01x (tie) |
| reylo (pg) | 54.97 ms | 54.37 ms – 55.36 ms | 55.03 ms | 55.93 ms | 1.02x (tie) |
| drizzle (bun-sql) | 55.13 ms | 54.98 ms – 55.61 ms | 55.28 ms | 55.47 ms | 1.02x (tie) |
| drizzle (pg) | 55.23 ms | 54.20 ms – 55.94 ms | 55.36 ms | 55.57 ms | 1.02x (tie) |
| reylo (bun-sql) | 55.32 ms | 55.06 ms – 55.71 ms | 55.31 ms | 55.53 ms | 1.02x (tie) |
| prisma (pg) | 55.54 ms | 55.49 ms – 56.21 ms | 55.66 ms | 56.77 ms | 1.03x (tie) |
| knex (pg) | 55.55 ms | 55.48 ms – 56.01 ms | 55.77 ms | 56.85 ms | 1.03x (tie) |
| kysely (bun-sql) | 55.58 ms | 55.32 ms – 55.77 ms | 55.89 ms | 56.16 ms | 1.03x (tie) |
| kysely (pg) | 55.63 ms | 55.13 ms – 56.57 ms | 55.90 ms | 56.07 ms | 1.03x (tie) |

### paginate.tickets_keyset
20 keyset pages of 100 tickets

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 1.05 ms | 1.04 ms – 1.06 ms | 1.04 ms | 1.86 ms | 1.00x |
| kysely (bun-sql) | 1.19 ms | 1.18 ms – 1.20 ms | 1.19 ms | 1.83 ms | 1.13x |
| pg (pg) | 1.40 ms | 1.38 ms – 1.43 ms | 1.42 ms | 2.22 ms | 1.33x |
| drizzle (bun-sql) | 1.44 ms | 1.41 ms – 1.48 ms | 1.45 ms | 2.15 ms | 1.37x |
| kysely (pg) | 1.46 ms | 1.44 ms – 1.48 ms | 1.47 ms | 2.14 ms | 1.39x |
| knex (pg) | 1.47 ms | 1.46 ms – 1.51 ms | 1.47 ms | 2.20 ms | 1.40x |
| reylo (pg) | 1.51 ms | 1.50 ms – 1.55 ms | 1.52 ms | 2.14 ms | 1.43x |
| drizzle (pg) | 1.76 ms | 1.76 ms – 1.86 ms | 1.80 ms | 2.66 ms | 1.68x |
| reylo (bun-sql) | 1.80 ms | 1.78 ms – 1.84 ms | 1.66 ms | 3.15 ms | 1.71x |
| prisma (pg) | 1.91 ms | 1.89 ms – 1.92 ms | 1.94 ms | 2.58 ms | 1.82x |

### paginate.tickets_keyset_large
20 keyset pages of 1,000 tickets (20k rows)

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 4.03 ms | 3.95 ms – 4.60 ms | 4.08 ms | 4.82 ms | 1.00x |
| kysely (bun-sql) | 4.19 ms | 4.15 ms – 4.25 ms | 4.29 ms | 4.51 ms | 1.04x (tie) |
| pg (pg) | 5.77 ms | 5.63 ms – 6.33 ms | 5.85 ms | 6.05 ms | 1.43x |
| knex (pg) | 5.82 ms | 5.77 ms – 6.93 ms | 5.97 ms | 6.13 ms | 1.45x |
| kysely (pg) | 5.84 ms | 5.78 ms – 5.89 ms | 5.95 ms | 6.10 ms | 1.45x |
| drizzle (bun-sql) | 6.01 ms | 5.95 ms – 6.27 ms | 6.13 ms | 6.32 ms | 1.49x |
| reylo (pg) | 6.10 ms | 6.08 ms – 6.18 ms | 6.20 ms | 6.34 ms | 1.51x |
| drizzle (pg) | 7.72 ms | 7.72 ms – 9.64 ms | 7.86 ms | 8.19 ms | 1.92x |
| prisma (pg) | 9.02 ms | 9.01 ms – 9.15 ms | 9.25 ms | 9.78 ms | 2.24x |
| reylo (bun-sql) | 13.14 ms | 12.63 ms – 13.74 ms | 15.05 ms | 20.13 ms | 3.26x |

### search.fuzzy_patron
20 Levenshtein searches (fuzzystrmatch)

```sql
select id, name, levenshtein(name, $1) as distance from patrons
where levenshtein(name, $1) <= 3 order by distance, id limit 10
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| pg (pg) | 872.66 ms | 853.84 ms – 1017.66 ms | 875.16 ms | 919.23 ms | 1.00x |
| kysely (pg) | 879.12 ms | 862.50 ms – 999.31 ms | 882.73 ms | 884.51 ms | 1.01x (tie) |
| bun (bun-sql) | 882.53 ms | 857.74 ms – 1034.54 ms | 887.11 ms | 897.18 ms | 1.01x (tie) |
| knex (pg) | 884.48 ms | 883.43 ms – 1003.09 ms | 890.63 ms | 895.90 ms | 1.01x (tie) |
| drizzle (pg) | 895.63 ms | 883.43 ms – 1007.72 ms | 899.41 ms | 930.54 ms | 1.03x (tie) |
| prisma (pg) | 898.89 ms | 877.60 ms – 1004.09 ms | 900.52 ms | 907.05 ms | 1.03x (tie) |
| reylo (pg) | 919.10 ms | 869.53 ms – 995.88 ms | 933.89 ms | 953.48 ms | 1.05x (tie) |
| drizzle (bun-sql) | 1010.01 ms | 887.01 ms – 1030.64 ms | 1024.46 ms | 1024.51 ms | 1.16x (tie) |
| kysely (bun-sql) | 1010.92 ms | 874.36 ms – 1049.99 ms | 1012.08 ms | 1013.47 ms | 1.16x (tie) |
| reylo (bun-sql) | 1014.38 ms | 884.09 ms – 1022.85 ms | 1017.89 ms | 1019.70 ms | 1.16x (tie) |

### fetch.tickets_export
all ~50k tickets joined with their event title, in one query

```sql
select t.id, t.patron_id, t.event_id, e.title, t.zone, t.price_cents, t.status, t.created_at
from tickets t join events e on e.id = t.event_id order by t.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 197.24 ms | 192.80 ms – 217.40 ms | 198.45 ms | 200.45 ms | 1.00x |
| kysely (bun-sql) | 237.38 ms | 225.66 ms – 253.45 ms | 243.43 ms | 245.28 ms | 1.20x |
| drizzle (bun-sql) | 285.05 ms | 280.11 ms – 290.80 ms | 289.56 ms | 292.07 ms | 1.45x |
| reylo (pg) | 288.72 ms | 279.07 ms – 325.22 ms | 291.49 ms | 298.10 ms | 1.46x |
| knex (pg) | 315.83 ms | 310.30 ms – 323.14 ms | 319.40 ms | 319.83 ms | 1.60x |
| kysely (pg) | 319.41 ms | 315.91 ms – 331.79 ms | 321.70 ms | 326.95 ms | 1.62x |
| pg (pg) | 319.56 ms | 308.53 ms – 330.15 ms | 324.34 ms | 330.19 ms | 1.62x |
| drizzle (pg) | 324.91 ms | 324.62 ms – 335.60 ms | 326.98 ms | 329.93 ms | 1.65x |
| reylo (bun-sql) | 335.77 ms | 334.88 ms – 338.36 ms | 338.97 ms | 349.35 ms | 1.70x |
| prisma (pg) | 712.08 ms | 702.21 ms – 739.13 ms | 727.18 ms | 729.76 ms | 3.61x |

### join.patrons_tickets_events
patrons joined with their tickets and each ticket's event, one row per ticket (~50k rows)

```sql
select p.id as patron_id, p.name, t.id as ticket_id, t.price_cents, e.id as event_id, e.title
from patrons p join tickets t on t.patron_id = p.id
join events e on e.id = t.event_id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| kysely (bun-sql) | 92.74 ms | 90.20 ms – 99.11 ms | 93.17 ms | 95.89 ms | 1.00x |
| bun (bun-sql) | 101.59 ms | 92.85 ms – 105.96 ms | 104.35 ms | 106.68 ms | 1.10x (tie) |
| knex (pg) | 128.84 ms | 119.66 ms – 133.72 ms | 134.14 ms | 134.83 ms | 1.39x |
| drizzle (bun-sql) | 129.14 ms | 126.98 ms – 133.14 ms | 130.26 ms | 130.72 ms | 1.39x |
| pg (pg) | 129.97 ms | 125.68 ms – 136.45 ms | 133.60 ms | 134.89 ms | 1.40x |
| kysely (pg) | 131.70 ms | 131.61 ms – 147.63 ms | 136.52 ms | 141.44 ms | 1.42x |
| prisma (pg) | 135.41 ms | 135.38 ms – 138.42 ms | 138.76 ms | 146.81 ms | 1.46x |
| reylo (pg) | 137.43 ms | 132.50 ms – 152.66 ms | 140.83 ms | 148.37 ms | 1.48x |
| drizzle (pg) | 165.60 ms | 165.59 ms – 168.86 ms | 169.80 ms | 174.74 ms | 1.79x |
| reylo (bun-sql) | 167.08 ms | 165.55 ms – 167.75 ms | 170.53 ms | 172.91 ms | 1.80x |

### nplus1.events_tickets
1 + 20 queries: events, then tickets per event

```sql
select * from events where id = any($1::int[]);
-- then, once per event:
select * from tickets where event_id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 391.1 µs | 382.6 µs – 416.3 µs | 401.2 µs | 526.1 µs | 1.00x |
| kysely (bun-sql) | 495.2 µs | 467.4 µs – 685.3 µs | 507.7 µs | 708.1 µs | 1.27x |
| reylo (bun-sql) | 510.5 µs | 500.5 µs – 537.3 µs | 511.1 µs | 892.4 µs | 1.31x |
| drizzle (bun-sql) | 585.1 µs | 581.6 µs – 596.5 µs | 602.2 µs | 790.0 µs | 1.50x |
| pg (pg) | 612.2 µs | 609.3 µs – 660.2 µs | 616.5 µs | 1.16 ms | 1.57x |
| kysely (pg) | 645.5 µs | 639.7 µs – 657.3 µs | 644.3 µs | 1.25 ms | 1.65x |
| knex (pg) | 672.5 µs | 668.7 µs – 672.7 µs | 680.8 µs | 1.31 ms | 1.72x |
| reylo (pg) | 682.3 µs | 681.6 µs – 699.8 µs | 691.8 µs | 1.29 ms | 1.74x |
| drizzle (pg) | 842.0 µs | 837.2 µs – 854.9 µs | 847.4 µs | 1.45 ms | 2.15x |
| prisma (pg) | 867.3 µs | 856.0 µs – 931.1 µs | 862.4 µs | 1.64 ms | 2.22x |

### eager.events_tickets
1 query: 20 events joined with their tickets

```sql
select e.id, e.title, t.id as ticket_id, t.zone, t.price_cents
from events e left join tickets t on t.event_id = e.id
where e.id = any($1::int[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 43.7 µs | 43.5 µs – 43.9 µs | 43.5 µs | 60.7 µs | 1.00x |
| reylo (bun-sql) | 56.7 µs | 56.0 µs – 76.5 µs | 55.6 µs | 85.0 µs | 1.30x |
| kysely (bun-sql) | 68.8 µs | 67.1 µs – 90.4 µs | 69.2 µs | 113.6 µs | 1.57x |
| pg (pg) | 77.9 µs | 77.1 µs – 78.9 µs | 78.9 µs | 103.0 µs | 1.78x |
| reylo (pg) | 83.6 µs | 83.5 µs – 88.2 µs | 85.2 µs | 107.3 µs | 1.91x |
| knex (pg) | 92.6 µs | 90.0 µs – 95.7 µs | 95.2 µs | 132.5 µs | 2.12x |
| kysely (pg) | 98.1 µs | 96.7 µs – 100.3 µs | 98.8 µs | 148.3 µs | 2.25x |
| drizzle (bun-sql) | 106.9 µs | 106.6 µs – 110.8 µs | 109.5 µs | 191.8 µs | 2.45x |
| prisma (pg) | 137.1 µs | 136.7 µs – 143.7 µs | 138.6 µs | 203.8 µs | 3.14x |
| drizzle (pg) | 146.0 µs | 143.1 µs – 149.9 µs | 148.3 µs | 256.7 µs | 3.34x |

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
| bun (bun-sql) | 1.01 ms | 1.01 ms – 1.01 ms | 1.02 ms | 1.13 ms | 1.00x |
| reylo (bun-sql) | 1.10 ms | 1.08 ms – 1.22 ms | 1.13 ms | 1.32 ms | 1.09x |
| kysely (bun-sql) | 1.38 ms | 1.33 ms – 1.54 ms | 1.42 ms | 1.70 ms | 1.37x |
| pg (pg) | 2.21 ms | 2.18 ms – 2.27 ms | 2.26 ms | 2.41 ms | 2.19x |
| drizzle (bun-sql) | 2.23 ms | 2.21 ms – 2.28 ms | 2.31 ms | 2.69 ms | 2.21x |
| reylo (pg) | 2.34 ms | 2.29 ms – 2.42 ms | 2.42 ms | 2.92 ms | 2.32x |
| kysely (pg) | 2.43 ms | 2.41 ms – 2.46 ms | 2.49 ms | 2.72 ms | 2.41x |
| knex (pg) | 2.51 ms | 2.45 ms – 2.52 ms | 2.57 ms | 2.90 ms | 2.49x |
| drizzle (pg) | 3.43 ms | 3.43 ms – 3.53 ms | 3.54 ms | 3.94 ms | 3.40x |
| prisma (pg) | 3.44 ms | 3.38 ms – 3.63 ms | 3.60 ms | 4.06 ms | 3.41x |

### write.insert_patrons
bulk insert of 200 patrons

```sql
insert into patrons (name, email) select * from unnest($1::text[], $2::text[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 921.5 µs | 912.8 µs – 933.3 µs | 1.03 ms | 1.21 ms | 1.00x |
| pg (pg) | 941.0 µs | 932.9 µs – 1.00 ms | 1.04 ms | 1.22 ms | 1.02x (tie) |
| reylo (bun-sql) | 975.6 µs | 955.2 µs – 1.02 ms | 1.12 ms | 1.36 ms | 1.06x |
| reylo (pg) | 993.2 µs | 984.3 µs – 1.10 ms | 1.18 ms | 1.39 ms | 1.08x |
| knex (pg) | 1.13 ms | 1.11 ms – 1.19 ms | 1.38 ms | 1.71 ms | 1.23x |
| kysely (bun-sql) | 1.21 ms | 1.19 ms – 1.23 ms | 1.57 ms | 2.10 ms | 1.31x |
| kysely (pg) | 1.22 ms | 1.17 ms – 1.24 ms | 1.63 ms | 2.16 ms | 1.32x |
| drizzle (bun-sql) | 1.61 ms | 1.60 ms – 1.79 ms | 1.95 ms | 4.03 ms | 1.75x |
| drizzle (pg) | 1.96 ms | 1.94 ms – 1.98 ms | 2.38 ms | 4.36 ms | 2.13x |
| prisma (pg) | 4.24 ms | 4.17 ms – 4.24 ms | 5.45 ms | 9.70 ms | 4.60x |

### write.checkin_tickets
50 ticket status updates

```sql
update tickets set status = 'used' where id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| reylo (bun-sql) | 3.20 ms | 3.13 ms – 3.34 ms | 3.31 ms | 3.99 ms | 1.00x |
| bun (bun-sql) | 3.26 ms | 3.20 ms – 3.26 ms | 3.30 ms | 3.82 ms | 1.02x (tie) |
| kysely (bun-sql) | 3.51 ms | 3.51 ms – 3.65 ms | 3.48 ms | 6.04 ms | 1.10x |
| pg (pg) | 3.59 ms | 3.57 ms – 3.74 ms | 3.63 ms | 4.24 ms | 1.12x |
| drizzle (bun-sql) | 3.60 ms | 3.59 ms – 3.64 ms | 3.59 ms | 5.73 ms | 1.12x |
| reylo (pg) | 3.71 ms | 3.67 ms – 3.74 ms | 3.75 ms | 4.57 ms | 1.16x |
| kysely (pg) | 3.75 ms | 3.70 ms – 3.80 ms | 3.77 ms | 5.61 ms | 1.17x |
| knex (pg) | 3.88 ms | 3.85 ms – 4.19 ms | 3.87 ms | 5.20 ms | 1.21x |
| drizzle (pg) | 4.15 ms | 3.90 ms – 4.20 ms | 4.05 ms | 7.30 ms | 1.29x |
| prisma (pg) | 4.89 ms | 4.66 ms – 4.90 ms | 4.88 ms | 6.40 ms | 1.53x |

### write.scan_entry
50 entry checks + access_scans inserts

```sql
select exists (select 1 from tickets where id = $1 and status = 'valid') as allowed;
insert into access_scans (ticket_id, allowed) values ($1, $2)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 4.19 ms | 4.14 ms – 4.37 ms | 4.23 ms | 4.32 ms | 1.00x |
| reylo (bun-sql) | 4.47 ms | 4.32 ms – 4.57 ms | 4.50 ms | 4.82 ms | 1.07x (tie) |
| kysely (bun-sql) | 4.76 ms | 4.70 ms – 4.77 ms | 4.83 ms | 5.11 ms | 1.14x |
| drizzle (bun-sql) | 5.02 ms | 4.96 ms – 5.26 ms | 5.08 ms | 5.37 ms | 1.20x |
| pg (pg) | 5.08 ms | 4.97 ms – 5.25 ms | 5.11 ms | 5.42 ms | 1.21x |
| kysely (pg) | 5.30 ms | 5.27 ms – 5.33 ms | 5.42 ms | 5.65 ms | 1.26x |
| reylo (pg) | 5.34 ms | 5.33 ms – 5.51 ms | 5.39 ms | 5.63 ms | 1.27x |
| knex (pg) | 5.39 ms | 5.27 ms – 5.40 ms | 5.49 ms | 5.81 ms | 1.29x |
| drizzle (pg) | 5.90 ms | 5.66 ms – 6.00 ms | 5.95 ms | 6.21 ms | 1.41x |
| prisma (pg) | 6.50 ms | 6.47 ms – 6.56 ms | 6.63 ms | 6.96 ms | 1.55x |

### write.upsert_patrons
20 single-row upserts on existing emails (insert ... on conflict do update)

```sql
insert into patrons (name, email) values ($1, $2)
on conflict (email) do update set name = excluded.name
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 1.24 ms | 1.23 ms – 1.31 ms | 1.32 ms | 1.40 ms | 1.00x |
| reylo (bun-sql) | 1.34 ms | 1.27 ms – 1.35 ms | 1.37 ms | 1.46 ms | 1.08x (tie) |
| kysely (bun-sql) | 1.46 ms | 1.44 ms – 1.46 ms | 1.49 ms | 1.68 ms | 1.17x |
| pg (pg) | 1.47 ms | 1.45 ms – 1.50 ms | 1.50 ms | 1.58 ms | 1.18x |
| drizzle (bun-sql) | 1.48 ms | 1.47 ms – 1.48 ms | 1.49 ms | 1.65 ms | 1.19x |
| reylo (pg) | 1.53 ms | 1.53 ms – 1.59 ms | 1.55 ms | 1.74 ms | 1.23x |
| knex (pg) | 1.56 ms | 1.54 ms – 1.57 ms | 1.60 ms | 1.76 ms | 1.25x |
| kysely (pg) | 1.58 ms | 1.57 ms – 1.59 ms | 1.60 ms | 1.81 ms | 1.28x |
| drizzle (pg) | 1.62 ms | 1.61 ms – 1.65 ms | 1.72 ms | 1.96 ms | 1.31x |
| prisma (pg) | 1.81 ms | 1.74 ms – 1.87 ms | 1.88 ms | 2.09 ms | 1.46x |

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
| bun (bun-sql) | 3.37 ms | 3.28 ms – 3.39 ms | 3.41 ms | 3.64 ms | 1.00x |
| reylo (bun-sql) | 3.54 ms | 3.53 ms – 3.75 ms | 3.60 ms | 3.99 ms | 1.05x |
| kysely (bun-sql) | 3.62 ms | 3.61 ms – 3.91 ms | 3.68 ms | 4.07 ms | 1.08x |
| drizzle (bun-sql) | 3.79 ms | 3.77 ms – 3.85 ms | 3.86 ms | 4.23 ms | 1.13x |
| pg (pg) | 3.87 ms | 3.84 ms – 3.95 ms | 3.91 ms | 4.10 ms | 1.15x |
| reylo (pg) | 4.09 ms | 4.08 ms – 4.31 ms | 4.20 ms | 4.79 ms | 1.22x |
| kysely (pg) | 4.11 ms | 4.09 ms – 4.80 ms | 4.20 ms | 4.56 ms | 1.22x |
| drizzle (pg) | 4.40 ms | 4.40 ms – 6.72 ms | 4.53 ms | 4.98 ms | 1.31x |
| knex (pg) | 4.47 ms | 4.41 ms – 4.49 ms | 4.59 ms | 5.03 ms | 1.33x |
| prisma (pg) | 5.87 ms | 5.82 ms – 6.00 ms | 6.03 ms | 6.43 ms | 1.74x |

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
| bun (bun-sql) | 1.74 ms | 1.71 ms – 1.76 ms | 1.80 ms | 2.02 ms | 1.00x |
| reylo (bun-sql) | 1.77 ms | 1.75 ms – 1.79 ms | 1.82 ms | 2.04 ms | 1.02x (tie) |
| kysely (bun-sql) | 1.86 ms | 1.83 ms – 1.86 ms | 1.91 ms | 2.17 ms | 1.07x |
| pg (pg) | 1.86 ms | 1.86 ms – 1.86 ms | 1.90 ms | 2.11 ms | 1.07x |
| drizzle (bun-sql) | 1.94 ms | 1.93 ms – 2.32 ms | 2.01 ms | 2.20 ms | 1.11x |
| kysely (pg) | 2.06 ms | 2.05 ms – 2.23 ms | 2.12 ms | 2.50 ms | 1.18x |
| reylo (pg) | 2.06 ms | 2.00 ms – 2.33 ms | 2.11 ms | 2.39 ms | 1.18x |
| knex (pg) | 2.31 ms | 2.31 ms – 2.34 ms | 2.36 ms | 2.66 ms | 1.33x |
| drizzle (pg) | 2.34 ms | 2.32 ms – 2.65 ms | 2.41 ms | 2.75 ms | 1.35x |
| prisma (pg) | 3.04 ms | 3.02 ms – 3.11 ms | 3.10 ms | 3.66 ms | 1.74x |

### concurrent.patron_lookups
50 primary-key lookups issued at once, queued on a pool of 10

```sql
select * from patrons where id = $1 (50 in parallel)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 232.5 µs | 230.0 µs – 232.6 µs | 244.7 µs | 280.3 µs | 1.00x |
| prisma (pg) | 242.4 µs | 241.0 µs – 246.9 µs | 239.9 µs | 653.2 µs | 1.04x |
| reylo (bun-sql) | 323.2 µs | 321.0 µs – 368.9 µs | 325.8 µs | 601.1 µs | 1.39x |
| pg (pg) | 400.3 µs | 399.6 µs – 400.7 µs | 403.3 µs | 706.8 µs | 1.72x |
| kysely (bun-sql) | 448.6 µs | 447.0 µs – 457.4 µs | 451.3 µs | 736.9 µs | 1.93x |
| reylo (pg) | 486.9 µs | 482.1 µs – 500.6 µs | 481.6 µs | 889.8 µs | 2.09x |
| kysely (pg) | 487.8 µs | 485.2 µs – 496.5 µs | 482.5 µs | 859.4 µs | 2.10x |
| drizzle (bun-sql) | 492.6 µs | 485.6 µs – 495.6 µs | 496.5 µs | 720.8 µs | 2.12x |
| knex (pg) | 531.6 µs | 530.6 µs – 538.8 µs | 527.1 µs | 932.9 µs | 2.29x |
| drizzle (pg) | 690.2 µs | 688.5 µs – 690.8 µs | 691.3 µs | 1.10 ms | 2.97x |

### Overall
Average finishing position across all scenarios, ordered by each scenario's median time (1.0 would mean first in every one).

| adapter | avg position | scenarios |
| --- | --- | --- |
| bun (bun-sql) | 1.3 | 20/20 |
| kysely (bun-sql) | 3.5 | 20/20 |
| pg (pg) | 4.0 | 20/20 |
| reylo (bun-sql) | 5.3 | 20/20 |
| drizzle (bun-sql) | 5.6 | 20/20 |
| reylo (pg) | 6.0 | 20/20 |
| kysely (pg) | 6.0 | 20/20 |
| knex (pg) | 6.4 | 20/20 |
| prisma (pg) | 8.4 | 20/20 |
| drizzle (pg) | 8.6 | 20/20 |

### Head-to-Head Win Rate
Each adapter is compared with every other adapter in every scenario. A matchup is a win when the adapter's median is lower; when the min–max ranges overlap, it counts as half a win. The rate is wins divided by matchups.

| adapter | wins | matchups | win rate |
| --- | --- | --- | --- |
| bun (bun-sql) | 165 | 180 | 91.7% |
| kysely (bun-sql) | 127.5 | 180 | 70.8% |
| pg (pg) | 109 | 180 | 60.6% |
| reylo (bun-sql) | 102 | 180 | 56.7% |
| drizzle (bun-sql) | 90.5 | 180 | 50.3% |
| reylo (pg) | 83 | 180 | 46.1% |
| kysely (pg) | 81.5 | 180 | 45.3% |
| knex (pg) | 73 | 180 | 40.6% |
| prisma (pg) | 36 | 180 | 20.0% |
| drizzle (pg) | 32.5 | 180 | 18.1% |

### Position Points
Each scenario awards points by finishing position: 10 points for 1st, 9 for 2nd, down to 1 for last. The total is summed across all 20 scenarios.

| adapter | points | max |
| --- | --- | --- |
| bun (bun-sql) | 195 | 200 |
| kysely (bun-sql) | 150 | 200 |
| pg (pg) | 141 | 200 |
| reylo (bun-sql) | 114 | 200 |
| drizzle (bun-sql) | 108 | 200 |
| reylo (pg) | 101 | 200 |
| kysely (pg) | 99 | 200 |
| knex (pg) | 92 | 200 |
| prisma (pg) | 52 | 200 |
| drizzle (pg) | 48 | 200 |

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
