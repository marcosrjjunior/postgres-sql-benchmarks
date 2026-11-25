import { FIRST_NAMES, LAST_NAMES, PRICES_CENTS, SIZES, ZONES } from "./config";
import type { Params, Purchase } from "./types";

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(42);
const pick = <T>(items: readonly T[]): T => items[Math.floor(rand() * items.length)]!;
const idBetween = (max: number) => 1 + Math.floor(rand() * max);
const sampleIds = (max: number, count: number) => Array.from({ length: count }, () => idBetween(max));

const syncRand = mulberry32(7);
const syncIds = Array.from({ length: 20 }, () => 1 + Math.floor(syncRand() * SIZES.patrons));

const SEARCH_TERMS = [
  "Jhon Smth", "Mria Garcia", "Ben Nguyan", "Carla Jonas", "Davd Muller",
  "Eva Rosi", "Felix Silvia", "Grce Brwn", "Hugo Patil", "Isabl Kum",
  "Jack Smyth", "Karen Jnes", "Liam Garzia", "Maya Ngyen", "Noah Pattel",
  "Olivia Mueller", "Paul Browne", "Ana Smith", "Ben Jones", "Eva Kim",
];

let patronSeq = 0;

export const params: Params = {
  patronIds: sampleIds(SIZES.patrons, 50),
  eventIds: sampleIds(SIZES.events, 20),
  ticketIds: sampleIds(SIZES.tickets, 50),
  searchTerms: SEARCH_TERMS,
  purchases: Array.from({ length: 20 }, (): Purchase => ({
    patronId: idBetween(SIZES.patrons),
    eventId: idBetween(SIZES.events),
    zone: pick(ZONES),
    priceCents: pick(PRICES_CENTS),
  })),
  syncPatrons: syncIds.map((id) => ({ name: `Synced Patron ${id}`, email: `patron${id}@example.com` })),
  pageSize: 100,
  largePageSize: 1000,
  pages: 20,
  newPatrons(count) {
    return Array.from({ length: count }, () => {
      const n = ++patronSeq;
      return { name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`, email: `bench${n}@example.com` };
    });
  },
};
