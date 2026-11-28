export const SCENARIOS = [
  {
    id: "read.patron_by_id",
    group: "Reads",
    description: "50 primary-key lookups",
    query: "select * from patrons where id = $1",
  },
  {
    id: "read.events_list",
    group: "Reads",
    description: "200 events ordered by start date",
    query: "select * from events order by starts_at limit 200",
  },
  {
    id: "aggregate.revenue_per_event",
    group: "Aggregates",
    description: "join + GROUP BY over all tickets",
    query: `select e.id, e.title, count(t.id) as tickets, sum(t.price_cents) as revenue
from events e join tickets t on t.event_id = e.id
group by e.id, e.title order by revenue desc`,
  },
  {
    id: "aggregate.revenue_per_ticket",
    group: "Aggregates",
    description: "join with every ticket returned as its own row (no GROUP BY, ~50k rows)",
    query: `select e.id, e.title, t.id as ticket_id, t.price_cents
from events e join tickets t on t.event_id = e.id`,
  },
  {
    id: "aggregate.sales_by_day",
    group: "Aggregates",
    description: "tickets and revenue per day, excluding refunds",
    query: `select date_trunc('day', t.created_at) as day, count(t.id) as tickets, sum(t.price_cents) as revenue
from tickets t where t.status <> 'refunded'
group by day order by day`,
  },
  {
    id: "paginate.tickets_keyset",
    group: "Aggregates",
    description: "20 keyset pages of 100 tickets",
    query: "select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2",
  },
  {
    id: "paginate.tickets_keyset_large",
    group: "Aggregates",
    description: "20 keyset pages of 1,000 tickets (20k rows)",
    query: "select id, patron_id, event_id, zone, price_cents from tickets where id > $1 order by id limit $2",
  },
  {
    id: "search.fuzzy_patron",
    group: "Search",
    description: "20 Levenshtein searches (fuzzystrmatch)",
    query: `select id, name, levenshtein(name, $1) as distance from patrons
where levenshtein(name, $1) <= 3 order by distance, id limit 10`,
  },
  {
    id: "fetch.tickets_export",
    group: "Exports",
    description: "all ~50k tickets joined with their event title, in one query",
    query: `select t.id, t.patron_id, t.event_id, e.title, t.zone, t.price_cents, t.status, t.created_at
from tickets t join events e on e.id = t.event_id order by t.id`,
  },
  {
    id: "join.patrons_tickets_events",
    group: "Relations",
    description: "patrons joined with their tickets and each ticket's event, one row per ticket (~50k rows)",
    query: `select p.id as patron_id, p.name, t.id as ticket_id, t.price_cents, e.id as event_id, e.title
from patrons p join tickets t on t.patron_id = p.id
join events e on e.id = t.event_id`,
  },
  {
    id: "nplus1.events_tickets",
    group: "Relations",
    description: "1 + 20 queries: events, then tickets per event",
    query: `select * from events where id = any($1::int[]);
-- then, once per event:
select * from tickets where event_id = $1`,
  },
  {
    id: "eager.events_tickets",
    group: "Relations",
    description: "1 query: 20 events joined with their tickets",
    query: `select e.id, e.title, t.id as ticket_id, t.zone, t.price_cents
from events e left join tickets t on t.event_id = e.id
where e.id = any($1::int[])`,
  },
  {
    id: "json.patron_tickets",
    group: "Relations",
    description: "50 patrons with tickets as a json_agg array",
    query: `select p.id, p.name,
  coalesce(json_agg(json_build_object('id', t.id, 'event_id', t.event_id, 'zone', t.zone, 'price_cents', t.price_cents))
    filter (where t.id is not null), '[]') as tickets
from patrons p left join tickets t on t.patron_id = p.id
where p.id = $1 group by p.id`,
  },
  {
    id: "write.insert_patrons",
    group: "Writes",
    description: "bulk insert of 200 patrons",
    query: "insert into patrons (name, email) select * from unnest($1::text[], $2::text[])",
  },
  {
    id: "write.checkin_tickets",
    group: "Writes",
    description: "50 ticket status updates",
    query: "update tickets set status = 'used' where id = $1",
  },
  {
    id: "write.scan_entry",
    group: "Writes",
    description: "50 entry checks + access_scans inserts",
    query: `select exists (select 1 from tickets where id = $1 and status = 'valid') as allowed;
insert into access_scans (ticket_id, allowed) values ($1, $2)`,
  },
  {
    id: "write.upsert_patrons",
    group: "Writes",
    description: "20 single-row upserts on existing emails (insert ... on conflict do update)",
    query: `insert into patrons (name, email) values ($1, $2)
on conflict (email) do update set name = excluded.name`,
  },
  {
    id: "tx.buy_ticket",
    group: "Transactions",
    description: "20 purchases: lock event, ticket, payment, bump sold",
    query: `begin;
select sold, capacity from events where id = $1 for update;
insert into tickets (patron_id, event_id, zone, price_cents) values ($1, $2, $3, $4) returning id;
insert into payments (ticket_id, amount_cents, status) values ($1, $2, 'captured');
update events set sold = sold + 1 where id = $1;
commit;`,
  },
  {
    id: "tx.rollback_purchase",
    group: "Transactions",
    description: "20 purchases rolled back after the payment insert",
    query: `begin;
insert into tickets (patron_id, event_id, zone, price_cents) values ($1, $2, $3, $4) returning id;
insert into payments (ticket_id, amount_cents, status) values ($1, $2, 'captured');
rollback;`,
  },
  {
    id: "concurrent.patron_lookups",
    group: "Concurrency",
    description: "50 primary-key lookups issued at once, queued on a pool of 10",
    query: "select * from patrons where id = $1 (50 in parallel)",
  },
] as const;
