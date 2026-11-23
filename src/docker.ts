import { $ } from "bun";

export async function startContainer(name: string, image: string, port: number) {
  await $`docker rm -f ${name}`.quiet().nothrow();
  await $`docker run -d --rm --name ${name} -e POSTGRES_PASSWORD=postgres -p ${port}:5432 ${image}`.quiet();
  for (let i = 0; i < 120; i++) {
    const ready = await $`docker exec ${name} pg_isready -U postgres`.quiet().nothrow();
    if (ready.exitCode === 0) return;
    await Bun.sleep(500);
  }
  throw new Error(`Container ${name} did not become ready`);
}

export async function stopContainer(name: string) {
  await $`docker stop ${name}`.quiet().nothrow();
}
