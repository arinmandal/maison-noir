import { describe, expect, it } from "vitest";

import { bagSignature } from "./cart-shared";
import { parseAddress, sameAddress, type ShippingAddress } from "./orders-shared";

const line = (productId: string, size: string | null, quantity: number, unitPriceCents: number) => ({
  productId,
  size,
  quantity,
  unitPriceCents,
});

describe("bagSignature", () => {
  it("ignores line order", () => {
    const a = [line("p1", "M", 1, 50000), line("p2", null, 2, 12000)];
    expect(bagSignature(a)).toBe(bagSignature([...a].reverse()));
  });

  it("differs when the size changes but the total does not", () => {
    expect(bagSignature([line("p1", "M", 1, 50000)])).not.toBe(
      bagSignature([line("p1", "L", 1, 50000)]),
    );
  });

  it("differs when a same-priced item is swapped", () => {
    expect(bagSignature([line("p1", null, 1, 50000)])).not.toBe(
      bagSignature([line("p2", null, 1, 50000)]),
    );
  });

  it("differs when quantity and price trade off to the same total", () => {
    expect(bagSignature([line("p1", null, 2, 10000)])).not.toBe(
      bagSignature([line("p1", null, 1, 20000)]),
    );
  });

  it("is empty for an empty bag and stable for equal bags", () => {
    expect(bagSignature([])).toBe("");
    expect(bagSignature([line("p1", null, 1, 100)])).toBe(bagSignature([line("p1", null, 1, 100)]));
  });
});

describe("sameAddress", () => {
  const base: ShippingAddress = {
    name: "A Customer",
    phone: "+91 98765 43210",
    line1: "1 Example Road",
    line2: "",
    city: "Mumbai",
    state: "Maharashtra",
    postalCode: "400001",
  };

  it("is true for identical addresses", () => {
    expect(sameAddress(base, { ...base })).toBe(true);
  });

  it.each(Object.keys(base) as (keyof ShippingAddress)[])("is false when %s differs", (key) => {
    expect(sameAddress(base, { ...base, [key]: `${base[key]}x` })).toBe(false);
  });
});

describe("parseAddress postal code", () => {
  const address = (postalCode: string) => ({
    name: "A Customer",
    phone: "+1 212 555 0100",
    line1: "1 Example Street",
    line2: "",
    city: "New York",
    state: "NY",
    postalCode,
  });

  it.each(["10001", "10001-1234", "400001"])("accepts %s", (code) => {
    expect(parseAddress(address(code)).ok).toBe(true);
  });

  it.each(["1000", "1000a", "10001-12", "4000011", "ABCDE"])("rejects %s", (code) => {
    const result = parseAddress(address(code));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.postalCode).toBeDefined();
  });
});
