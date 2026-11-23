import { cpus, arch, platform } from "node:os";
import { SCENARIOS } from "./scenarios";
import type { AdapterResult, ScenarioId, ScenarioResult } from "./types";

const README = "README.md";
const RESULTS_START = "<!-- results:start -->";
const RESULTS_END = "<!-- results:end -->";
const ADAPTERS_START = "<!-- adapters:start -->";
const ADAPTERS_END = "<!-- adapters:end -->";

const ADAPTERS: { name: string; library: string; packages: string[] }[] = [
  { name: "pg", library: "node-postgres (`pg`) with a pool", packages: ["pg"] },
  { name: "bun-sql", library: "Bun's built-in `SQL` driver", packages: ["bun"] },
  { name: "kysely", library: "Kysely query builder, `jsonArrayFrom` helper for nested data", packages: ["kysely", "pg"] },
  { name: "kysely-bun-sql", library: "Kysely on Bun's SQL driver, through `kysely-bun-sql`", packages: ["kysely", "kysely-bun-sql", "bun"] },
  { name: "reylo", library: "Reylo: SQL files imported as typed queries, run on `pg` (`src/adapters/reylo/*.sql`)", packages: ["reylo", "pg"] },
  { name: "reylo-bun-sql", library: "Reylo's SQL files, run on Bun's SQL driver", packages: ["reylo", "bun"] },
  { name: "drizzle", library: "Drizzle ORM on `pg`, with relational queries", packages: ["drizzle-orm", "pg"] },
  { name: "drizzle-bun-sql", library: "Drizzle ORM on Bun's SQL driver, with relational queries", packages: ["drizzle-orm", "bun"] },
  { name: "knex", library: "Knex query builder", packages: ["knex", "pg"] },
  { name: "prisma", library: "Prisma with `@prisma/adapter-pg`", packages: ["@prisma/client", "@prisma/adapter-pg", "pg"] },
];

async function packageVersion(name: string) {
  if (name === "bun") return Bun.version;
  const file = Bun.file(`node_modules/${name}/package.json`);
  return (await file.exists()) ? ((await file.json()).version as string) : "not installed";
}

export async function adaptersTable() {
  const lines = ["| Name | Library | Versions |", "| --- | --- | --- |"];
  for (const adapter of ADAPTERS) {
    const versions = await Promise.all(adapter.packages.map(async (p) => `\`${p}:${await packageVersion(p)}\``));
    lines.push(`| \`${adapter.name}\` | ${adapter.library} | ${versions.join(", ")} |`);
  }
  return lines.join("\n");
}

function replaceSection(text: string, startMarker: string, endMarker: string, content: string) {
  const start = text.indexOf(startMarker);
  const end = text.indexOf(endMarker);
  if (start === -1 || end === -1) return undefined;
  return `${text.slice(0, start + startMarker.length)}\n\n${content}\n\n${text.slice(end)}`;
}

export interface RunMeta {
  mode: "docker" | "external";
  serverVersion: string;
}

const fmt = (ms: number | undefined) => (ms === undefined ? "-" : ms < 1 ? `${(ms * 1000).toFixed(1)} µs` : `${ms.toFixed(2)} ms`);

function header(meta: RunMeta, passes: number) {
  const cpu = cpus()[0]?.model ?? "unknown CPU";
  return [
    `Run on ${new Date().toISOString().slice(0, 10)}`,
    "",
    `- Machine: ${cpu} (${platform()} ${arch()})`,
    `- Bun: ${Bun.version}`,
    `- PostgreSQL: ${meta.serverVersion}`,
    `- Mode: ${meta.mode}`,
    `- Passes: ${passes} (each adapter runs in a fresh database per pass; the table shows the median across passes, with the min–max range)`,
    "",
  ].join("\n");
}

const defined = (values: (number | undefined)[]) => values.filter((v): v is number => v !== undefined);

function median(values: number[]) {
  if (!values.length) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

interface AggregatedRow {
  adapter: string;
  avgMs?: number;
  minAvgMs?: number;
  maxAvgMs?: number;
  p75Ms?: number;
  p99Ms?: number;
  error?: string;
}

function aggregate(runs: AdapterResult[][], scenarioId: ScenarioId): AggregatedRow[] {
  const adapters = [...new Set(runs.flat().map((r) => r.adapter))];
  return adapters.map((adapter) => {
    const results: (ScenarioResult | undefined)[] = runs.flatMap((run) =>
      run.filter((r) => r.adapter === adapter).map((r) => r.scenarios[scenarioId]),
    );
    const measured = results.filter((r): r is ScenarioResult & { avgMs: number } => r?.avgMs !== undefined);
    if (!measured.length) return { adapter, error: results.find((r) => r?.error)?.error ?? "not run" };

    const avgs = measured.map((r) => r.avgMs);
    return {
      adapter,
      avgMs: median(avgs),
      minAvgMs: Math.min(...avgs),
      maxAvgMs: Math.max(...avgs),
      p75Ms: median(defined(measured.map((r) => r.p75Ms))),
      p99Ms: median(defined(measured.map((r) => r.p99Ms))),
    };
  });
}

export async function writeReport(runs: AdapterResult[][], meta: RunMeta) {
  const lines: string[] = [];
  const adapters = [...new Set(runs.flat().map((r) => r.adapter))];
  const overall = new Map(adapters.map((a) => [a, { ratios: [] as number[], ranks: [] as number[], firsts: 0 }]));

  for (const scenario of SCENARIOS) {
    const rows = aggregate(runs, scenario.id).sort((a, b) => (a.avgMs ?? Infinity) - (b.avgMs ?? Infinity));
    const fastest = rows.find((r) => r.avgMs !== undefined);
    const tiedWithFastest = (row: AggregatedRow) =>
      fastest !== undefined && row !== fastest && row.minAvgMs !== undefined && row.minAvgMs <= fastest.maxAvgMs!;
    const fastestIsTied = rows.some(tiedWithFastest);

    rows.forEach((row, index) => {
      if (row.avgMs === undefined || !fastest?.avgMs) return;
      const entry = overall.get(row.adapter)!;
      entry.ratios.push(row.avgMs / fastest.avgMs);
      entry.ranks.push(index + 1);
      if (index === 0 && !fastestIsTied) entry.firsts++;
    });

    lines.push(`### ${scenario.id}`, `${scenario.description}`, "", "```sql", scenario.query, "```", "");
    lines.push("| adapter | avg (median) | range (min–max) | p75 | p99 | vs fastest |", "| --- | --- | --- | --- | --- | --- |");
    for (const row of rows) {
      if (row.error) {
        lines.push(`| ${row.adapter} | error: ${row.error} | | | | |`);
        continue;
      }
      const ratio = row.avgMs && fastest?.avgMs ? `${(row.avgMs / fastest.avgMs).toFixed(2)}x` : "-";
      const tie = tiedWithFastest(row) ? " (tie)" : "";
      const range = `${fmt(row.minAvgMs)} – ${fmt(row.maxAvgMs)}`;
      lines.push(`| ${row.adapter} | ${fmt(row.avgMs)} | ${range} | ${fmt(row.p75Ms)} | ${fmt(row.p99Ms)} | ${ratio}${tie} |`);
    }
    lines.push("");
  }

  const summary = [...overall]
    .map(([adapter, { ratios, ranks, firsts }]) => ({
      adapter,
      score: ratios.length ? Math.exp(ratios.reduce((sum, r) => sum + Math.log(r), 0) / ratios.length) : Infinity,
      avgRank: ranks.length ? ranks.reduce((sum, r) => sum + r, 0) / ranks.length : Infinity,
      firsts,
      completed: ratios.length,
    }))
    .sort((a, b) => a.score - b.score);

  lines.push(
    "### Overall",
    "Geometric mean of each adapter's median \"vs fastest\" ratio across all scenarios (1.00x would mean fastest in every one). \"fastest in\" counts only scenarios where no other adapter's range overlaps the fastest one.",
    "",
    "| adapter | overall vs fastest | avg rank | fastest in | scenarios |",
    "| --- | --- | --- | --- | --- |",
  );
  for (const s of summary) {
    const score = Number.isFinite(s.score) ? `${s.score.toFixed(2)}x` : "-";
    const avgRank = Number.isFinite(s.avgRank) ? s.avgRank.toFixed(1) : "-";
    lines.push(`| ${s.adapter} | ${score} | ${avgRank} | ${s.firsts} | ${s.completed}/${SCENARIOS.length} |`);
  }
  lines.push("");

  const body = `${header(meta, runs.length)}\n${lines.join("\n")}`;
  await Bun.write("results/report.md", body);

  let readme = await Bun.file(README).text();
  const withResults = replaceSection(readme, RESULTS_START, RESULTS_END, body.trimEnd());
  if (withResults) {
    readme = withResults;
    console.log(`\nUpdated ${README} with the latest results.`);
  } else {
    console.log(`\n${README} has no results markers, so only results/report.md was written.`);
  }
  readme = replaceSection(readme, ADAPTERS_START, ADAPTERS_END, await adaptersTable()) ?? readme;
  await Bun.write(README, readme);
  console.log(`\n${body}`);
}
