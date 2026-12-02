/**
 * Guard for the `db` test project. These tests insert, update and delete rows,
 * so they only ever run against a disposable database (e.g. a Neon branch):
 *   TEST_DATABASE_URL=postgres://… npm run test:db
 * The branch must be migrated first:
 *   DATABASE_URL=$TEST_DATABASE_URL npm run db:migrate
 * Runs before any test file imports `@/db`, which reads DATABASE_URL.
 */
import { readFileSync } from "node:fs";

function envFileValue(name: string): string | undefined {
  try {
    const line = readFileSync(".env", "utf8")
      .split(/\r?\n/)
      .find((l) => l.startsWith(`${name}=`));
    return line?.slice(name.length + 1).replace(/^["']|["']$/g, "");
  } catch {
    return undefined;
  }
}

const testUrl = process.env.TEST_DATABASE_URL ?? envFileValue("TEST_DATABASE_URL");
const appUrl = process.env.DATABASE_URL ?? envFileValue("DATABASE_URL");

if (!testUrl) {
  throw new Error("TEST_DATABASE_URL is not set: DB tests need a disposable database (e.g. a Neon branch).");
}
if (appUrl && testUrl === appUrl) {
  throw new Error("TEST_DATABASE_URL equals DATABASE_URL: refusing to run destructive tests against the app database.");
}

process.env.DATABASE_URL = testUrl;
