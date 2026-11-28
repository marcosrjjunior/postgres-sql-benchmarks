import { mkdir, readdir, rm } from "node:fs/promises";
import { ADAPTER_NAMES } from "./adapters";
import { ADMIN_URL, DOCKER_IMAGE, DOCKER_PORT, RESULTS_DIR } from "./config";
import { createDatabase, dropDatabase, prepareDatabase, serverVersion, withDatabase } from "./database";
import { startContainer, stopContainer } from "./docker";
import { writeReport } from "./report";
import type { AdapterResult } from "./types";

const args = process.argv.slice(2);
const external = args.includes("--external");
const only = args.find((a) => a.startsWith("--only="))?.slice("--only=".length).split(",");
const adapters = only ?? [...ADAPTER_NAMES];
const keepDatabases = args.includes("--keep-databases");
const passes = Number(args.find((a) => a.startsWith("--passes="))?.slice("--passes=".length) ?? 3);
if (!Number.isInteger(passes) || passes < 1) throw new Error("--passes must be a positive integer");
let version = "unknown";

await mkdir(RESULTS_DIR, { recursive: true });
for (const entry of await readdir(RESULTS_DIR)) {
  if (entry.startsWith("pass-")) await rm(`${RESULTS_DIR}/${entry}`, { recursive: true });
}

for (let pass = 1; pass <= passes; pass++) {
  const passDir = `${RESULTS_DIR}/pass-${pass}`;
  await mkdir(passDir, { recursive: true });
  console.log(`\n##### pass ${pass}/${passes} #####`);

  for (const adapter of adapters) {
    const outFile = `${passDir}/${adapter}.json`;
    const containerName = `pg-bench-${adapter}`;
    console.log(`\n=== ${adapter} (${external ? "external server" : "docker"}) ===`);

    const database = `bench_${adapter.replaceAll("-", "_")}`;
    let url: string;
    if (external) {
      url = await createDatabase(ADMIN_URL, database);
    } else {
      await startContainer(containerName, DOCKER_IMAGE, DOCKER_PORT);
      url = withDatabase(`postgres://postgres:postgres@localhost:${DOCKER_PORT}/postgres`, "postgres");
    }

    try {
      console.log(`seeding ${database}...`);
      const seedStart = performance.now();
      await prepareDatabase(url);
      console.log(`seeded in ${((performance.now() - seedStart) / 1000).toFixed(1)} s`);
      version = await serverVersion(url);
      const proc = Bun.spawn(["bun", "run", "src/runner.ts", "--adapter", adapter, "--url", url, "--out", outFile], {
        env: { ...process.env, DATABASE_URL: url },
        stdout: "inherit",
        stderr: "inherit",
      });
      const code = await proc.exited;
      if (code !== 0) console.error(`${adapter} exited with code ${code}`);
    } finally {
      if (!external) await stopContainer(containerName);
      else if (!keepDatabases) await dropDatabase(ADMIN_URL, database);
    }
  }
}

const runs: AdapterResult[][] = [];
for (let pass = 1; pass <= passes; pass++) {
  const passDir = `${RESULTS_DIR}/pass-${pass}`;
  const files = (await readdir(passDir)).filter((f) => f.endsWith(".json"));
  runs.push(await Promise.all(files.map((f) => Bun.file(`${passDir}/${f}`).json())));
}

await writeReport(runs, { mode: external ? "external" : "docker", serverVersion: version });
