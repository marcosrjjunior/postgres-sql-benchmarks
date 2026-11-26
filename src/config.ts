export const SIZES = {
  patrons: 1_000_000,
  events: 500_000,
  tickets: 300_000,
  scans: 1_500_000,
};

export const FIRST_NAMES = [
  "Ana", "Ben", "Carla", "David", "Eva", "Felix", "Grace", "Hugo",
  "Isabel", "Jack", "Karen", "Liam", "Maya", "Noah", "Olivia", "Paul",
];

export const LAST_NAMES = [
  "Smith", "Jones", "Garcia", "Nguyen", "Patel", "Kim", "Rossi", "Muller", "Silva", "Brown",
];

export const ZONES = ["General", "VIP", "Backstage"];

export const PRICES_CENTS = [2500, 5000, 12000];

export const DOCKER_IMAGE = process.env.BENCH_IMAGE ?? "postgres:19";

export const DOCKER_PORT = Number(process.env.BENCH_PORT ?? 55432);

export const ADMIN_URL =
  process.env.BENCH_ADMIN_URL ?? "postgres://postgres:postgres@localhost:5432/postgres";

export const RESULTS_DIR = "results";

export const POOL_MAX = 10;
