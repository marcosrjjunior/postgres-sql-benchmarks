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
| `reylo` | Reylo: SQL files imported as typed queries, run on `pg` (`src/adapters/reylo/*.sql`) | `reylo:0.8.3`, `pg:8.23.1` |
| `reylo-bun-sql` | Reylo's SQL files, run on Bun's SQL driver | `reylo:0.8.3`, `bun:1.4.5` |
| `drizzle` | Drizzle ORM on `pg`, with relational queries | `drizzle-orm:0.45.4`, `pg:8.23.1` |
| `drizzle-bun-sql` | Drizzle ORM on Bun's SQL driver, with relational queries | `drizzle-orm:0.45.4`, `bun:1.4.5` |
| `knex` | Knex query builder | `knex:3.3.0`, `pg:8.23.1` |
| `prisma` | Prisma with `@prisma/adapter-pg` | `@prisma/client:7.10.1`, `@prisma/adapter-pg:7.10.1`, `pg:8.23.1` |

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
| bun-sql | 841.3 µs | 824.2 µs – 868.6 µs | 845.8 µs | 1.70 ms | 1.00x |
| reylo-bun-sql | 918.3 µs | 895.1 µs – 948.6 µs | 937.3 µs | 1.85 ms | 1.09x |
| kysely-bun-sql | 1.06 ms | 1.03 ms – 1.06 ms | 1.06 ms | 1.92 ms | 1.26x |
| drizzle-bun-sql | 1.18 ms | 1.17 ms – 1.32 ms | 1.20 ms | 2.42 ms | 1.40x |
| pg | 1.21 ms | 1.17 ms – 1.21 ms | 1.23 ms | 2.19 ms | 1.44x |
| kysely | 1.35 ms | 1.34 ms – 1.41 ms | 1.38 ms | 2.72 ms | 1.60x |
| reylo | 1.35 ms | 1.34 ms – 1.49 ms | 1.39 ms | 2.72 ms | 1.61x |
| knex | 1.47 ms | 1.44 ms – 1.48 ms | 1.53 ms | 2.98 ms | 1.75x |
| drizzle | 1.57 ms | 1.56 ms – 1.57 ms | 1.63 ms | 3.09 ms | 1.87x |
| prisma | 1.91 ms | 1.87 ms – 1.99 ms | 1.99 ms | 3.53 ms | 2.27x |

### read.events_list
200 events ordered by start date

```sql
select * from events order by starts_at limit 200
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 62.3 µs | 61.1 µs – 62.4 µs | 62.4 µs | 80.3 µs | 1.00x |
| kysely-bun-sql | 68.3 µs | 67.4 µs – 69.0 µs | 68.1 µs | 104.4 µs | 1.10x |
| drizzle-bun-sql | 94.1 µs | 93.8 µs – 94.7 µs | 93.5 µs | 175.4 µs | 1.51x |
| reylo | 106.1 µs | 105.9 µs – 106.3 µs | 105.4 µs | 168.9 µs | 1.70x |
| pg | 116.0 µs | 115.9 µs – 118.0 µs | 117.0 µs | 208.0 µs | 1.86x |
| reylo-bun-sql | 123.2 µs | 120.1 µs – 123.3 µs | 124.0 µs | 226.8 µs | 1.98x |
| kysely | 123.7 µs | 123.0 µs – 124.2 µs | 124.0 µs | 218.9 µs | 1.99x |
| knex | 126.0 µs | 124.5 µs – 129.7 µs | 126.0 µs | 230.6 µs | 2.02x |
| drizzle | 127.1 µs | 126.7 µs – 127.8 µs | 126.7 µs | 245.7 µs | 2.04x |
| prisma | 163.9 µs | 159.5 µs – 174.7 µs | 165.9 µs | 322.2 µs | 2.63x |

### aggregate.revenue_per_event
join + GROUP BY over all tickets

```sql
select e.id, e.title, count(t.id) as tickets, sum(t.price_cents) as revenue
from events e join tickets t on t.event_id = e.id
group by e.id, e.title order by revenue desc
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 4.74 ms | 4.66 ms – 4.80 ms | 4.79 ms | 4.86 ms | 1.00x |
| pg | 4.81 ms | 4.70 ms – 4.85 ms | 4.90 ms | 5.03 ms | 1.02x (tie) |
| kysely | 4.92 ms | 4.91 ms – 4.93 ms | 5.02 ms | 5.23 ms | 1.04x |
| reylo | 4.93 ms | 4.91 ms – 5.13 ms | 5.05 ms | 5.18 ms | 1.04x |
| knex | 4.95 ms | 4.87 ms – 4.96 ms | 5.05 ms | 5.20 ms | 1.04x |
| reylo-bun-sql | 5.00 ms | 4.97 ms – 5.01 ms | 5.15 ms | 5.27 ms | 1.06x |
| kysely-bun-sql | 5.03 ms | 4.97 ms – 5.05 ms | 5.11 ms | 5.26 ms | 1.06x |
| prisma | 5.07 ms | 5.05 ms – 5.49 ms | 5.20 ms | 5.46 ms | 1.07x |
| drizzle | 5.07 ms | 5.00 ms – 5.10 ms | 5.28 ms | 5.60 ms | 1.07x |
| drizzle-bun-sql | 5.12 ms | 5.11 ms – 5.23 ms | 5.35 ms | 5.53 ms | 1.08x |

### aggregate.revenue_per_ticket
join with every ticket returned as its own row (no GROUP BY, ~50k rows)

```sql
select e.id, e.title, t.id as ticket_id, t.price_cents
from events e join tickets t on t.event_id = e.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 7.19 ms | 7.12 ms – 7.24 ms | 7.30 ms | 7.66 ms | 1.00x |
| kysely-bun-sql | 7.78 ms | 7.77 ms – 7.80 ms | 7.91 ms | 8.37 ms | 1.08x |
| kysely | 9.52 ms | 9.48 ms – 9.78 ms | 9.97 ms | 10.43 ms | 1.32x |
| knex | 9.68 ms | 9.60 ms – 9.70 ms | 10.18 ms | 10.71 ms | 1.35x |
| pg | 9.70 ms | 9.65 ms – 9.84 ms | 10.09 ms | 10.56 ms | 1.35x |
| reylo | 10.24 ms | 10.16 ms – 10.55 ms | 10.67 ms | 11.14 ms | 1.42x |
| prisma | 11.11 ms | 11.07 ms – 12.51 ms | 11.54 ms | 12.44 ms | 1.54x |
| drizzle-bun-sql | 11.77 ms | 11.64 ms – 11.88 ms | 12.05 ms | 12.49 ms | 1.64x |
| reylo-bun-sql | 13.91 ms | 13.33 ms – 13.98 ms | 14.41 ms | 15.24 ms | 1.94x |
| drizzle | 14.28 ms | 14.21 ms – 14.31 ms | 14.93 ms | 15.63 ms | 1.99x |

### aggregate.sales_by_day
tickets and revenue per day, excluding refunds

```sql
select date_trunc('day', t.created_at) as day, count(t.id) as tickets, sum(t.price_cents) as revenue
from tickets t where t.status <> 'refunded'
group by day order by day
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 7.40 ms | 7.40 ms – 7.52 ms | 7.44 ms | 7.52 ms | 1.00x |
| pg | 7.51 ms | 7.45 ms – 7.55 ms | 7.55 ms | 7.68 ms | 1.01x (tie) |
| reylo | 7.58 ms | 7.57 ms – 7.63 ms | 7.62 ms | 7.92 ms | 1.02x |
| reylo-bun-sql | 7.61 ms | 7.61 ms – 7.63 ms | 7.68 ms | 7.83 ms | 1.03x |
| drizzle | 7.66 ms | 7.58 ms – 7.78 ms | 7.73 ms | 8.08 ms | 1.03x |
| knex | 7.66 ms | 7.64 ms – 7.70 ms | 7.75 ms | 7.88 ms | 1.03x |
| prisma | 7.67 ms | 7.62 ms – 7.99 ms | 7.73 ms | 7.91 ms | 1.04x |
| drizzle-bun-sql | 7.73 ms | 7.71 ms – 7.75 ms | 7.81 ms | 7.96 ms | 1.04x |
| kysely-bun-sql | 7.77 ms | 7.72 ms – 7.83 ms | 7.84 ms | 8.00 ms | 1.05x |
| kysely | 7.78 ms | 7.74 ms – 7.94 ms | 7.88 ms | 8.20 ms | 1.05x |

### paginate.tickets_keyset
20 keyset pages of 100 tickets

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 981.8 µs | 956.2 µs – 983.7 µs | 973.8 µs | 1.80 ms | 1.00x |
| kysely-bun-sql | 1.14 ms | 1.13 ms – 1.16 ms | 1.14 ms | 1.72 ms | 1.16x |
| pg | 1.31 ms | 1.31 ms – 1.32 ms | 1.31 ms | 1.96 ms | 1.34x |
| drizzle-bun-sql | 1.38 ms | 1.37 ms – 1.40 ms | 1.39 ms | 2.21 ms | 1.40x |
| knex | 1.43 ms | 1.42 ms – 1.43 ms | 1.43 ms | 2.22 ms | 1.45x |
| reylo | 1.43 ms | 1.40 ms – 1.47 ms | 1.43 ms | 1.99 ms | 1.46x |
| kysely | 1.43 ms | 1.42 ms – 1.52 ms | 1.45 ms | 2.07 ms | 1.46x |
| drizzle | 1.72 ms | 1.69 ms – 1.74 ms | 1.73 ms | 2.56 ms | 1.75x |
| reylo-bun-sql | 1.72 ms | 1.70 ms – 1.73 ms | 1.57 ms | 3.12 ms | 1.75x |
| prisma | 1.86 ms | 1.86 ms – 2.33 ms | 1.86 ms | 2.68 ms | 1.89x |

### paginate.tickets_keyset_large
20 keyset pages of 1,000 tickets (20k rows)

```sql
select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 3.90 ms | 3.89 ms – 3.92 ms | 3.96 ms | 4.10 ms | 1.00x |
| kysely-bun-sql | 4.15 ms | 4.12 ms – 4.16 ms | 4.21 ms | 4.68 ms | 1.07x |
| kysely | 5.84 ms | 5.83 ms – 6.35 ms | 5.96 ms | 6.15 ms | 1.50x |
| pg | 5.89 ms | 5.78 ms – 5.95 ms | 5.99 ms | 6.28 ms | 1.51x |
| knex | 6.04 ms | 5.91 ms – 6.06 ms | 6.15 ms | 6.46 ms | 1.55x |
| drizzle-bun-sql | 6.07 ms | 5.96 ms – 6.26 ms | 6.16 ms | 6.85 ms | 1.56x |
| reylo | 6.10 ms | 6.05 ms – 6.17 ms | 6.20 ms | 6.38 ms | 1.56x |
| drizzle | 7.68 ms | 7.63 ms – 7.72 ms | 7.83 ms | 8.06 ms | 1.97x |
| prisma | 9.39 ms | 9.29 ms – 10.54 ms | 9.28 ms | 11.92 ms | 2.41x |
| reylo-bun-sql | 12.99 ms | 12.92 ms – 13.11 ms | 14.53 ms | 22.55 ms | 3.33x |

### search.fuzzy_patron
20 Levenshtein searches (fuzzystrmatch)

```sql
select id, name, levenshtein(name, $1) as distance from patrons
where levenshtein(name, $1) <= 3 order by distance, id limit 10
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 11.74 ms | 11.44 ms – 11.98 ms | 12.36 ms | 12.43 ms | 1.00x |
| pg | 12.04 ms | 11.63 ms – 12.23 ms | 12.71 ms | 12.84 ms | 1.03x (tie) |
| reylo | 12.40 ms | 12.38 ms – 13.08 ms | 13.28 ms | 13.43 ms | 1.06x |
| kysely-bun-sql | 12.49 ms | 12.31 ms – 12.52 ms | 13.40 ms | 13.57 ms | 1.06x |
| knex | 12.58 ms | 12.53 ms – 12.74 ms | 13.51 ms | 13.74 ms | 1.07x |
| kysely | 12.61 ms | 12.28 ms – 12.67 ms | 13.29 ms | 13.77 ms | 1.07x |
| reylo-bun-sql | 12.74 ms | 12.72 ms – 12.86 ms | 13.06 ms | 13.93 ms | 1.08x |
| drizzle-bun-sql | 12.94 ms | 12.89 ms – 13.13 ms | 13.98 ms | 14.30 ms | 1.10x |
| prisma | 12.99 ms | 12.79 ms – 13.34 ms | 13.75 ms | 14.07 ms | 1.11x |
| drizzle | 13.05 ms | 12.97 ms – 13.26 ms | 14.22 ms | 14.48 ms | 1.11x |

### fetch.tickets_export
all ~50k tickets joined with their event title, in one query

```sql
select t.id, t.patron_id, t.event_id, e.title, t.zone, t.price_cents, t.status, t.created_at
from tickets t join events e on e.id = t.event_id order by t.id
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 13.84 ms | 13.39 ms – 13.98 ms | 14.23 ms | 14.54 ms | 1.00x |
| kysely-bun-sql | 17.11 ms | 17.05 ms – 17.13 ms | 17.28 ms | 17.54 ms | 1.24x |
| reylo | 23.37 ms | 22.97 ms – 26.26 ms | 23.85 ms | 24.51 ms | 1.69x |
| drizzle-bun-sql | 25.44 ms | 25.41 ms – 25.86 ms | 25.77 ms | 26.09 ms | 1.84x |
| pg | 27.50 ms | 27.49 ms – 27.89 ms | 28.09 ms | 28.82 ms | 1.99x |
| knex | 27.70 ms | 27.49 ms – 27.84 ms | 28.09 ms | 28.83 ms | 2.00x |
| kysely | 27.77 ms | 27.45 ms – 28.85 ms | 28.38 ms | 29.22 ms | 2.01x |
| drizzle | 31.64 ms | 31.64 ms – 31.68 ms | 32.86 ms | 33.75 ms | 2.29x |
| reylo-bun-sql | 36.04 ms | 35.38 ms – 36.52 ms | 36.62 ms | 37.55 ms | 2.60x |
| prisma | 70.99 ms | 70.28 ms – 78.06 ms | 74.68 ms | 75.20 ms | 5.13x |

### nplus1.events_tickets
1 + 20 queries: events, then tickets per event

```sql
select * from events where id = any($1::int[]);
-- then, once per event:
select * from tickets where event_id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 1.94 ms | 1.88 ms – 1.94 ms | 1.97 ms | 2.32 ms | 1.00x |
| kysely-bun-sql | 2.00 ms | 1.97 ms – 2.07 ms | 2.02 ms | 2.34 ms | 1.03x |
| drizzle-bun-sql | 2.73 ms | 2.73 ms – 2.76 ms | 2.78 ms | 3.18 ms | 1.41x |
| reylo | 3.34 ms | 3.28 ms – 3.70 ms | 3.43 ms | 3.74 ms | 1.72x |
| pg | 3.57 ms | 3.55 ms – 3.59 ms | 3.64 ms | 3.84 ms | 1.84x |
| kysely | 3.66 ms | 3.65 ms – 3.68 ms | 3.74 ms | 4.05 ms | 1.89x |
| knex | 3.77 ms | 3.71 ms – 3.83 ms | 3.86 ms | 4.40 ms | 1.95x |
| drizzle | 3.96 ms | 3.96 ms – 3.99 ms | 4.08 ms | 4.50 ms | 2.05x |
| prisma | 5.10 ms | 5.01 ms – 5.58 ms | 5.28 ms | 5.49 ms | 2.63x |
| reylo-bun-sql | 6.04 ms | 6.03 ms – 6.20 ms | 6.33 ms | 8.54 ms | 3.12x |

### eager.events_tickets
1 query: 20 events joined with their tickets

```sql
select e.id, e.title, t.id as ticket_id, t.zone, t.price_cents
from events e left join tickets t on t.event_id = e.id
where e.id = any($1::int[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 1.79 ms | 1.71 ms – 1.84 ms | 1.81 ms | 2.05 ms | 1.00x |
| pg | 1.85 ms | 1.82 ms – 1.87 ms | 1.89 ms | 2.12 ms | 1.03x (tie) |
| knex | 1.91 ms | 1.78 ms – 1.93 ms | 1.94 ms | 2.15 ms | 1.06x (tie) |
| kysely-bun-sql | 1.95 ms | 1.94 ms – 1.96 ms | 1.97 ms | 2.10 ms | 1.09x |
| reylo | 1.97 ms | 1.78 ms – 2.11 ms | 2.01 ms | 2.58 ms | 1.10x (tie) |
| kysely | 1.99 ms | 1.99 ms – 2.02 ms | 2.01 ms | 2.16 ms | 1.11x |
| drizzle-bun-sql | 4.53 ms | 4.43 ms – 4.86 ms | 4.60 ms | 7.21 ms | 2.52x |
| drizzle | 4.94 ms | 4.77 ms – 5.06 ms | 4.70 ms | 8.05 ms | 2.75x |
| reylo-bun-sql | 5.11 ms | 4.86 ms – 5.47 ms | 5.77 ms | 7.50 ms | 2.85x |
| prisma | 5.18 ms | 5.11 ms – 5.19 ms | 6.03 ms | 7.29 ms | 2.89x |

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
| bun-sql | 1.38 ms | 1.37 ms – 1.41 ms | 1.41 ms | 1.53 ms | 1.00x |
| reylo-bun-sql | 1.46 ms | 1.44 ms – 1.48 ms | 1.50 ms | 1.71 ms | 1.06x |
| kysely-bun-sql | 1.67 ms | 1.66 ms – 1.70 ms | 1.71 ms | 2.05 ms | 1.22x |
| pg | 2.65 ms | 2.53 ms – 2.74 ms | 2.69 ms | 2.85 ms | 1.93x |
| reylo | 2.66 ms | 2.65 ms – 2.71 ms | 2.71 ms | 2.90 ms | 1.93x |
| drizzle-bun-sql | 2.70 ms | 2.69 ms – 2.70 ms | 2.75 ms | 3.81 ms | 1.96x |
| kysely | 2.70 ms | 2.68 ms – 2.70 ms | 2.74 ms | 3.01 ms | 1.96x |
| knex | 2.92 ms | 2.90 ms – 2.93 ms | 2.96 ms | 3.23 ms | 2.12x |
| drizzle | 3.87 ms | 3.86 ms – 3.94 ms | 3.98 ms | 4.57 ms | 2.81x |
| prisma | 4.18 ms | 4.06 ms – 4.69 ms | 4.28 ms | 5.36 ms | 3.04x |

### write.insert_patrons
bulk insert of 200 patrons

```sql
insert into patrons (name, email) select * from unnest($1::text[], $2::text[])
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 839.7 µs | 829.9 µs – 872.3 µs | 984.7 µs | 1.14 ms | 1.00x |
| pg | 862.0 µs | 845.7 µs – 975.6 µs | 1.02 ms | 1.20 ms | 1.03x (tie) |
| reylo-bun-sql | 965.6 µs | 941.3 µs – 1.02 ms | 1.07 ms | 1.70 ms | 1.15x |
| reylo | 966.8 µs | 958.4 µs – 1.04 ms | 1.14 ms | 1.76 ms | 1.15x |
| knex | 1.02 ms | 1.01 ms – 1.03 ms | 1.25 ms | 1.65 ms | 1.21x |
| kysely-bun-sql | 1.06 ms | 1.03 ms – 1.09 ms | 1.18 ms | 1.94 ms | 1.26x |
| kysely | 1.12 ms | 1.11 ms – 1.13 ms | 1.27 ms | 2.11 ms | 1.33x |
| drizzle-bun-sql | 1.53 ms | 1.51 ms – 1.56 ms | 1.44 ms | 4.43 ms | 1.83x |
| drizzle | 1.78 ms | 1.77 ms – 1.83 ms | 1.77 ms | 4.45 ms | 2.12x |
| prisma | 3.99 ms | 3.76 ms – 4.02 ms | 5.28 ms | 9.24 ms | 4.75x |

### write.checkin_tickets
50 ticket status updates

```sql
update tickets set status = 'used' where id = $1
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 3.24 ms | 3.19 ms – 3.30 ms | 3.25 ms | 3.79 ms | 1.00x |
| reylo-bun-sql | 3.26 ms | 3.24 ms – 3.36 ms | 3.33 ms | 4.21 ms | 1.01x (tie) |
| kysely-bun-sql | 3.48 ms | 3.42 ms – 3.56 ms | 3.48 ms | 5.26 ms | 1.08x |
| pg | 3.49 ms | 3.35 ms – 3.61 ms | 3.63 ms | 4.08 ms | 1.08x |
| drizzle-bun-sql | 3.60 ms | 3.55 ms – 3.60 ms | 3.54 ms | 6.04 ms | 1.11x |
| reylo | 3.67 ms | 3.62 ms – 3.71 ms | 3.74 ms | 4.61 ms | 1.13x |
| kysely | 3.80 ms | 3.50 ms – 3.84 ms | 3.78 ms | 5.89 ms | 1.17x |
| knex | 3.89 ms | 3.77 ms – 3.90 ms | 3.88 ms | 4.97 ms | 1.20x |
| drizzle | 4.06 ms | 3.90 ms – 4.20 ms | 4.04 ms | 6.12 ms | 1.25x |
| prisma | 5.01 ms | 4.79 ms – 5.16 ms | 4.96 ms | 7.28 ms | 1.55x |

### write.scan_entry
50 entry checks + access_scans inserts

```sql
select exists (select 1 from tickets where id = $1 and status = 'valid') as allowed;
insert into access_scans (ticket_id, allowed) values ($1, $2)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 4.23 ms | 3.83 ms – 4.25 ms | 4.25 ms | 4.33 ms | 1.00x |
| reylo-bun-sql | 4.43 ms | 4.24 ms – 4.43 ms | 4.46 ms | 4.58 ms | 1.05x (tie) |
| kysely-bun-sql | 4.77 ms | 4.73 ms – 4.80 ms | 4.82 ms | 5.02 ms | 1.13x |
| drizzle-bun-sql | 4.93 ms | 4.92 ms – 4.93 ms | 5.11 ms | 5.36 ms | 1.17x |
| pg | 4.96 ms | 4.93 ms – 5.15 ms | 5.17 ms | 5.36 ms | 1.17x |
| kysely | 5.12 ms | 4.92 ms – 5.26 ms | 5.29 ms | 5.76 ms | 1.21x |
| reylo | 5.25 ms | 5.22 ms – 5.33 ms | 5.34 ms | 5.51 ms | 1.24x |
| knex | 5.41 ms | 5.34 ms – 5.42 ms | 5.51 ms | 5.79 ms | 1.28x |
| drizzle | 5.83 ms | 5.63 ms – 5.93 ms | 5.98 ms | 6.42 ms | 1.38x |
| prisma | 6.58 ms | 6.58 ms – 6.66 ms | 6.71 ms | 6.99 ms | 1.56x |

### write.upsert_patrons
20 single-row upserts on existing emails (insert ... on conflict do update)

```sql
insert into patrons (name, email) values ($1, $2)
on conflict (email) do update set name = excluded.name
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| bun-sql | 1.25 ms | 1.13 ms – 1.30 ms | 1.32 ms | 1.38 ms | 1.00x |
| reylo-bun-sql | 1.28 ms | 1.27 ms – 1.28 ms | 1.35 ms | 1.44 ms | 1.02x (tie) |
| kysely-bun-sql | 1.42 ms | 1.37 ms – 1.45 ms | 1.46 ms | 1.67 ms | 1.14x |
| drizzle-bun-sql | 1.43 ms | 1.39 ms – 1.45 ms | 1.46 ms | 1.62 ms | 1.15x |
| pg | 1.45 ms | 1.40 ms – 1.46 ms | 1.47 ms | 1.59 ms | 1.16x |
| reylo | 1.51 ms | 1.39 ms – 1.52 ms | 1.53 ms | 1.62 ms | 1.21x |
| knex | 1.55 ms | 1.48 ms – 1.57 ms | 1.58 ms | 1.72 ms | 1.24x |
| kysely | 1.58 ms | 1.48 ms – 1.59 ms | 1.60 ms | 1.80 ms | 1.27x |
| drizzle | 1.59 ms | 1.56 ms – 1.67 ms | 1.65 ms | 1.80 ms | 1.28x |
| prisma | 1.79 ms | 1.74 ms – 1.82 ms | 1.88 ms | 2.16 ms | 1.43x |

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
| bun-sql | 3.62 ms | 3.43 ms – 3.63 ms | 3.67 ms | 3.82 ms | 1.00x |
| reylo-bun-sql | 3.76 ms | 3.69 ms – 3.84 ms | 3.83 ms | 4.62 ms | 1.04x |
| kysely-bun-sql | 3.76 ms | 3.72 ms – 3.85 ms | 3.83 ms | 4.28 ms | 1.04x |
| drizzle-bun-sql | 4.00 ms | 3.99 ms – 4.02 ms | 4.07 ms | 4.38 ms | 1.11x |
| pg | 4.05 ms | 3.99 ms – 4.16 ms | 4.10 ms | 4.25 ms | 1.12x |
| reylo | 4.23 ms | 4.23 ms – 4.33 ms | 4.30 ms | 4.57 ms | 1.17x |
| kysely | 4.32 ms | 4.29 ms – 4.43 ms | 4.39 ms | 4.81 ms | 1.19x |
| drizzle | 4.59 ms | 4.55 ms – 4.87 ms | 4.67 ms | 5.07 ms | 1.27x |
| knex | 4.72 ms | 4.70 ms – 4.74 ms | 4.84 ms | 5.41 ms | 1.31x |
| prisma | 6.37 ms | 6.31 ms – 6.79 ms | 6.60 ms | 7.43 ms | 1.76x |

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
| bun-sql | 1.73 ms | 1.73 ms – 1.77 ms | 1.77 ms | 1.96 ms | 1.00x |
| reylo-bun-sql | 1.77 ms | 1.77 ms – 1.79 ms | 1.82 ms | 2.04 ms | 1.02x (tie) |
| pg | 1.87 ms | 1.83 ms – 1.93 ms | 1.90 ms | 2.10 ms | 1.08x |
| kysely-bun-sql | 1.88 ms | 1.85 ms – 1.89 ms | 1.94 ms | 2.21 ms | 1.08x |
| reylo | 2.00 ms | 1.99 ms – 2.01 ms | 2.05 ms | 2.27 ms | 1.15x |
| drizzle-bun-sql | 2.01 ms | 1.97 ms – 2.03 ms | 2.07 ms | 2.26 ms | 1.16x |
| kysely | 2.08 ms | 2.07 ms – 2.11 ms | 2.13 ms | 2.40 ms | 1.20x |
| drizzle | 2.35 ms | 2.27 ms – 2.43 ms | 2.42 ms | 2.65 ms | 1.35x |
| knex | 2.39 ms | 2.28 ms – 2.43 ms | 2.43 ms | 2.77 ms | 1.38x |
| prisma | 3.14 ms | 3.00 ms – 3.28 ms | 3.16 ms | 3.78 ms | 1.81x |

### concurrent.patron_lookups
50 primary-key lookups issued at once, queued on a pool of 10

```sql
select * from patrons where id = $1 (50 in parallel)
```

| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |
| --- | --- | --- | --- | --- | --- |
| prisma | 231.8 µs | 231.1 µs – 272.4 µs | 230.6 µs | 650.6 µs | 1.00x |
| bun-sql | 233.8 µs | 233.1 µs – 234.9 µs | 246.5 µs | 272.5 µs | 1.01x (tie) |
| reylo-bun-sql | 289.3 µs | 288.9 µs – 290.9 µs | 293.6 µs | 509.6 µs | 1.25x |
| pg | 407.8 µs | 404.5 µs – 408.5 µs | 410.3 µs | 710.5 µs | 1.76x |
| kysely-bun-sql | 447.1 µs | 446.7 µs – 452.5 µs | 449.9 µs | 727.6 µs | 1.93x |
| reylo | 475.6 µs | 456.2 µs – 478.4 µs | 486.8 µs | 847.0 µs | 2.05x |
| kysely | 494.9 µs | 486.6 µs – 516.3 µs | 491.9 µs | 872.6 µs | 2.14x |
| drizzle-bun-sql | 497.4 µs | 496.0 µs – 504.7 µs | 502.9 µs | 771.8 µs | 2.15x |
| knex | 537.9 µs | 535.6 µs – 538.5 µs | 530.7 µs | 963.1 µs | 2.32x |
| drizzle | 724.7 µs | 713.6 µs – 890.2 µs | 740.3 µs | 1.12 ms | 3.13x |

### Overall
Average finishing position across all scenarios, ordered by each scenario's median time (1.0 would mean first in every one).

| adapter | avg position | scenarios |
| --- | --- | --- |
| bun-sql | 1.1 | 19/19 |
| kysely-bun-sql | 3.6 | 19/19 |
| pg | 3.8 | 19/19 |
| reylo | 5.1 | 19/19 |
| reylo-bun-sql | 5.2 | 19/19 |
| drizzle-bun-sql | 5.8 | 19/19 |
| kysely | 6.3 | 19/19 |
| knex | 6.6 | 19/19 |
| drizzle | 8.6 | 19/19 |
| prisma | 8.9 | 19/19 |

### Head-to-Head Win Rate
Each adapter is compared with every other adapter in every scenario. A matchup is a win when the adapter's median is lower; when the min–max ranges overlap, it counts as half a win. The rate is wins divided by matchups.

| adapter | wins | matchups | win rate |
| --- | --- | --- | --- |
| bun-sql | 165 | 171 | 96.5% |
| kysely-bun-sql | 121 | 171 | 70.8% |
| pg | 118 | 171 | 69.0% |
| reylo-bun-sql | 91.5 | 171 | 53.5% |
| reylo | 86 | 171 | 50.3% |
| drizzle-bun-sql | 81 | 171 | 47.4% |
| kysely | 76.5 | 171 | 44.7% |
| knex | 66.5 | 171 | 38.9% |
| drizzle | 29 | 171 | 17.0% |
| prisma | 20.5 | 171 | 12.0% |

### Position Points
Each scenario awards points by finishing position: 10 points for 1st, 9 for 2nd, down to 1 for last. The total is summed across all 19 scenarios.

| adapter | points | max |
| --- | --- | --- |
| bun-sql | 189 | 190 |
| kysely-bun-sql | 140 | 190 |
| pg | 137 | 190 |
| reylo | 112 | 190 |
| reylo-bun-sql | 110 | 190 |
| drizzle-bun-sql | 99 | 190 |
| kysely | 89 | 190 |
| knex | 84 | 190 |
| drizzle | 46 | 190 |
| prisma | 39 | 190 |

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
