import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { POOL_MAX } from "../config";
import type { Adapter } from "../types";
import { drizzleQueries, type DrizzleDb } from "./drizzle/queries";
import { schema } from "./drizzle-schema";

let pool: pg.Pool;
let db: DrizzleDb;

export default {
  name: "drizzle",
  async setup(url) {
    pool = new pg.Pool({ connectionString: url, max: POOL_MAX });
    db = drizzle(pool, { schema, casing: "snake_case" });
  },
  async teardown() {
    await pool.end();
  },
  ops: drizzleQueries(() => db),
} satisfies Adapter;
