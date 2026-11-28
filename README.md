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

Run on 2026-11-28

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
| bun (bun-sql) | 846.2 µs | 830.4 µs – 919.2 µs | 837.3 µs | 1.74 ms | 1.00x |
| reylo (bun-sql) | 893.5 µs | 867.4 µs – 938.2 µs | 913.5 µs | 1.83 ms | 1.06x (tie) |
| kysely (bun-sql) | 1.07 ms | 1.02 ms – 1.13 ms | 1.09 ms | 1.88 ms | 1.27x |
| drizzle (bun-sql) | 1.16 ms | 1.16 ms – 1.22 ms | 1.18 ms | 2.35 ms | 1.37x |
| pg (pg) | 1.26 ms | 1.25 ms – 1.27 ms | 1.29 ms | 2.43 ms | 1.49x |
| reylo (pg) | 1.35 ms | 1.34 ms – 1.37 ms | 1.38 ms | 2.71 ms | 1.59x |
| kysely (pg) | 1.40 ms | 1.38 ms – 1.53 ms | 1.45 ms | 2.76 ms | 1.65x |
| knex (pg) | 1.46 ms | 1.40 ms – 1.49 ms | 1.51 ms | 2.99 ms | 1.72x |
| drizzle (pg) | 1.63 ms | 1.58 ms – 1.64 ms | 1.69 ms | 3.08 ms | 1.93x |
| prisma (pg) | 1.90 ms | 1.88 ms – 2.03 ms | 1.96 ms | 3.69 ms | 2.24x |

### read.events_list
200 events ordered by start date

```sql
select * from events order by starts_at limit 200
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 7.72 ms | 7.57 ms – 8.38 ms | 7.82 ms | 8.68 ms | 1.00x |
| drizzle (bun-sql) | 7.81 ms | 7.76 ms – 8.01 ms | 7.84 ms | 8.55 ms | 1.01x (tie) |
| pg (pg) | 7.85 ms | 7.83 ms – 8.23 ms | 7.86 ms | 8.96 ms | 1.02x (tie) |
| kysely (bun-sql) | 7.89 ms | 7.82 ms – 8.42 ms | 7.90 ms | 9.41 ms | 1.02x (tie) |
| kysely (pg) | 7.91 ms | 7.90 ms – 8.79 ms | 8.00 ms | 9.12 ms | 1.02x (tie) |
| reylo (bun-sql) | 8.00 ms | 7.88 ms – 8.19 ms | 8.10 ms | 8.42 ms | 1.04x (tie) |
| knex (pg) | 8.04 ms | 7.97 ms – 8.06 ms | 8.03 ms | 8.80 ms | 1.04x (tie) |
| reylo (pg) | 8.13 ms | 7.92 ms – 8.33 ms | 8.27 ms | 9.02 ms | 1.05x (tie) |
| drizzle (pg) | 8.18 ms | 8.16 ms – 8.36 ms | 8.31 ms | 9.09 ms | 1.06x (tie) |
| prisma (pg) | 8.23 ms | 8.05 ms – 8.35 ms | 8.37 ms | 8.78 ms | 1.07x (tie) |

### aggregate.revenue_per_event
join + GROUP BY over all tickets

```sql
select e.id, e.title, count(t.id) as tickets, sum(t.price_cents) as revenue
from events e join tickets t on t.event_id = e.id
group by e.id, e.title order by revenue desc
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 188.50 ms | 185.19 ms – 204.86 ms | 190.47 ms | 192.01 ms | 1.00x |
| kysely (bun-sql) | 194.81 ms | 194.21 ms – 209.99 ms | 196.54 ms | 201.97 ms | 1.03x (tie) |
| prisma (pg) | 200.00 ms | 199.25 ms – 209.54 ms | 203.80 ms | 210.28 ms | 1.06x (tie) |
| pg (pg) | 202.33 ms | 197.77 ms – 215.05 ms | 206.47 ms | 215.31 ms | 1.07x (tie) |
| knex (pg) | 203.09 ms | 200.59 ms – 214.63 ms | 208.40 ms | 210.51 ms | 1.08x (tie) |
| drizzle (bun-sql) | 203.25 ms | 198.48 ms – 203.39 ms | 204.53 ms | 206.52 ms | 1.08x (tie) |
| kysely (pg) | 203.68 ms | 201.05 ms – 205.76 ms | 204.13 ms | 211.47 ms | 1.08x (tie) |
| reylo (pg) | 203.79 ms | 199.51 ms – 213.48 ms | 207.18 ms | 209.36 ms | 1.08x (tie) |
| drizzle (pg) | 208.50 ms | 207.35 ms – 229.49 ms | 211.64 ms | 212.07 ms | 1.11x |
| reylo (bun-sql) | 215.27 ms | 207.74 ms – 216.95 ms | 211.18 ms | 220.83 ms | 1.14x |

### aggregate.revenue_per_ticket
join with every ticket returned as its own row (no GROUP BY, ~50k rows)

```sql
select e.id, e.title, t.id as ticket_id, t.price_cents
from events e join tickets t on t.event_id = e.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 105.31 ms | 102.38 ms – 123.74 ms | 107.40 ms | 109.46 ms | 1.00x |
| kysely (bun-sql) | 110.57 ms | 107.65 ms – 114.21 ms | 111.15 ms | 115.44 ms | 1.05x (tie) |
| pg (pg) | 110.65 ms | 110.00 ms – 117.01 ms | 111.90 ms | 113.81 ms | 1.05x (tie) |
| knex (pg) | 112.99 ms | 111.78 ms – 114.58 ms | 113.00 ms | 119.86 ms | 1.07x (tie) |
| kysely (pg) | 113.97 ms | 111.62 ms – 118.26 ms | 116.64 ms | 119.60 ms | 1.08x (tie) |
| reylo (pg) | 114.03 ms | 113.40 ms – 117.14 ms | 115.38 ms | 117.67 ms | 1.08x (tie) |
| drizzle (bun-sql) | 130.38 ms | 129.81 ms – 134.13 ms | 130.98 ms | 131.69 ms | 1.24x |
| prisma (pg) | 133.11 ms | 128.34 ms – 135.66 ms | 131.96 ms | 145.58 ms | 1.26x |
| drizzle (pg) | 143.29 ms | 142.16 ms – 143.51 ms | 144.21 ms | 148.35 ms | 1.36x |
| reylo (bun-sql) | 148.83 ms | 147.69 ms – 177.67 ms | 152.02 ms | 155.99 ms | 1.41x |

### aggregate.sales_by_day
tickets and revenue per day, excluding refunds

```sql
select date_trunc('day', t.created_at) as day, count(t.id) as tickets, sum(t.price_cents) as revenue
from tickets t where t.status <> 'refunded'
group by day order by day
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| drizzle (bun-sql) | 54.27 ms | 53.90 ms – 54.56 ms | 54.37 ms | 54.66 ms | 1.00x |
| bun (bun-sql) | 54.36 ms | 54.17 ms – 56.27 ms | 54.32 ms | 54.68 ms | 1.00x (tie) |
| reylo (bun-sql) | 54.46 ms | 53.32 ms – 54.76 ms | 54.56 ms | 54.76 ms | 1.00x (tie) |
| prisma (pg) | 54.50 ms | 53.75 ms – 57.10 ms | 54.64 ms | 54.89 ms | 1.00x (tie) |
| drizzle (pg) | 54.66 ms | 54.36 ms – 56.89 ms | 54.88 ms | 55.08 ms | 1.01x (tie) |
| knex (pg) | 55.02 ms | 54.52 ms – 56.08 ms | 55.20 ms | 55.51 ms | 1.01x (tie) |
| pg (pg) | 55.12 ms | 54.13 ms – 55.37 ms | 54.26 ms | 55.53 ms | 1.02x (tie) |
| kysely (bun-sql) | 55.24 ms | 55.18 ms – 55.55 ms | 55.43 ms | 55.61 ms | 1.02x |
| kysely (pg) | 55.36 ms | 53.95 ms – 55.65 ms | 55.25 ms | 56.81 ms | 1.02x (tie) |
| reylo (pg) | 55.45 ms | 54.27 ms – 56.70 ms | 55.91 ms | 56.62 ms | 1.02x (tie) |

### paginate.tickets_keyset
20 keyset pages of 100 tickets

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 1.04 ms | 1.04 ms – 1.06 ms | 1.03 ms | 1.81 ms | 1.00x |
| kysely (bun-sql) | 1.20 ms | 1.17 ms – 1.22 ms | 1.19 ms | 2.06 ms | 1.15x |
| drizzle (bun-sql) | 1.41 ms | 1.41 ms – 1.51 ms | 1.41 ms | 2.15 ms | 1.35x |
| pg (pg) | 1.41 ms | 1.39 ms – 1.44 ms | 1.42 ms | 2.49 ms | 1.36x |
| reylo (pg) | 1.45 ms | 1.42 ms – 1.50 ms | 1.44 ms | 2.53 ms | 1.39x |
| kysely (pg) | 1.48 ms | 1.45 ms – 1.54 ms | 1.47 ms | 2.20 ms | 1.42x |
| knex (pg) | 1.48 ms | 1.45 ms – 1.55 ms | 1.47 ms | 2.12 ms | 1.42x |
| reylo (bun-sql) | 1.74 ms | 1.73 ms – 1.99 ms | 1.58 ms | 3.19 ms | 1.67x |
| drizzle (pg) | 1.75 ms | 1.72 ms – 1.76 ms | 1.77 ms | 2.59 ms | 1.68x |
| prisma (pg) | 1.92 ms | 1.88 ms – 1.95 ms | 1.93 ms | 2.73 ms | 1.84x |

### paginate.tickets_keyset_large
20 keyset pages of 1,000 tickets (20k rows)

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 3.96 ms | 3.95 ms – 4.19 ms | 4.01 ms | 4.32 ms | 1.00x |
| kysely (bun-sql) | 4.28 ms | 4.07 ms – 4.62 ms | 4.32 ms | 5.39 ms | 1.08x (tie) |
| pg (pg) | 5.72 ms | 5.70 ms – 5.82 ms | 5.79 ms | 6.26 ms | 1.45x |
| drizzle (bun-sql) | 5.90 ms | 5.86 ms – 6.02 ms | 5.97 ms | 6.09 ms | 1.49x |
| knex (pg) | 5.95 ms | 5.75 ms – 6.43 ms | 6.10 ms | 6.58 ms | 1.50x |
| reylo (pg) | 6.01 ms | 5.79 ms – 6.08 ms | 6.11 ms | 6.34 ms | 1.52x |
| kysely (pg) | 6.57 ms | 5.76 ms – 6.61 ms | 6.95 ms | 7.69 ms | 1.66x |
| drizzle (pg) | 7.50 ms | 7.49 ms – 7.53 ms | 7.60 ms | 7.81 ms | 1.89x |
| prisma (pg) | 8.83 ms | 8.81 ms – 8.89 ms | 9.05 ms | 9.34 ms | 2.23x |
| reylo (bun-sql) | 12.42 ms | 11.93 ms – 17.29 ms | 14.21 ms | 18.90 ms | 3.14x |

### search.fuzzy_patron
20 Levenshtein searches (fuzzystrmatch)

```sql
select id, name, levenshtein(name, $1) as distance from patrons
where levenshtein(name, $1) <= 3 order by distance, id limit 10
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| pg (pg) | 873.94 ms | 838.01 ms – 921.44 ms | 886.35 ms | 896.28 ms | 1.00x |
| kysely (pg) | 877.46 ms | 854.27 ms – 969.28 ms | 882.56 ms | 888.20 ms | 1.00x (tie) |
| drizzle (pg) | 886.50 ms | 866.70 ms – 1019.76 ms | 889.48 ms | 889.67 ms | 1.01x (tie) |
| bun (bun-sql) | 887.55 ms | 845.31 ms – 964.47 ms | 893.63 ms | 905.10 ms | 1.02x (tie) |
| reylo (pg) | 893.45 ms | 875.18 ms – 1006.29 ms | 901.28 ms | 910.35 ms | 1.02x (tie) |
| reylo (bun-sql) | 897.56 ms | 878.18 ms – 1008.65 ms | 898.63 ms | 922.62 ms | 1.03x (tie) |
| kysely (bun-sql) | 906.92 ms | 899.15 ms – 997.30 ms | 904.06 ms | 947.45 ms | 1.04x (tie) |
| drizzle (bun-sql) | 907.70 ms | 890.65 ms – 988.55 ms | 922.12 ms | 941.35 ms | 1.04x (tie) |
| prisma (pg) | 917.79 ms | 864.30 ms – 1010.42 ms | 926.80 ms | 933.97 ms | 1.05x (tie) |
| knex (pg) | 942.63 ms | 868.21 ms – 992.58 ms | 967.36 ms | 988.12 ms | 1.08x (tie) |

### fetch.tickets_export
all ~50k tickets joined with their event title, in one query

```sql
select t.id, t.patron_id, t.event_id, e.title, t.zone, t.price_cents, t.status, t.created_at
from tickets t join events e on e.id = t.event_id order by t.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 207.03 ms | 197.65 ms – 209.69 ms | 201.74 ms | 217.05 ms | 1.00x |
| kysely (bun-sql) | 229.91 ms | 226.79 ms – 233.87 ms | 235.01 ms | 241.11 ms | 1.11x |
| reylo (pg) | 278.18 ms | 273.09 ms – 280.41 ms | 280.46 ms | 286.23 ms | 1.34x |
| drizzle (bun-sql) | 278.51 ms | 274.98 ms – 290.17 ms | 279.95 ms | 286.40 ms | 1.35x |
| pg (pg) | 307.46 ms | 304.17 ms – 323.29 ms | 309.87 ms | 315.39 ms | 1.49x |
| kysely (pg) | 311.96 ms | 308.54 ms – 314.95 ms | 316.90 ms | 323.70 ms | 1.51x |
| knex (pg) | 315.30 ms | 306.20 ms – 326.91 ms | 318.78 ms | 323.88 ms | 1.52x |
| drizzle (pg) | 323.24 ms | 322.59 ms – 358.04 ms | 323.59 ms | 343.83 ms | 1.56x |
| reylo (bun-sql) | 328.78 ms | 327.83 ms – 337.28 ms | 331.79 ms | 346.16 ms | 1.59x |
| prisma (pg) | 704.78 ms | 702.48 ms – 721.43 ms | 713.28 ms | 720.57 ms | 3.40x |

### join.patrons_tickets_events
patrons joined with their tickets and each ticket's event, one row per ticket (~50k rows)

```sql
select p.id as patron_id, p.name, t.id as ticket_id, t.price_cents, e.id as event_id, e.title
from patrons p join tickets t on t.patron_id = p.id
join events e on e.id = t.event_id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| kysely (bun-sql) | 90.02 ms | 87.00 ms – 104.24 ms | 91.37 ms | 92.26 ms | 1.00x |
| bun (bun-sql) | 99.12 ms | 93.67 ms – 116.56 ms | 100.40 ms | 108.54 ms | 1.10x (tie) |
| drizzle (bun-sql) | 127.91 ms | 127.05 ms – 147.76 ms | 128.68 ms | 129.49 ms | 1.42x |
| knex (pg) | 128.55 ms | 127.09 ms – 128.57 ms | 130.24 ms | 133.19 ms | 1.43x |
| kysely (pg) | 128.58 ms | 127.67 ms – 135.94 ms | 131.60 ms | 135.40 ms | 1.43x |
| pg (pg) | 131.34 ms | 122.42 ms – 132.17 ms | 133.05 ms | 138.77 ms | 1.46x |
| reylo (pg) | 132.76 ms | 123.49 ms – 139.59 ms | 137.74 ms | 137.89 ms | 1.47x |
| prisma (pg) | 137.73 ms | 136.21 ms – 138.20 ms | 139.51 ms | 147.81 ms | 1.53x |
| reylo (bun-sql) | 160.31 ms | 155.67 ms – 166.81 ms | 163.54 ms | 165.17 ms | 1.78x |
| drizzle (pg) | 166.32 ms | 160.30 ms – 180.16 ms | 164.14 ms | 188.39 ms | 1.85x |

### nplus1.events_tickets
1 + 20 queries: events, then tickets per event

```sql
select * from events where id = any($1::int[]);
-- then, once per event:
select * from tickets where event_id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 402.4 µs | 376.3 µs – 544.0 µs | 402.7 µs | 745.2 µs | 1.00x |
| reylo (bun-sql) | 442.8 µs | 436.0 µs – 444.6 µs | 446.1 µs | 810.1 µs | 1.10x (tie) |
| kysely (bun-sql) | 465.9 µs | 459.1 µs – 469.2 µs | 469.0 µs | 638.8 µs | 1.16x (tie) |
| drizzle (bun-sql) | 584.7 µs | 575.9 µs – 688.0 µs | 597.9 µs | 764.0 µs | 1.45x |
| pg (pg) | 628.0 µs | 616.3 µs – 642.0 µs | 632.7 µs | 1.20 ms | 1.56x |
| kysely (pg) | 636.6 µs | 635.5 µs – 712.1 µs | 634.0 µs | 1.23 ms | 1.58x |
| knex (pg) | 667.4 µs | 666.1 µs – 689.6 µs | 675.9 µs | 1.26 ms | 1.66x |
| reylo (pg) | 693.6 µs | 622.0 µs – 717.9 µs | 719.9 µs | 1.29 ms | 1.72x |
| prisma (pg) | 861.1 µs | 853.3 µs – 867.5 µs | 859.0 µs | 1.75 ms | 2.14x |
| drizzle (pg) | 916.7 µs | 820.9 µs – 977.3 µs | 985.9 µs | 1.57 ms | 2.28x |

### eager.events_tickets
1 query: 20 events joined with their tickets

```sql
select e.id, e.title, t.id as ticket_id, t.zone, t.price_cents
from events e left join tickets t on t.event_id = e.id
where e.id = any($1::int[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 44.7 µs | 42.9 µs – 65.9 µs | 44.5 µs | 82.6 µs | 1.00x |
| reylo (bun-sql) | 57.5 µs | 54.3 µs – 58.1 µs | 55.6 µs | 120.4 µs | 1.29x (tie) |
| kysely (bun-sql) | 68.0 µs | 66.4 µs – 69.7 µs | 68.3 µs | 116.3 µs | 1.52x |
| pg (pg) | 78.4 µs | 77.3 µs – 80.4 µs | 79.0 µs | 135.6 µs | 1.75x |
| reylo (pg) | 84.6 µs | 80.9 µs – 93.1 µs | 84.4 µs | 173.2 µs | 1.89x |
| knex (pg) | 89.7 µs | 89.2 µs – 89.8 µs | 90.9 µs | 114.8 µs | 2.01x |
| kysely (pg) | 96.0 µs | 95.9 µs – 105.2 µs | 97.3 µs | 167.0 µs | 2.15x |
| drizzle (bun-sql) | 104.4 µs | 104.4 µs – 124.2 µs | 105.7 µs | 192.3 µs | 2.34x |
| prisma (pg) | 134.8 µs | 134.2 µs – 136.0 µs | 135.8 µs | 201.3 µs | 3.02x |
| drizzle (pg) | 159.4 µs | 144.1 µs – 167.4 µs | 162.1 µs | 340.6 µs | 3.57x |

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
| bun (bun-sql) | 1.06 ms | 988.7 µs – 1.33 ms | 1.05 ms | 1.79 ms | 1.00x |
| reylo (bun-sql) | 1.08 ms | 1.04 ms – 1.25 ms | 1.09 ms | 1.43 ms | 1.02x (tie) |
| kysely (bun-sql) | 1.35 ms | 1.32 ms – 1.38 ms | 1.38 ms | 1.64 ms | 1.27x (tie) |
| drizzle (bun-sql) | 2.18 ms | 2.14 ms – 2.50 ms | 2.24 ms | 2.50 ms | 2.05x |
| pg (pg) | 2.19 ms | 2.18 ms – 2.22 ms | 2.22 ms | 2.58 ms | 2.06x |
| reylo (pg) | 2.32 ms | 2.18 ms – 2.54 ms | 2.37 ms | 2.97 ms | 2.19x |
| knex (pg) | 2.46 ms | 2.44 ms – 2.48 ms | 2.50 ms | 2.84 ms | 2.31x |
| kysely (pg) | 2.63 ms | 2.41 ms – 2.66 ms | 2.69 ms | 3.33 ms | 2.47x |
| prisma (pg) | 3.38 ms | 3.38 ms – 3.50 ms | 3.50 ms | 3.97 ms | 3.18x |
| drizzle (pg) | 3.48 ms | 3.35 ms – 3.73 ms | 3.56 ms | 4.41 ms | 3.28x |

### write.insert_patrons
bulk insert of 200 patrons

```sql
insert into patrons (name, email) select * from unnest($1::text[], $2::text[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| pg (pg) | 921.5 µs | 901.5 µs – 934.1 µs | 1.02 ms | 1.17 ms | 1.00x |
| bun (bun-sql) | 982.1 µs | 907.2 µs – 1.05 ms | 1.09 ms | 1.30 ms | 1.07x (tie) |
| reylo (bun-sql) | 1.11 ms | 1.11 ms – 1.14 ms | 1.39 ms | 1.79 ms | 1.21x |
| reylo (pg) | 1.11 ms | 1.11 ms – 1.15 ms | 1.32 ms | 1.75 ms | 1.21x |
| knex (pg) | 1.20 ms | 1.08 ms – 1.25 ms | 1.37 ms | 1.82 ms | 1.30x |
| kysely (bun-sql) | 1.22 ms | 1.17 ms – 1.34 ms | 1.59 ms | 2.11 ms | 1.33x |
| kysely (pg) | 1.24 ms | 1.23 ms – 1.36 ms | 1.53 ms | 2.05 ms | 1.34x |
| drizzle (bun-sql) | 1.70 ms | 1.54 ms – 1.84 ms | 2.05 ms | 3.75 ms | 1.85x |
| drizzle (pg) | 1.92 ms | 1.82 ms – 2.12 ms | 2.32 ms | 4.29 ms | 2.08x |
| prisma (pg) | 4.15 ms | 4.09 ms – 4.25 ms | 5.78 ms | 9.09 ms | 4.50x |

### write.checkin_tickets
50 ticket status updates

```sql
update tickets set status = 'used' where id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 3.24 ms | 3.13 ms – 3.25 ms | 3.45 ms | 4.53 ms | 1.00x |
| reylo (bun-sql) | 3.35 ms | 3.25 ms – 3.35 ms | 3.35 ms | 4.38 ms | 1.03x (tie) |
| kysely (bun-sql) | 3.39 ms | 3.33 ms – 3.51 ms | 3.48 ms | 5.54 ms | 1.05x |
| pg (pg) | 3.44 ms | 3.33 ms – 3.55 ms | 3.61 ms | 4.22 ms | 1.06x |
| drizzle (bun-sql) | 3.64 ms | 3.49 ms – 4.35 ms | 3.55 ms | 6.01 ms | 1.12x |
| reylo (pg) | 3.68 ms | 3.54 ms – 3.76 ms | 3.76 ms | 4.66 ms | 1.14x |
| kysely (pg) | 3.92 ms | 3.72 ms – 3.98 ms | 3.94 ms | 5.28 ms | 1.21x |
| knex (pg) | 3.92 ms | 3.52 ms – 4.01 ms | 3.99 ms | 5.11 ms | 1.21x |
| drizzle (pg) | 4.06 ms | 3.92 ms – 4.14 ms | 4.15 ms | 6.31 ms | 1.25x |
| prisma (pg) | 4.68 ms | 4.65 ms – 5.36 ms | 4.81 ms | 6.76 ms | 1.44x |

### write.scan_entry
50 entry checks + access_scans inserts

```sql
select exists (select 1 from tickets where id = $1 and status = 'valid') as allowed;
insert into access_scans (ticket_id, allowed) values ($1, $2)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun (bun-sql) | 4.05 ms | 4.00 ms – 4.24 ms | 4.29 ms | 4.93 ms | 1.00x |
| reylo (bun-sql) | 4.43 ms | 4.40 ms – 4.57 ms | 4.48 ms | 4.60 ms | 1.09x |
| kysely (bun-sql) | 4.78 ms | 4.69 ms – 4.87 ms | 4.82 ms | 5.01 ms | 1.18x |
| drizzle (bun-sql) | 5.07 ms | 4.95 ms – 5.12 ms | 5.18 ms | 5.37 ms | 1.25x |
| pg (pg) | 5.08 ms | 5.01 ms – 5.12 ms | 5.18 ms | 5.49 ms | 1.25x |
| reylo (pg) | 5.18 ms | 5.17 ms – 5.29 ms | 5.33 ms | 5.83 ms | 1.28x |
| kysely (pg) | 5.30 ms | 5.08 ms – 5.46 ms | 5.47 ms | 5.80 ms | 1.31x |
| knex (pg) | 5.51 ms | 5.23 ms – 6.14 ms | 5.61 ms | 5.90 ms | 1.36x |
| drizzle (pg) | 6.07 ms | 5.94 ms – 6.55 ms | 6.28 ms | 8.13 ms | 1.50x |
| prisma (pg) | 6.42 ms | 6.20 ms – 6.56 ms | 6.61 ms | 7.04 ms | 1.58x |

### write.upsert_patrons
20 single-row upserts on existing emails (insert ... on conflict do update)

```sql
insert into patrons (name, email) values ($1, $2)
on conflict (email) do update set name = excluded.name
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| reylo (bun-sql) | 1.36 ms | 1.36 ms – 1.39 ms | 1.37 ms | 1.45 ms | 1.00x |
| bun (bun-sql) | 1.37 ms | 1.29 ms – 1.52 ms | 1.43 ms | 1.92 ms | 1.01x (tie) |
| pg (pg) | 1.41 ms | 1.36 ms – 1.48 ms | 1.49 ms | 1.60 ms | 1.04x (tie) |
| kysely (bun-sql) | 1.48 ms | 1.44 ms – 1.48 ms | 1.48 ms | 1.66 ms | 1.09x |
| reylo (pg) | 1.48 ms | 1.48 ms – 1.56 ms | 1.57 ms | 1.92 ms | 1.09x |
| drizzle (bun-sql) | 1.49 ms | 1.43 ms – 1.50 ms | 1.51 ms | 1.64 ms | 1.09x |
| knex (pg) | 1.51 ms | 1.49 ms – 1.60 ms | 1.60 ms | 1.82 ms | 1.11x |
| kysely (pg) | 1.63 ms | 1.63 ms – 1.64 ms | 1.72 ms | 2.46 ms | 1.20x |
| drizzle (pg) | 1.71 ms | 1.65 ms – 1.73 ms | 1.76 ms | 1.96 ms | 1.26x |
| prisma (pg) | 1.79 ms | 1.78 ms – 1.85 ms | 1.88 ms | 2.09 ms | 1.32x |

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
| reylo (bun-sql) | 3.45 ms | 3.45 ms – 3.46 ms | 3.48 ms | 3.84 ms | 1.00x |
| kysely (bun-sql) | 3.66 ms | 3.55 ms – 4.14 ms | 3.72 ms | 4.04 ms | 1.06x |
| bun (bun-sql) | 3.68 ms | 3.32 ms – 4.12 ms | 3.80 ms | 4.74 ms | 1.07x (tie) |
| drizzle (bun-sql) | 3.77 ms | 3.72 ms – 4.49 ms | 3.81 ms | 4.09 ms | 1.09x |
| pg (pg) | 3.81 ms | 3.78 ms – 3.84 ms | 3.88 ms | 4.26 ms | 1.11x |
| reylo (pg) | 4.13 ms | 3.94 ms – 4.27 ms | 4.28 ms | 4.87 ms | 1.20x |
| kysely (pg) | 4.22 ms | 4.09 ms – 4.28 ms | 4.31 ms | 4.59 ms | 1.22x |
| drizzle (pg) | 4.46 ms | 4.36 ms – 4.59 ms | 4.55 ms | 4.91 ms | 1.29x |
| knex (pg) | 4.57 ms | 4.39 ms – 4.60 ms | 4.67 ms | 5.25 ms | 1.33x |
| prisma (pg) | 5.85 ms | 5.77 ms – 5.90 ms | 5.96 ms | 6.42 ms | 1.70x |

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
| reylo (bun-sql) | 1.71 ms | 1.68 ms – 1.71 ms | 1.73 ms | 1.92 ms | 1.00x |
| bun (bun-sql) | 1.79 ms | 1.73 ms – 1.83 ms | 1.83 ms | 2.63 ms | 1.05x |
| kysely (bun-sql) | 1.79 ms | 1.79 ms – 2.07 ms | 1.82 ms | 2.10 ms | 1.05x |
| pg (pg) | 1.83 ms | 1.82 ms – 1.83 ms | 1.86 ms | 2.07 ms | 1.07x |
| drizzle (bun-sql) | 1.90 ms | 1.89 ms – 2.34 ms | 1.94 ms | 2.14 ms | 1.12x |
| reylo (pg) | 2.03 ms | 1.90 ms – 2.12 ms | 2.10 ms | 2.52 ms | 1.19x |
| kysely (pg) | 2.06 ms | 2.05 ms – 2.43 ms | 2.11 ms | 2.38 ms | 1.21x |
| drizzle (pg) | 2.32 ms | 2.24 ms – 2.51 ms | 2.37 ms | 2.64 ms | 1.36x |
| knex (pg) | 2.32 ms | 2.27 ms – 2.57 ms | 2.35 ms | 2.70 ms | 1.36x |
| prisma (pg) | 2.98 ms | 2.97 ms – 3.00 ms | 3.00 ms | 3.52 ms | 1.75x |

### concurrent.patron_lookups
50 primary-key lookups issued at once, queued on a pool of 10

```sql
select * from patrons where id = $1 (50 in parallel)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| prisma (pg) | 237.6 µs | 236.5 µs – 239.2 µs | 235.5 µs | 612.8 µs | 1.00x |
| bun (bun-sql) | 242.9 µs | 232.9 µs – 243.4 µs | 251.0 µs | 382.6 µs | 1.02x (tie) |
| reylo (bun-sql) | 287.6 µs | 286.2 µs – 287.9 µs | 291.9 µs | 492.8 µs | 1.21x |
| pg (pg) | 397.4 µs | 395.4 µs – 408.6 µs | 399.5 µs | 679.0 µs | 1.67x |
| kysely (bun-sql) | 444.0 µs | 440.3 µs – 445.6 µs | 442.4 µs | 708.4 µs | 1.87x |
| reylo (pg) | 469.3 µs | 443.8 µs – 473.4 µs | 473.9 µs | 834.7 µs | 1.98x |
| drizzle (bun-sql) | 481.0 µs | 480.9 µs – 497.9 µs | 486.8 µs | 666.8 µs | 2.02x |
| kysely (pg) | 481.3 µs | 475.2 µs – 549.7 µs | 475.2 µs | 823.3 µs | 2.03x |
| knex (pg) | 534.7 µs | 533.2 µs – 538.5 µs | 527.3 µs | 937.1 µs | 2.25x |
| drizzle (pg) | 771.2 µs | 682.2 µs – 799.2 µs | 833.4 µs | 1.45 ms | 3.25x |

### Overall
Average finishing position across all scenarios, ordered by each scenario's median time (1.0 would mean first in every one).

| adapter | avg position | scenarios |
| --- | --- | --- |
| bun (bun-sql) | 1.6 | 20/20 |
| kysely (bun-sql) | 3.4 | 20/20 |
| pg (pg) | 4.0 | 20/20 |
| reylo (bun-sql) | 4.6 | 20/20 |
| drizzle (bun-sql) | 4.8 | 20/20 |
| reylo (pg) | 6.1 | 20/20 |
| kysely (pg) | 6.5 | 20/20 |
| knex (pg) | 6.9 | 20/20 |
| prisma (pg) | 8.4 | 20/20 |
| drizzle (pg) | 8.6 | 20/20 |

### Head-to-Head Win Rate
Each adapter is compared with every other adapter in every scenario. A matchup is a win when the adapter's median is lower; when the min–max ranges overlap, it counts as half a win. The rate is wins divided by matchups.

| adapter | wins | matchups | win rate |
| --- | --- | --- | --- |
| bun (bun-sql) | 147 | 180 | 81.7% |
| kysely (bun-sql) | 124.5 | 180 | 69.2% |
| pg (pg) | 110.5 | 180 | 61.4% |
| reylo (bun-sql) | 108 | 180 | 60.0% |
| reylo (pg) | 94 | 180 | 52.2% |
| drizzle (bun-sql) | 86.5 | 180 | 48.1% |
| kysely (pg) | 80 | 180 | 44.4% |
| knex (pg) | 78.5 | 180 | 43.6% |
| drizzle (pg) | 35.5 | 180 | 19.7% |
| prisma (pg) | 35.5 | 180 | 19.7% |

### Position Points
Each scenario awards points by finishing position: 10 points for 1st, 9 for 2nd, down to 1 for last. The total is summed across all 20 scenarios.

| adapter | points | max |
| --- | --- | --- |
| bun (bun-sql) | 189 | 200 |
| kysely (bun-sql) | 152 | 200 |
| pg (pg) | 139 | 200 |
| reylo (bun-sql) | 128 | 200 |
| drizzle (bun-sql) | 123 | 200 |
| reylo (pg) | 98 | 200 |
| kysely (pg) | 89 | 200 |
| knex (pg) | 82 | 200 |
| prisma (pg) | 51 | 200 |
| drizzle (pg) | 49 | 200 |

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
