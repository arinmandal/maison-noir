import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const src = fileURLToPath(new URL("./src", import.meta.url));
const empty = fileURLToPath(new URL("./test/empty-module.ts", import.meta.url));

/**
 * Two projects:
 *  - unit: pure logic and the admin gate; never touches a database.
 *  - db:   SQL behaviour (stock writes, `markOrderPaid` races) against a
 *          DISPOSABLE database in TEST_DATABASE_URL (see test/setup-db.ts).
 * `server-only` throws outside a React Server environment, so it is stubbed.
 */
const shared = {
  resolve: { alias: { "@": src, "server-only": empty } },
};

export default defineConfig({
  test: {
    projects: [
      {
        ...shared,
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.db.test.ts"],
        },
      },
      {
        ...shared,
        test: {
          name: "db",
          environment: "node",
          include: ["src/**/*.db.test.ts"],
          setupFiles: ["./test/setup-db.ts"],
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 30_000,
        },
      },
    ],
  },
});
