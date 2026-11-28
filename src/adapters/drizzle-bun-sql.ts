import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";
import { POOL_MAX } from "../config";
import type { Adapter } from "../types";
import { drizzleQueries, type DrizzleDb } from "./drizzle/queries";
import { schema } from "./drizzle-schema";

let client: SQL;
let db: DrizzleDb;

export default {
  name: "drizzle-bun-sql",
  async setup(url) {
    client = new SQL({ url, max: POOL_MAX });
    db = drizzle({ client, schema, casing: "snake_case" });
  },
  async teardown() {
    await client.close();
  },
  ops: drizzleQueries(() => db),
} satisfies Adapter;
