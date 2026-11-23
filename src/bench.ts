import { mkdir, readdir } from "node:fs/promises";
import { ADAPTER_NAMES } from "./adapters";
import { ADMIN_URL, DOCKER_IMAGE, DOCKER_PORT, RESULTS_DIR } from "./config";
import { createDatabase, prepareDatabase, serverVersion, withDatabase } from "./database";
import { startContainer, stopContainer } from "./docker";
import { writeReport } from "./report";

const args = process.argv.slice(2);
const external = args.includes("--external");
const only = args.find((a) => a.startsWith("--only="))?.slice("--only=".length).split(",");
const adapters = only ?? [...ADAPTER_NAMES];
let version = "unknown";

await mkdir(RESULTS_DIR, { recursive: true });

for (const adapter of adapters) {
  const outFile = `${RESULTS_DIR}/${adapter}.json`;
  const containerName = `pg-bench-${adapter}`;
  console.log(`\n=== ${adapter} (${external ? "external server" : "docker"}) ===`);

  let url: string;
  if (external) {
    url = await createDatabase(ADMIN_URL, `bench_${adapter.replaceAll("-", "_")}`);
  } else {
    await startContainer(containerName, DOCKER_IMAGE, DOCKER_PORT);
    url = withDatabase(`postgres://postgres:postgres@localhost:${DOCKER_PORT}/postgres`, "postgres");
  }

  try {
    await prepareDatabase(url);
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
  }
}

const files = (await readdir(RESULTS_DIR)).filter((f) => f.endsWith(".json") && f !== "report.json");
await writeReport(
  files.map((f) => `${RESULTS_DIR}/${f}`),
  { mode: external ? "external" : "docker", serverVersion: version },
);
