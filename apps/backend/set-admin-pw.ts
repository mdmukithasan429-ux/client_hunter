import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash("admin123!", 10);
  const u = await prisma.user.update({
    where: { email: "admin@codernesthq.online" },
    data: { password: hash },
  });
  console.log(
    "updated password hash set for admin user, password field length:",
    u.password?.length
  );
  await prisma.$disconnect();
}

main()
  .catch((e) => {
    console.error("Failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });