import { resetAndSeedDemoData } from "../src/lib/demo-seed";
import { prisma } from "../src/lib/prisma";

async function main() {
  const result = await resetAndSeedDemoData();
  console.log("CareBridge demo seed complete:", result);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
