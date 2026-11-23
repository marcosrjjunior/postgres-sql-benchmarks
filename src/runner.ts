import { measure } from "mitata";
import { loadAdapter } from "./adapters";
import { params } from "./params";
import { SCENARIOS } from "./scenarios";
import type { AdapterResult, ScenarioResult } from "./types";

const NS_PER_MS = 1_000_000;

function arg(name: string) {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1 || !process.argv[index + 1]) throw new Error(`Missing --${name}`);
  return process.argv[index + 1]!;
}

const name = arg("adapter");
const url = arg("url");
const out = arg("out");

const adapter = await loadAdapter(name);
await adapter.setup(url);

const scenarios: AdapterResult["scenarios"] = {};

try {
  for (const scenario of SCENARIOS) {
    const op = adapter.ops[scenario.id];
    const result: ScenarioResult = {};
    try {
      const stats = await measure(() => op(params));
      result.avgMs = stats.avg / NS_PER_MS;
      result.p75Ms = stats.p75 / NS_PER_MS;
      result.p99Ms = stats.p99 / NS_PER_MS;
      result.minMs = stats.min / NS_PER_MS;
      result.samples = stats.samples.length;
      console.log(`${name} ${scenario.id}: ${result.avgMs.toFixed(3)} ms avg`);
    } catch (error) {
      result.error = error instanceof Error ? error.message : String(error);
      console.error(`${name} ${scenario.id} failed: ${result.error}`);
    }
    scenarios[scenario.id] = result;
  }
} finally {
  await adapter.teardown();
}

const output: AdapterResult = {
  adapter: name,
  finishedAt: new Date().toISOString(),
  scenarios,
};

await Bun.write(out, JSON.stringify(output, null, 2));
