import type { SCENARIOS } from "./scenarios";

export type ScenarioId = (typeof SCENARIOS)[number]["id"];

export interface Purchase {
  patronId: number;
  eventId: number;
  zone: string;
  priceCents: number;
}

export interface NewPatron {
  name: string;
  email: string;
}

export interface Params {
  patronIds: number[];
  eventIds: number[];
  ticketIds: number[];
  searchTerms: string[];
  purchases: Purchase[];
  pageSize: number;
  largePageSize: number;
  pages: number;
  newPatrons(count: number): NewPatron[];
  syncPatrons: NewPatron[];
}

export type Op = (params: Params) => Promise<void>;

export interface Adapter {
  name: string;
  setup(url: string): Promise<void>;
  teardown(): Promise<void>;
  ops: Record<ScenarioId, Op>;
}

export interface ScenarioResult {
  avgMs?: number;
  p75Ms?: number;
  p99Ms?: number;
  minMs?: number;
  samples?: number;
  error?: string;
}

export interface AdapterResult {
  adapter: string;
  finishedAt: string;
  scenarios: Partial<Record<ScenarioId, ScenarioResult>>;
}
