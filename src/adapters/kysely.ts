import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";
import { POOL_MAX } from "../config";
import type { Adapter } from "../types";
import { kyselyQueries, type KyselyDb } from "./kysely/queries";

let db: KyselyDb;

export default {
  name: "kysely",
  async setup(url) {
    db = new Kysely({
      dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString: url, max: POOL_MAX }) }),
    });
  },
  async teardown() {
    await db.destroy();
  },
  ops: kyselyQueries(() => db),
} satisfies Adapter;
