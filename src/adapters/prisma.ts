import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { POOL_MAX } from "../config";
import type { Adapter } from "../types";

let prisma: PrismaClient;

export default {
  name: "prisma",
  async setup(url) {
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url, max: POOL_MAX }) });
  },
  async teardown() {
    await prisma.$disconnect();
  },
  ops: {
    "read.patron_by_id": async ({ patronIds }) => {
      for (const id of patronIds) await prisma.patron.findUnique({ where: { id } });
    },
    "read.events_list": async () => {
      await prisma.event.findMany({ orderBy: { startsAt: "asc" }, take: 200 });
    },
    "aggregate.revenue_per_event": async () => {
      await prisma.$queryRaw`select e.id, e.title, count(t.id)::int as tickets, sum(t.price_cents)::int as revenue
        from events e join tickets t on t.event_id = e.id
        group by e.id, e.title order by revenue desc`;
    },
    "aggregate.revenue_per_ticket": async () => {
      await prisma.$queryRaw`select e.id, e.title, t.id as ticket_id, t.price_cents
        from events e join tickets t on t.event_id = e.id`;
    },
    "aggregate.sales_by_day": async () => {
      await prisma.$queryRaw`select date_trunc('day', t.created_at) as day, count(t.id)::int as tickets, sum(t.price_cents)::int as revenue
        from tickets t where t.status <> 'refunded'
        group by day order by day`;
    },
    "paginate.tickets_keyset": async ({ pageSize, pages }) => {
      let cursor = 0;
      for (let page = 0; page < pages; page++) {
        const rows = await prisma.ticket.findMany({
          where: { id: { gt: cursor } },
          orderBy: { id: "asc" },
          take: pageSize,
          select: { id: true, patronId: true, eventId: true, zone: true, priceCents: true },
        });
        cursor = rows.at(-1)?.id ?? 0;
      }
    },
    "paginate.tickets_keyset_large": async ({ largePageSize, pages }) => {
      let cursor = 0;
      for (let page = 0; page < pages; page++) {
        const rows = await prisma.ticket.findMany({
          where: { id: { gt: cursor } },
          orderBy: { id: "asc" },
          take: largePageSize,
          select: { id: true, patronId: true, eventId: true, zone: true, priceCents: true },
        });
        cursor = rows.at(-1)?.id ?? 0;
      }
    },
    "search.fuzzy_patron": async ({ searchTerms }) => {
      for (const term of searchTerms) {
        await prisma.$queryRaw`select id, name, levenshtein(name, ${term}) as distance from patrons
          where levenshtein(name, ${term}) <= 3 order by distance, id limit 10`;
      }
    },
    "nplus1.events_tickets": async ({ eventIds }) => {
      const events = await prisma.event.findMany({ where: { id: { in: eventIds } } });
      for (const event of events) {
        await prisma.ticket.findMany({ where: { eventId: event.id } });
      }
    },
    "eager.events_tickets": async ({ eventIds }) => {
      await prisma.event.findMany({ where: { id: { in: eventIds } }, include: { tickets: true } });
    },
    "json.patron_tickets": async ({ patronIds }) => {
      for (const id of patronIds) {
        await prisma.patron.findUnique({
          where: { id },
          select: {
            id: true,
            name: true,
            tickets: { select: { id: true, eventId: true, zone: true, priceCents: true } },
          },
        });
      }
    },
    "fetch.tickets_export": async () => {
      await prisma.ticket.findMany({
        orderBy: { id: "asc" },
        select: {
          id: true,
          patronId: true,
          eventId: true,
          zone: true,
          priceCents: true,
          status: true,
          createdAt: true,
          event: { select: { title: true } },
        },
      });
    },
    "join.patrons_tickets_events": async () => {
      await prisma.$queryRaw`select p.id as patron_id, p.name, t.id as ticket_id, t.price_cents, e.id as event_id, e.title
        from patrons p join tickets t on t.patron_id = p.id
        join events e on e.id = t.event_id`;
    },
    "write.insert_patrons": async (params) => {
      await prisma.patron.createMany({ data: params.newPatrons(200) });
    },
    "write.upsert_patrons": async ({ syncPatrons }) => {
      for (const p of syncPatrons) {
        await prisma.patron.upsert({ where: { email: p.email }, update: { name: p.name }, create: p });
      }
    },
    "write.checkin_tickets": async ({ ticketIds }) => {
      for (const id of ticketIds) {
        await prisma.ticket.update({ where: { id }, data: { status: "used" } });
      }
    },
    "write.scan_entry": async ({ ticketIds }) => {
      for (const id of ticketIds) {
        const valid = await prisma.ticket.findFirst({ where: { id, status: "valid" }, select: { id: true } });
        await prisma.accessScan.create({ data: { ticketId: id, allowed: valid !== null } });
      }
    },
    "tx.buy_ticket": async ({ purchases }) => {
      for (const p of purchases) {
        await prisma.$transaction(async (tx) => {
          await tx.$queryRaw`select sold, capacity from events where id = ${p.eventId} for update`;
          const ticket = await tx.ticket.create({
            data: { patronId: p.patronId, eventId: p.eventId, zone: p.zone, priceCents: p.priceCents },
          });
          await tx.payment.create({ data: { ticketId: ticket.id, amountCents: p.priceCents, status: "captured" } });
          await tx.event.update({ where: { id: p.eventId }, data: { sold: { increment: 1 } } });
        });
      }
    },
    "concurrent.patron_lookups": async ({ patronIds }) => {
      await Promise.all(patronIds.map((id) => prisma.patron.findUnique({ where: { id } })));
    },
    "tx.rollback_purchase": async ({ purchases }) => {
      for (const p of purchases) {
        await prisma
          .$transaction(async (tx) => {
            const ticket = await tx.ticket.create({
              data: { patronId: p.patronId, eventId: p.eventId, zone: p.zone, priceCents: p.priceCents },
            });
            await tx.payment.create({ data: { ticketId: ticket.id, amountCents: p.priceCents, status: "captured" } });
            throw new Error("rollback");
          })
          .catch(() => {});
      }
    },
  },
} satisfies Adapter;
