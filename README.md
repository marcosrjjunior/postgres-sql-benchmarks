# PostgreSQL client and ORM benchmarks

Compares PostgreSQL clients and ORMs on a small ticketing schema (patrons, events, tickets, payments, access scans). Every adapter runs the same scenarios against its own fresh database, in its own process.

Runtime: [Bun](https://bun.sh). Timing: [mitata](https://github.com/evanwashere/mitata).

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

## Results

<!-- results:start -->

Run on 2026-11-23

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
| bun-sql | 855.7 µs | 818.1 µs – 860.7 µs | 854.8 µs | 1.73 ms | 1.00x |
| reylo-bun-sql | 893.6 µs | 885.3 µs – 905.8 µs | 916.7 µs | 1.75 ms | 1.04x |
| kysely-bun-sql | 1.06 ms | 1.04 ms – 1.08 ms | 1.06 ms | 1.94 ms | 1.24x |
| drizzle-bun-sql | 1.16 ms | 1.16 ms – 1.18 ms | 1.19 ms | 2.20 ms | 1.36x |
| pg | 1.20 ms | 1.19 ms – 1.22 ms | 1.22 ms | 2.26 ms | 1.41x |
| reylo | 1.33 ms | 1.33 ms – 1.34 ms | 1.37 ms | 2.71 ms | 1.56x |
| kysely | 1.40 ms | 1.39 ms – 1.41 ms | 1.45 ms | 2.44 ms | 1.64x |
| knex | 1.47 ms | 1.43 ms – 1.50 ms | 1.54 ms | 2.98 ms | 1.72x |
| drizzle | 1.56 ms | 1.55 ms – 1.61 ms | 1.62 ms | 3.10 ms | 1.83x |
| prisma | 1.89 ms | 1.87 ms – 2.02 ms | 2.00 ms | 3.49 ms | 2.21x |

### read.events_list
200 events ordered by start date

```sql
select * from events order by starts_at limit 200
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 61.6 µs | 61.4 µs – 62.1 µs | 61.8 µs | 78.1 µs | 1.00x |
| kysely-bun-sql | 68.3 µs | 67.6 µs – 68.4 µs | 68.5 µs | 91.0 µs | 1.11x |
| drizzle-bun-sql | 93.2 µs | 92.8 µs – 93.5 µs | 92.6 µs | 171.7 µs | 1.51x |
| reylo | 105.4 µs | 104.7 µs – 106.4 µs | 104.6 µs | 161.6 µs | 1.71x |
| pg | 117.0 µs | 116.7 µs – 119.4 µs | 116.5 µs | 205.3 µs | 1.90x |
| reylo-bun-sql | 120.0 µs | 118.8 µs – 123.8 µs | 119.3 µs | 220.1 µs | 1.95x |
| kysely | 124.0 µs | 122.9 µs – 124.1 µs | 123.7 µs | 220.6 µs | 2.01x |
| knex | 125.2 µs | 125.0 µs – 126.9 µs | 125.2 µs | 224.2 µs | 2.03x |
| drizzle | 128.7 µs | 127.7 µs – 130.9 µs | 127.9 µs | 255.8 µs | 2.09x |
| prisma | 160.1 µs | 159.5 µs – 166.0 µs | 159.2 µs | 323.8 µs | 2.60x |

### aggregate.revenue_per_event
join + GROUP BY over all tickets

```sql
select e.id, e.title, count(t.id) as tickets, sum(t.price_cents) as revenue
from events e join tickets t on t.event_id = e.id
group by e.id, e.title order by revenue desc
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 4.76 ms | 4.67 ms – 4.76 ms | 4.83 ms | 4.94 ms | 1.00x |
| pg | 4.85 ms | 4.84 ms – 4.93 ms | 4.94 ms | 5.03 ms | 1.02x |
| kysely | 4.89 ms | 4.89 ms – 5.05 ms | 5.00 ms | 5.27 ms | 1.03x |
| reylo | 4.92 ms | 4.88 ms – 4.95 ms | 5.01 ms | 5.13 ms | 1.03x |
| knex | 4.96 ms | 4.82 ms – 5.04 ms | 5.04 ms | 5.28 ms | 1.04x |
| kysely-bun-sql | 4.96 ms | 4.89 ms – 5.00 ms | 5.05 ms | 5.20 ms | 1.04x |
| prisma | 4.97 ms | 4.91 ms – 5.04 ms | 5.08 ms | 5.31 ms | 1.04x |
| reylo-bun-sql | 5.02 ms | 4.97 ms – 5.03 ms | 5.14 ms | 5.24 ms | 1.05x |
| drizzle-bun-sql | 5.15 ms | 5.07 ms – 5.15 ms | 5.37 ms | 5.48 ms | 1.08x |
| drizzle | 5.20 ms | 5.18 ms – 5.61 ms | 5.44 ms | 5.60 ms | 1.09x |

### aggregate.sales_by_day
tickets and revenue per day, excluding refunds

```sql
select date_trunc('day', t.created_at) as day, count(t.id) as tickets, sum(t.price_cents) as revenue
from tickets t where t.status <> 'refunded'
group by day order by day
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 7.45 ms | 7.44 ms – 7.46 ms | 7.47 ms | 7.56 ms | 1.00x |
| reylo | 7.58 ms | 7.45 ms – 7.58 ms | 7.62 ms | 7.70 ms | 1.02x (tie) |
| reylo-bun-sql | 7.61 ms | 7.49 ms – 7.64 ms | 7.64 ms | 7.75 ms | 1.02x |
| pg | 7.64 ms | 7.54 ms – 7.66 ms | 7.67 ms | 7.87 ms | 1.03x |
| kysely | 7.69 ms | 7.62 ms – 7.89 ms | 7.75 ms | 7.95 ms | 1.03x |
| kysely-bun-sql | 7.72 ms | 7.71 ms – 7.75 ms | 7.74 ms | 8.32 ms | 1.04x |
| prisma | 7.72 ms | 7.57 ms – 7.74 ms | 7.76 ms | 7.92 ms | 1.04x |
| drizzle-bun-sql | 7.74 ms | 7.70 ms – 7.80 ms | 7.79 ms | 7.98 ms | 1.04x |
| knex | 7.78 ms | 7.65 ms – 7.89 ms | 7.84 ms | 8.20 ms | 1.04x |
| drizzle | 7.78 ms | 7.71 ms – 7.79 ms | 7.83 ms | 8.16 ms | 1.04x |

### paginate.tickets_keyset
20 keyset pages of 100 tickets

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 979.5 µs | 978.6 µs – 983.7 µs | 973.8 µs | 1.76 ms | 1.00x |
| kysely-bun-sql | 1.12 ms | 1.12 ms – 1.16 ms | 1.12 ms | 1.81 ms | 1.15x |
| pg | 1.24 ms | 1.22 ms – 1.26 ms | 1.25 ms | 1.80 ms | 1.26x |
| reylo | 1.34 ms | 1.32 ms – 1.39 ms | 1.35 ms | 1.87 ms | 1.37x |
| kysely | 1.34 ms | 1.33 ms – 1.35 ms | 1.34 ms | 2.11 ms | 1.37x |
| knex | 1.38 ms | 1.34 ms – 1.40 ms | 1.40 ms | 2.07 ms | 1.41x |
| drizzle-bun-sql | 1.39 ms | 1.38 ms – 1.40 ms | 1.41 ms | 2.21 ms | 1.42x |
| drizzle | 1.65 ms | 1.65 ms – 1.69 ms | 1.69 ms | 2.55 ms | 1.69x |
| reylo-bun-sql | 1.68 ms | 1.67 ms – 1.69 ms | 1.53 ms | 2.99 ms | 1.72x |
| prisma | 1.77 ms | 1.75 ms – 1.77 ms | 1.78 ms | 2.40 ms | 1.81x |

### search.fuzzy_patron
20 Levenshtein searches (fuzzystrmatch)

```sql
select id, name, levenshtein(name, $1) as distance from patrons
where levenshtein(name, $1) <= 3 order by distance, id limit 10
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 11.88 ms | 11.70 ms – 11.90 ms | 12.49 ms | 12.55 ms | 1.00x |
| pg | 12.14 ms | 11.91 ms – 12.25 ms | 12.74 ms | 12.87 ms | 1.02x |
| reylo-bun-sql | 12.29 ms | 12.12 ms – 12.38 ms | 13.18 ms | 13.38 ms | 1.03x |
| reylo | 12.36 ms | 12.29 ms – 12.45 ms | 13.21 ms | 13.47 ms | 1.04x |
| kysely | 12.53 ms | 12.47 ms – 12.60 ms | 13.47 ms | 13.69 ms | 1.05x |
| knex | 12.56 ms | 12.50 ms – 12.82 ms | 13.28 ms | 13.69 ms | 1.06x |
| kysely-bun-sql | 12.59 ms | 12.45 ms – 12.78 ms | 13.39 ms | 13.71 ms | 1.06x |
| prisma | 12.69 ms | 12.66 ms – 12.75 ms | 13.73 ms | 13.96 ms | 1.07x |
| drizzle-bun-sql | 12.86 ms | 12.71 ms – 12.91 ms | 13.80 ms | 14.27 ms | 1.08x |
| drizzle | 13.06 ms | 12.75 ms – 13.21 ms | 14.32 ms | 14.58 ms | 1.10x |

### fetch.tickets_export
all ~50k tickets joined with their event title, in one query

```sql
select t.id, t.patron_id, t.event_id, e.title, t.zone, t.price_cents, t.status, t.created_at
from tickets t join events e on e.id = t.event_id order by t.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 13.54 ms | 13.38 ms – 13.99 ms | 13.77 ms | 14.05 ms | 1.00x |
| kysely-bun-sql | 17.63 ms | 17.12 ms – 18.01 ms | 17.83 ms | 19.14 ms | 1.30x |
| reylo | 23.29 ms | 22.98 ms – 23.39 ms | 24.31 ms | 24.94 ms | 1.72x |
| drizzle-bun-sql | 25.59 ms | 25.50 ms – 25.94 ms | 26.00 ms | 26.65 ms | 1.89x |
| pg | 27.48 ms | 27.43 ms – 27.86 ms | 28.18 ms | 28.65 ms | 2.03x |
| knex | 27.77 ms | 27.05 ms – 27.97 ms | 28.63 ms | 28.98 ms | 2.05x |
| kysely | 28.25 ms | 28.06 ms – 29.26 ms | 29.19 ms | 29.79 ms | 2.09x |
| drizzle | 31.40 ms | 31.17 ms – 31.48 ms | 32.27 ms | 32.76 ms | 2.32x |
| reylo-bun-sql | 35.56 ms | 35.25 ms – 36.17 ms | 36.09 ms | 36.63 ms | 2.63x |
| prisma | 70.19 ms | 69.86 ms – 70.57 ms | 72.37 ms | 75.23 ms | 5.18x |

### nplus1.events_tickets
1 + 20 queries: events, then tickets per event

```sql
select * from events where id = any($1::int[]);
-- then, once per event:
select * from tickets where event_id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 1.97 ms | 1.91 ms – 1.99 ms | 2.00 ms | 2.32 ms | 1.00x |
| kysely-bun-sql | 2.04 ms | 2.01 ms – 2.10 ms | 2.08 ms | 2.41 ms | 1.03x |
| drizzle-bun-sql | 2.75 ms | 2.74 ms – 2.76 ms | 2.81 ms | 3.13 ms | 1.39x |
| reylo | 3.32 ms | 3.30 ms – 3.32 ms | 3.39 ms | 3.68 ms | 1.68x |
| pg | 3.57 ms | 3.56 ms – 3.59 ms | 3.65 ms | 3.81 ms | 1.81x |
| kysely | 3.67 ms | 3.64 ms – 3.73 ms | 3.78 ms | 4.02 ms | 1.86x |
| knex | 3.73 ms | 3.72 ms – 3.78 ms | 3.84 ms | 4.13 ms | 1.89x |
| drizzle | 4.00 ms | 3.98 ms – 4.34 ms | 4.13 ms | 4.51 ms | 2.03x |
| prisma | 5.16 ms | 5.12 ms – 5.29 ms | 5.32 ms | 5.58 ms | 2.62x |
| reylo-bun-sql | 6.15 ms | 6.02 ms – 6.42 ms | 6.58 ms | 8.36 ms | 3.12x |

### eager.events_tickets
1 query: 20 events joined with their tickets

```sql
select e.id, e.title, t.id as ticket_id, t.zone, t.price_cents
from events e left join tickets t on t.event_id = e.id
where e.id = any($1::int[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 1.75 ms | 1.70 ms – 1.85 ms | 1.79 ms | 1.99 ms | 1.00x |
| pg | 1.81 ms | 1.81 ms – 1.82 ms | 1.85 ms | 2.04 ms | 1.04x (tie) |
| reylo | 1.82 ms | 1.79 ms – 1.82 ms | 1.85 ms | 2.09 ms | 1.04x (tie) |
| knex | 1.83 ms | 1.82 ms – 1.91 ms | 1.86 ms | 2.10 ms | 1.05x (tie) |
| kysely-bun-sql | 1.98 ms | 1.97 ms – 2.02 ms | 1.99 ms | 2.15 ms | 1.13x |
| kysely | 2.07 ms | 2.00 ms – 2.34 ms | 2.10 ms | 2.27 ms | 1.18x |
| drizzle-bun-sql | 4.48 ms | 4.39 ms – 4.53 ms | 4.53 ms | 6.80 ms | 2.56x |
| drizzle | 4.62 ms | 4.60 ms – 4.83 ms | 4.57 ms | 7.63 ms | 2.64x |
| prisma | 5.17 ms | 5.00 ms – 5.47 ms | 6.10 ms | 7.78 ms | 2.95x |
| reylo-bun-sql | 5.37 ms | 5.07 ms – 5.82 ms | 5.44 ms | 8.14 ms | 3.07x |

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
| bun-sql | 1.37 ms | 1.36 ms – 1.44 ms | 1.39 ms | 1.52 ms | 1.00x |
| reylo-bun-sql | 1.45 ms | 1.45 ms – 1.51 ms | 1.48 ms | 1.73 ms | 1.06x |
| kysely-bun-sql | 1.68 ms | 1.66 ms – 1.81 ms | 1.74 ms | 1.97 ms | 1.23x |
| pg | 2.64 ms | 2.62 ms – 2.77 ms | 2.68 ms | 2.83 ms | 1.93x |
| reylo | 2.67 ms | 2.64 ms – 2.69 ms | 2.74 ms | 2.91 ms | 1.95x |
| drizzle-bun-sql | 2.70 ms | 2.69 ms – 2.71 ms | 2.74 ms | 4.17 ms | 1.97x |
| kysely | 2.72 ms | 2.70 ms – 2.72 ms | 2.76 ms | 3.03 ms | 1.99x |
| knex | 2.95 ms | 2.94 ms – 2.96 ms | 3.01 ms | 3.28 ms | 2.16x |
| drizzle | 3.82 ms | 3.82 ms – 4.09 ms | 3.91 ms | 5.18 ms | 2.80x |
| prisma | 4.25 ms | 4.05 ms – 4.27 ms | 4.39 ms | 5.23 ms | 3.11x |

### write.insert_patrons
bulk insert of 200 patrons

```sql
insert into patrons (name, email) select * from unnest($1::text[], $2::text[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 851.8 µs | 829.6 µs – 859.3 µs | 997.3 µs | 1.13 ms | 1.00x |
| pg | 877.7 µs | 874.4 µs – 889.6 µs | 1.03 ms | 1.18 ms | 1.03x |
| reylo-bun-sql | 992.6 µs | 992.4 µs – 1.00 ms | 1.30 ms | 1.69 ms | 1.17x |
| knex | 1.00 ms | 1.00 ms – 1.03 ms | 1.17 ms | 1.59 ms | 1.18x |
| reylo | 1.03 ms | 993.3 µs – 1.05 ms | 1.24 ms | 1.69 ms | 1.21x |
| kysely-bun-sql | 1.10 ms | 1.06 ms – 1.11 ms | 1.49 ms | 2.01 ms | 1.29x |
| kysely | 1.16 ms | 1.14 ms – 1.17 ms | 1.54 ms | 2.10 ms | 1.36x |
| drizzle-bun-sql | 1.54 ms | 1.54 ms – 1.58 ms | 1.42 ms | 4.50 ms | 1.81x |
| drizzle | 1.82 ms | 1.68 ms – 1.96 ms | 1.59 ms | 4.91 ms | 2.14x |
| prisma | 4.04 ms | 4.00 ms – 4.34 ms | 5.31 ms | 9.49 ms | 4.74x |

### write.checkin_tickets
50 ticket status updates

```sql
update tickets set status = 'used' where id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 3.26 ms | 2.76 ms – 3.30 ms | 3.28 ms | 3.80 ms | 1.00x |
| reylo-bun-sql | 3.32 ms | 3.31 ms – 3.40 ms | 3.33 ms | 4.31 ms | 1.02x |
| pg | 3.54 ms | 3.48 ms – 3.61 ms | 3.72 ms | 4.20 ms | 1.08x |
| kysely-bun-sql | 3.55 ms | 3.16 ms – 3.58 ms | 3.48 ms | 5.60 ms | 1.09x (tie) |
| drizzle-bun-sql | 3.56 ms | 3.54 ms – 3.61 ms | 3.61 ms | 6.04 ms | 1.09x |
| knex | 3.75 ms | 3.68 ms – 3.90 ms | 3.91 ms | 4.71 ms | 1.15x |
| reylo | 3.75 ms | 3.66 ms – 3.80 ms | 3.81 ms | 4.80 ms | 1.15x |
| kysely | 3.80 ms | 3.80 ms – 3.86 ms | 3.77 ms | 5.79 ms | 1.17x |
| drizzle | 4.01 ms | 3.85 ms – 4.11 ms | 4.01 ms | 6.62 ms | 1.23x |
| prisma | 4.93 ms | 4.92 ms – 5.03 ms | 4.92 ms | 7.44 ms | 1.51x |

### write.scan_entry
50 entry checks + access_scans inserts

```sql
select exists (select 1 from tickets where id = $1 and status = 'valid') as allowed;
insert into access_scans (ticket_id, allowed) values ($1, $2)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 4.17 ms | 3.90 ms – 4.21 ms | 4.19 ms | 4.28 ms | 1.00x |
| reylo-bun-sql | 4.40 ms | 4.38 ms – 4.41 ms | 4.44 ms | 4.58 ms | 1.06x |
| kysely-bun-sql | 4.75 ms | 4.51 ms – 4.85 ms | 4.79 ms | 4.98 ms | 1.14x |
| drizzle-bun-sql | 5.00 ms | 4.95 ms – 5.03 ms | 5.09 ms | 5.33 ms | 1.20x |
| pg | 5.08 ms | 4.91 ms – 5.14 ms | 5.10 ms | 5.31 ms | 1.22x |
| reylo | 5.26 ms | 5.25 ms – 5.32 ms | 5.36 ms | 5.59 ms | 1.26x |
| kysely | 5.32 ms | 5.20 ms – 5.61 ms | 5.35 ms | 5.62 ms | 1.28x |
| knex | 5.34 ms | 5.20 ms – 5.45 ms | 5.53 ms | 5.84 ms | 1.28x |
| drizzle | 5.89 ms | 5.73 ms – 5.96 ms | 6.03 ms | 6.33 ms | 1.41x |
| prisma | 6.57 ms | 6.41 ms – 6.60 ms | 6.64 ms | 7.00 ms | 1.57x |

### write.upsert_patrons
20 single-row upserts on existing emails (insert ... on conflict do update)

```sql
insert into patrons (name, email) values ($1, $2)
on conflict (email) do update set name = excluded.name
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 1.31 ms | 1.21 ms – 1.33 ms | 1.32 ms | 1.42 ms | 1.00x |
| reylo-bun-sql | 1.34 ms | 1.32 ms – 1.34 ms | 1.36 ms | 1.43 ms | 1.03x (tie) |
| kysely-bun-sql | 1.45 ms | 1.29 ms – 1.47 ms | 1.45 ms | 1.68 ms | 1.11x (tie) |
| pg | 1.45 ms | 1.38 ms – 1.45 ms | 1.46 ms | 1.55 ms | 1.11x |
| drizzle-bun-sql | 1.45 ms | 1.45 ms – 1.47 ms | 1.46 ms | 1.60 ms | 1.11x |
| reylo | 1.49 ms | 1.49 ms – 1.49 ms | 1.51 ms | 1.62 ms | 1.14x |
| knex | 1.50 ms | 1.42 ms – 1.53 ms | 1.55 ms | 1.76 ms | 1.15x |
| kysely | 1.58 ms | 1.57 ms – 1.59 ms | 1.60 ms | 1.79 ms | 1.21x |
| drizzle | 1.68 ms | 1.57 ms – 1.68 ms | 1.70 ms | 1.87 ms | 1.28x |
| prisma | 1.84 ms | 1.80 ms – 1.85 ms | 1.88 ms | 2.10 ms | 1.41x |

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
| bun-sql | 3.57 ms | 3.57 ms – 3.71 ms | 3.61 ms | 3.78 ms | 1.00x |
| reylo-bun-sql | 3.67 ms | 3.67 ms – 3.68 ms | 3.74 ms | 4.11 ms | 1.03x (tie) |
| kysely-bun-sql | 3.77 ms | 3.66 ms – 3.79 ms | 3.86 ms | 4.42 ms | 1.06x (tie) |
| drizzle-bun-sql | 3.97 ms | 3.95 ms – 4.03 ms | 4.01 ms | 4.54 ms | 1.11x |
| pg | 4.05 ms | 4.04 ms – 4.08 ms | 4.08 ms | 4.28 ms | 1.13x |
| reylo | 4.23 ms | 4.21 ms – 4.23 ms | 4.28 ms | 4.50 ms | 1.18x |
| kysely | 4.48 ms | 4.26 ms – 4.57 ms | 4.61 ms | 5.12 ms | 1.26x |
| drizzle | 4.62 ms | 4.59 ms – 4.65 ms | 4.74 ms | 5.01 ms | 1.29x |
| knex | 4.75 ms | 4.71 ms – 4.77 ms | 4.85 ms | 5.34 ms | 1.33x |
| prisma | 6.17 ms | 6.06 ms – 6.22 ms | 6.38 ms | 6.91 ms | 1.73x |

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
| bun-sql | 1.77 ms | 1.76 ms – 1.85 ms | 1.82 ms | 2.04 ms | 1.00x |
| reylo-bun-sql | 1.80 ms | 1.76 ms – 1.82 ms | 1.86 ms | 2.09 ms | 1.02x (tie) |
| pg | 1.89 ms | 1.89 ms – 1.91 ms | 1.95 ms | 2.18 ms | 1.07x |
| drizzle-bun-sql | 1.96 ms | 1.96 ms – 1.97 ms | 2.00 ms | 2.22 ms | 1.11x |
| kysely-bun-sql | 1.97 ms | 1.85 ms – 1.97 ms | 2.02 ms | 2.27 ms | 1.11x |
| reylo | 1.98 ms | 1.97 ms – 2.02 ms | 2.03 ms | 2.27 ms | 1.11x |
| kysely | 2.09 ms | 2.06 ms – 2.13 ms | 2.17 ms | 2.49 ms | 1.18x |
| drizzle | 2.31 ms | 2.27 ms – 2.55 ms | 2.38 ms | 2.72 ms | 1.30x |
| knex | 2.37 ms | 2.33 ms – 2.43 ms | 2.42 ms | 2.79 ms | 1.34x |
| prisma | 3.03 ms | 3.02 ms – 3.28 ms | 3.08 ms | 3.53 ms | 1.71x |

### concurrent.patron_lookups
50 primary-key lookups issued at once, queued on a pool of 10

```sql
select * from patrons where id = $1 (50 in parallel)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 231.4 µs | 228.8 µs – 233.0 µs | 244.1 µs | 278.2 µs | 1.00x |
| prisma | 234.2 µs | 231.4 µs – 239.8 µs | 233.3 µs | 639.0 µs | 1.01x (tie) |
| reylo-bun-sql | 289.4 µs | 288.9 µs – 290.1 µs | 293.2 µs | 508.4 µs | 1.25x |
| pg | 400.0 µs | 398.0 µs – 402.7 µs | 402.4 µs | 690.2 µs | 1.73x |
| reylo | 453.5 µs | 450.9 µs – 453.7 µs | 453.7 µs | 789.7 µs | 1.96x |
| kysely-bun-sql | 454.3 µs | 445.4 µs – 462.7 µs | 456.1 µs | 748.3 µs | 1.96x |
| drizzle-bun-sql | 493.0 µs | 491.9 µs – 496.5 µs | 501.5 µs | 737.8 µs | 2.13x |
| kysely | 496.8 µs | 487.9 µs – 504.7 µs | 502.3 µs | 869.1 µs | 2.15x |
| knex | 540.2 µs | 535.5 µs – 547.6 µs | 534.4 µs | 955.2 µs | 2.33x |
| drizzle | 699.1 µs | 694.2 µs – 700.0 µs | 698.8 µs | 1.10 ms | 3.02x |

### Overall
Geometric mean of each adapter's median "vs fastest" ratio across all scenarios (1.00x would mean fastest in every one). "fastest in" counts only scenarios where no other adapter's range overlaps the fastest one.

| adapter | overall vs fastest | avg rank | fastest in | scenarios |
| --- | --- | --- | --- | --- |
| bun-sql | 1.00x | 1.0 | 10 | 17/17 |
| kysely-bun-sql | 1.17x | 4.0 | 0 | 17/17 |
| pg | 1.30x | 3.7 | 0 | 17/17 |
| reylo | 1.33x | 4.7 | 0 | 17/17 |
| reylo-bun-sql | 1.35x | 4.6 | 0 | 17/17 |
| drizzle-bun-sql | 1.41x | 5.7 | 0 | 17/17 |
| kysely | 1.41x | 6.5 | 0 | 17/17 |
| knex | 1.42x | 7.0 | 0 | 17/17 |
| drizzle | 1.68x | 8.9 | 0 | 17/17 |
| prisma | 1.93x | 8.9 | 0 | 17/17 |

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
