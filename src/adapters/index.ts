import type { Adapter } from "../types";

export const ADAPTER_NAMES = [
  "pg",
  "bun-sql",
  "drizzle",
  "kysely",
  "knex",
  "prisma",
  "reylo",
  "kysely-bun-sql",
  "drizzle-bun-sql",
  "reylo-bun-sql",
] as const;

export type AdapterName = (typeof ADAPTER_NAMES)[number];

export async function loadAdapter(name: string): Promise<Adapter> {
  switch (name) {
    case "pg":
      return (await import("./pg")).default;

    case "bun-sql":
      return (await import("./bun-sql")).default;

    case "drizzle":
      return (await import("./drizzle")).default;
    case "drizzle-bun-sql":
      return (await import("./drizzle-bun-sql")).default;

    case "kysely":
      return (await import("./kysely")).default;
    case "kysely-bun-sql":
      return (await import("./kysely-bun-sql")).default;

    case "knex":
      return (await import("./knex")).default;

    case "prisma":
      return (await import("./prisma")).default;

    case "reylo":
      return (await import("./reylo")).default;
    case "reylo-bun-sql":
      return (await import("./reylo-bun-sql")).default;

    default:
      throw new Error(`Unknown adapter: ${name}`);
  }
}
