import pg from "pg";
import { POOL_MAX } from "../config";
import type { Adapter } from "../types";
import { withTransaction } from "./pg";
import checkinTicket from "./reylo/checkin_ticket.sql";
import eventsByIds from "./reylo/events_by_ids.sql";
import eventsList from "./reylo/events_list.sql";
import eventsWithTickets from "./reylo/events_with_tickets.sql";
import fuzzyPatron from "./reylo/fuzzy_patron.sql";
import incrementSold from "./reylo/increment_sold.sql";
import insertPatrons from "./reylo/insert_patrons.sql";
import insertPayment from "./reylo/insert_payment.sql";
import insertScan from "./reylo/insert_scan.sql";
import insertTicket from "./reylo/insert_ticket.sql";
import lockEvent from "./reylo/lock_event.sql";
import patronById from "./reylo/patron_by_id.sql";
import patronTicketsJson from "./reylo/patron_tickets_json.sql";
import patronsTicketsEvents from "./reylo/patrons_tickets_events.sql";
import revenuePerEvent from "./reylo/revenue_per_event.sql";
import revenuePerTicket from "./reylo/revenue_per_ticket.sql";
import salesByDay from "./reylo/sales_by_day.sql";
import ticketIsValid from "./reylo/ticket_is_valid.sql";
import ticketsByEvent from "./reylo/tickets_by_event.sql";
import ticketsExport from "./reylo/tickets_export.sql";
import ticketsKeyset from "./reylo/tickets_keyset.sql";
import upsertPatron from "./reylo/upsert_patron.sql";

let pool: pg.Pool;

const ops: Adapter["ops"] = {
  "read.patron_by_id": async ({ patronIds }) => {
    for (const id of patronIds) await patronById.run(pool, { id });
  },
  "read.events_list": async () => {
    await eventsList.run(pool);
  },
  "aggregate.revenue_per_event": async () => {
    await revenuePerEvent.run(pool);
  },
  "aggregate.revenue_per_ticket": async () => {
    await revenuePerTicket.run(pool);
  },
  "aggregate.sales_by_day": async () => {
    await salesByDay.run(pool);
  },
  "paginate.tickets_keyset": async ({ pageSize, pages }) => {
    let cursor = 0;
    for (let page = 0; page < pages; page++) {
      const rows = await ticketsKeyset.run(pool, { cursor, page_size: pageSize });
      cursor = rows.at(-1)?.id ?? 0;
    }
  },
  "paginate.tickets_keyset_large": async ({ largePageSize, pages }) => {
    let cursor = 0;
    for (let page = 0; page < pages; page++) {
      const rows = await ticketsKeyset.run(pool, { cursor, page_size: largePageSize });
      cursor = rows.at(-1)?.id ?? 0;
    }
  },
  "search.fuzzy_patron": async ({ searchTerms }) => {
    for (const term of searchTerms) await fuzzyPatron.run(pool, { term });
  },
  "nplus1.events_tickets": async ({ eventIds }) => {
    const events = await eventsByIds.run(pool, { event_ids: eventIds });
    for (const event of events) {
      await ticketsByEvent.run(pool, { event_id: event.id });
    }
  },
  "eager.events_tickets": async ({ eventIds }) => {
    await eventsWithTickets.run(pool, { event_ids: eventIds });
  },
  "json.patron_tickets": async ({ patronIds }) => {
    for (const id of patronIds) await patronTicketsJson.run(pool, { id });
  },
  "fetch.tickets_export": async () => {
    await ticketsExport.run(pool);
  },
  "join.patrons_tickets_events": async () => {
    await patronsTicketsEvents.run(pool);
  },
  "write.insert_patrons": async (params) => {
    const rows = params.newPatrons(200);
    await insertPatrons.run(pool, { names: rows.map((r) => r.name), emails: rows.map((r) => r.email) });
  },
  "write.upsert_patrons": async ({ syncPatrons }) => {
    for (const p of syncPatrons) await upsertPatron.run(pool, { name: p.name, email: p.email });
  },
  "write.checkin_tickets": async ({ ticketIds }) => {
    for (const id of ticketIds) await checkinTicket.run(pool, { id });
  },
  "write.scan_entry": async ({ ticketIds }) => {
    for (const id of ticketIds) {
      const valid = await ticketIsValid.run(pool, { id });
      await insertScan.run(pool, { ticket_id: id, allowed: valid?.allowed ?? false });
    }
  },
  "tx.buy_ticket": async ({ purchases }) => {
    for (const p of purchases) {
      await withTransaction(pool, async (client) => {
        await lockEvent.run(client, { event_id: p.eventId });
        const ticket = await insertTicket.run(client, {
          patron_id: p.patronId,
          event_id: p.eventId,
          zone: p.zone,
          price_cents: p.priceCents,
        });
        await insertPayment.run(client, { ticket_id: ticket.id, amount_cents: p.priceCents });
        await incrementSold.run(client, { event_id: p.eventId });
      });
    }
  },
  "concurrent.patron_lookups": async ({ patronIds }) => {
    await Promise.all(patronIds.map((id) => patronById.run(pool, { id })));
  },
  "tx.rollback_purchase": async ({ purchases }) => {
    for (const p of purchases) {
      await withTransaction(pool, async (client) => {
        const ticket = await insertTicket.run(client, {
          patron_id: p.patronId,
          event_id: p.eventId,
          zone: p.zone,
          price_cents: p.priceCents,
        });
        await insertPayment.run(client, { ticket_id: ticket.id, amount_cents: p.priceCents });
        throw new Error("rollback");
      }).catch(() => {});
    }
  },
};

const adapter: Adapter = {
  name: "reylo",
  async setup(url) {
    pool = new pg.Pool({ connectionString: url, max: POOL_MAX });
  },
  async teardown() {
    await pool.end();
  },
  ops,
};

export default adapter;
