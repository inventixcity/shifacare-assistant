import { existsSync } from "node:fs";

for (const f of [".env.local", ".env"]) {
  if (existsSync(f)) process.loadEnvFile(f);
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  const { resetDemoData } = await import("../src/lib/seed");
  await resetDemoData();
  console.log("Demo data reset.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
