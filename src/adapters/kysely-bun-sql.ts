import { Kysely } from "kysely";
import { BunPostgresDialect } from "kysely-bun-sql";
import { POOL_MAX } from "../config";
import type { Adapter } from "../types";
import { kyselyQueries, type KyselyDb } from "./kysely/queries";

let db: KyselyDb;

export default {
  name: "kysely-bun-sql",
  async setup(url) {
    db = new Kysely({
      dialect: new BunPostgresDialect({ url, clientOptions: { max: POOL_MAX } }),
    });
  },
  async teardown() {
    await db.destroy();
  },
  ops: kyselyQueries(() => db),
} satisfies Adapter;
