import { cpus, arch, platform } from "node:os";
import { SCENARIOS } from "./scenarios";
import type { AdapterResult } from "./types";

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

function header(meta: RunMeta) {
  const cpu = cpus()[0]?.model ?? "unknown CPU";
  return [
    `Run on ${new Date().toISOString().slice(0, 10)}`,
    "",
    `- Machine: ${cpu} (${platform()} ${arch()})`,
    `- Bun: ${Bun.version}`,
    `- PostgreSQL: ${meta.serverVersion}`,
    `- Mode: ${meta.mode}`,
    "",
  ].join("\n");
}

export async function writeReport(files: string[], meta: RunMeta) {
  const results: AdapterResult[] = await Promise.all(files.map((f) => Bun.file(f).json()));
  const lines: string[] = [];
  const overall = new Map(results.map((r) => [r.adapter, { ratios: [] as number[], ranks: [] as number[], firsts: 0 }]));

  for (const scenario of SCENARIOS) {
    const rows = results
      .map((r) => ({ adapter: r.adapter, ...r.scenarios[scenario.id] }))
      .sort((a, b) => (a.avgMs ?? Infinity) - (b.avgMs ?? Infinity));
    const fastest = rows.find((r) => r.avgMs !== undefined)?.avgMs;

    rows.forEach((row, index) => {
      if (row.avgMs === undefined || !fastest) return;
      const entry = overall.get(row.adapter)!;
      entry.ratios.push(row.avgMs / fastest);
      entry.ranks.push(index + 1);
      if (index === 0) entry.firsts++;
    });

    lines.push(`### ${scenario.id}`, `${scenario.description}`, "", "```sql", scenario.query, "```", "");
    lines.push("| adapter | avg | p75 | p99 | vs fastest |", "| --- | --- | --- | --- | --- |");
    for (const row of rows) {
      if (row.error) {
        lines.push(`| ${row.adapter} | error: ${row.error} | | | |`);
        continue;
      }
      const ratio = row.avgMs && fastest ? `${(row.avgMs / fastest).toFixed(2)}x` : "-";
      lines.push(`| ${row.adapter} | ${fmt(row.avgMs)} | ${fmt(row.p75Ms)} | ${fmt(row.p99Ms)} | ${ratio} |`);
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
    "Geometric mean of each adapter's \"vs fastest\" ratio across all scenarios (1.00x would mean fastest in every one).",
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

  const body = `${header(meta)}\n${lines.join("\n")}`;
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
