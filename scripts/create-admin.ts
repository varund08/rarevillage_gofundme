/**
 * Create (or promote) a Rare Village staff account.
 *   npm run create-admin -- staff@rarevillage.org "Full Name"
 * You'll be prompted for a password; it is never passed on the command line.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createInterface } from "node:readline/promises";

const db = new PrismaClient();

async function main() {
  const [email, ...nameParts] = process.argv.slice(2);
  const name = nameParts.join(" ");
  if (!email || !name) throw new Error('Usage: npm run create-admin -- email@org "Full Name"');
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const password = await rl.question("Password (12+ characters): ");
  rl.close();
  if (password.length < 12) throw new Error("Password must be at least 12 characters.");
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await db.user.upsert({
    where: { email: email.toLowerCase() },
    create: { email: email.toLowerCase(), name, passwordHash, role: "ADMIN" },
    update: { role: "ADMIN", passwordHash, name },
  });
  console.log(`Staff account ready: ${user.email}`);
}

main().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => db.$disconnect());
