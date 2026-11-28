/**
 * Sets a user's role. Shell-only by design: there is no HTTP path to promote anyone.
 *   npm run auth:set-role -- someone@example.com admin
 *   npm run auth:set-role -- someone@example.com customer
 */

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { user } from "@/db/schema";

const ROLES = ["customer", "admin"] as const;

async function main() {
  const [email, role] = process.argv.slice(2);
  if (!email || !ROLES.includes(role as (typeof ROLES)[number])) {
    console.error(`Usage: npm run auth:set-role -- <email> <${ROLES.join("|")}>`);
    process.exit(1);
  }

  const updated = await db
    .update(user)
    .set({ role })
    .where(eq(user.email, email.trim().toLowerCase()))
    .returning({ id: user.id, email: user.email, role: user.role });

  if (updated.length === 0) {
    console.error(`No user with email ${email}`);
    process.exit(1);
  }
  console.log(`${updated[0].email} is now ${updated[0].role}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
