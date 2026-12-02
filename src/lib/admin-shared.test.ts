import { describe, expect, it } from "vitest";

import {
  dollarsToCents,
  escapeLike,
  MAX_QUANTITY,
  parseDelta,
  parseProductInput,
  parseQuantity,
  parseSizing,
  parseStockQuery,
  parseStockUpdate,
  slugify,
} from "./admin-shared";

const STOCK_ID = "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e";

function form(fields: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

describe("parseQuantity", () => {
  it.each([
    ["0", 0],
    ["7", 7],
    [" 12 ", 12],
    [String(MAX_QUANTITY), MAX_QUANTITY],
  ])("accepts %j", (input, expected) => {
    expect(parseQuantity(input)).toBe(expected);
  });

  it.each(["", "-1", "1.5", "1e3", "abc", "+3", String(MAX_QUANTITY + 1), "1234567"])(
    "rejects %j",
    (input) => {
      expect(parseQuantity(input)).toBeNull();
    },
  );

  it("rejects non-strings", () => {
    expect(parseQuantity(null)).toBeNull();
    expect(parseQuantity(undefined)).toBeNull();
  });
});

describe("parseDelta", () => {
  it.each([
    ["5", 5],
    ["+5", 5],
    ["-2", -2],
    [` -${MAX_QUANTITY} `, -MAX_QUANTITY],
  ])("accepts %j", (input, expected) => {
    expect(parseDelta(input)).toBe(expected);
  });

  it.each(["0", "+0", "-0", "", "1.5", "--1", "5-", String(MAX_QUANTITY + 1), "x"])(
    "rejects %j",
    (input) => {
      expect(parseDelta(input)).toBeNull();
    },
  );
});

describe("parseStockUpdate", () => {
  it("parses a set", () => {
    expect(
      parseStockUpdate(form({ stockId: STOCK_ID, intent: "set", expected: "3", units: "10" })),
    ).toEqual({ ok: true, value: { intent: "set", stockId: STOCK_ID, expected: 3, quantity: 10 } });
  });

  it("parses an adjust (expected is ignored)", () => {
    expect(parseStockUpdate(form({ stockId: STOCK_ID, intent: "adjust", units: "-2" }))).toEqual({
      ok: true,
      value: { intent: "adjust", stockId: STOCK_ID, delta: -2 },
    });
  });

  it.each([
    ["bad stock id", { stockId: "nope", intent: "set", expected: "1", units: "2" }],
    ["unknown intent", { stockId: STOCK_ID, intent: "delete", expected: "1", units: "2" }],
    ["missing intent", { stockId: STOCK_ID, expected: "1", units: "2" }],
    ["set without expected", { stockId: STOCK_ID, intent: "set", units: "2" }],
    ["set with negative expected", { stockId: STOCK_ID, intent: "set", expected: "-1", units: "2" }],
    ["set to a negative", { stockId: STOCK_ID, intent: "set", expected: "1", units: "-2" }],
    ["set to a decimal", { stockId: STOCK_ID, intent: "set", expected: "1", units: "2.5" }],
    ["set above the cap", { stockId: STOCK_ID, intent: "set", expected: "1", units: "100001" }],
    ["adjust by zero", { stockId: STOCK_ID, intent: "adjust", units: "0" }],
    ["adjust by text", { stockId: STOCK_ID, intent: "adjust", units: "ten" }],
    ["empty units", { stockId: STOCK_ID, intent: "adjust", units: "" }],
  ])("rejects %s", (_name, fields) => {
    const result = parseStockUpdate(form(fields));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toBeTruthy();
  });
});

describe("parseStockQuery", () => {
  it("defaults", () => {
    expect(parseStockQuery({})).toEqual({ q: "", categoryId: undefined, lowOnly: false, page: 1 });
  });

  it("normalises and validates", () => {
    expect(
      parseStockQuery({ q: "  noir   bag ", category: STOCK_ID, filter: "low", page: "3" }),
    ).toEqual({ q: "noir bag", categoryId: STOCK_ID, lowOnly: true, page: 3 });
  });

  it("ignores invalid values", () => {
    const q = parseStockQuery({ q: ["a", "b"], category: "x", filter: "all", page: "-2" });
    expect(q).toEqual({ q: "", categoryId: undefined, lowOnly: false, page: 1 });
    expect(parseStockQuery({ page: "0" }).page).toBe(1);
    expect(parseStockQuery({ page: "abc" }).page).toBe(1);
  });

  it("caps the search length", () => {
    expect(parseStockQuery({ q: "a".repeat(500) }).q).toHaveLength(100);
  });
});

describe("escapeLike", () => {
  it("escapes LIKE wildcards and backslashes", () => {
    expect(escapeLike("50%_off\\")).toBe("50\\%\\_off\\\\");
  });
});

describe("existing product parsers", () => {
  it("dollarsToCents", () => {
    expect(dollarsToCents("1,250.5")).toBe(125050);
    expect(dollarsToCents("$9.99")).toBe(999);
    expect(dollarsToCents("-1")).toBeNull();
    expect(dollarsToCents("1.234")).toBeNull();
  });

  it("slugify", () => {
    expect(slugify("  Épaule Bag — Noir ")).toBe("epaule-bag-noir");
  });

  it("parseSizing rejects duplicate sizes and bad one-size stock", () => {
    expect(parseSizing(form({ sizing: "sized", sizes: "S, M, M" })).ok).toBe(false);
    expect(parseSizing(form({ sizing: "one", stock: "-1" })).ok).toBe(false);
    expect(parseSizing(form({ sizing: "sized", sizes: "S, M" }))).toEqual({
      ok: true,
      value: { kind: "sized", sizes: ["S", "M"] },
    });
  });

  it("parseProductInput only accepts the allowed image host", () => {
    const base = {
      name: "Test Bag",
      reference: "mn-1",
      color: "Noir",
      description: "d",
      price: "100",
      categoryId: STOCK_ID,
      image0Alt: "A bag",
    };
    expect(parseProductInput(form({ ...base, image0Src: "https://evil.example/photo-1" })).ok).toBe(
      false,
    );
    const ok = parseProductInput(
      form({ ...base, image0Src: "https://images.unsplash.com/photo-123" }),
    );
    expect(ok.ok && ok.value.priceCents).toBe(10000);
  });
});
