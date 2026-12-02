import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Server actions are public POST endpoints, so every admin action must check
 * the role itself. Two layers:
 *  1. Static: in every "use server" file under src/app/admin, each exported
 *     function's first statement is `await requireAdmin(`, and nothing else
 *     is exported as a callable (no `export const fn = async …` loophole).
 *  2. Behavioural: with `requireAdmin` refusing, every exported action
 *     rejects before touching the database.
 */

const sources = import.meta.glob<string>("./**/*.ts", {
  query: "?raw",
  import: "default",
  eager: true,
});
const serverFiles = Object.entries(sources).filter(
  ([path, src]) => !path.endsWith(".test.ts") && /^\s*["']use server["'];/.test(src),
);

describe("admin server actions: static gate check", () => {
  it("finds the admin action files", () => {
    expect(serverFiles.map(([p]) => p).sort()).toEqual(
      expect.arrayContaining([
        "./actions.ts",
        "./categories/actions.ts",
        "./products/actions.ts",
        "./stock/actions.ts",
      ]),
    );
  });

  it.each(serverFiles)("%s: every export calls requireAdmin first", (_path, src) => {
    const exportsFound = [...src.matchAll(/^export\s+(?!type\b|interface\b)(.*)$/gm)].map((m) => m[1]);
    expect(exportsFound.length).toBeGreaterThan(0);
    for (const decl of exportsFound) {
      // Only `export async function name(` declarations are allowed.
      expect(decl).toMatch(/^async function \w+\(/);
    }

    const bodies = [...src.matchAll(/^export async function (\w+)\([^)]*\)[^{]*\{\s*\n\s*([^\n]+)/gm)];
    expect(bodies).toHaveLength(exportsFound.length);
    for (const [, name, firstLine] of bodies) {
      expect(firstLine, `${name} must start with await requireAdmin(`).toMatch(/^await requireAdmin\(/);
    }
  });
});

// ---- Behavioural check ------------------------------------------------------

const dbTouched: string[] = [];

vi.mock("@/lib/session", () => ({
  requireAdmin: vi.fn(async () => {
    throw new Error("NOT_ADMIN");
  }),
}));
vi.mock("@/db", () => ({
  db: new Proxy(
    {},
    {
      get(_target, prop) {
        dbTouched.push(String(prop));
        throw new Error(`db.${String(prop)} used before the admin check`);
      },
    },
  ),
}));
vi.mock("next/cache", () => ({ updateTag: vi.fn(), revalidateTag: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("redirect");
  }),
  notFound: vi.fn(() => {
    throw new Error("notFound");
  }),
}));

const modules = import.meta.glob<Record<string, unknown>>(
  ["./actions.ts", "./*/actions.ts"],
);

describe("admin server actions: refuse non-admins", () => {
  beforeEach(() => {
    dbTouched.length = 0;
  });

  it("rejects every exported action before using the database", async () => {
    const called: string[] = [];
    for (const [path, load] of Object.entries(modules)) {
      const mod = await load();
      for (const [name, fn] of Object.entries(mod)) {
        if (typeof fn !== "function") continue;
        const fd = new FormData();
        fd.set("id", "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e");
        fd.set("stockId", "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e");
        fd.set("intent", "set");
        fd.set("expected", "1");
        fd.set("units", "2");
        await expect((fn as (...a: unknown[]) => Promise<unknown>)(null, fd), `${path} ${name}`).rejects.toThrow(
          "NOT_ADMIN",
        );
        called.push(name);
      }
    }
    expect(called).toEqual(
      expect.arrayContaining([
        "refreshCatalog",
        "createProduct",
        "updateProduct",
        "addSize",
        "removeSize",
        "createCategory",
        "updateCategory",
        "deleteCategory",
        "updateStock",
      ]),
    );
    expect(dbTouched).toEqual([]);
  });
});
