import { randomUUID } from "node:crypto";

import { eq, inArray } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";

import { db } from "@/db";
import { categories, orderItems, orders, products, productStock, user } from "@/db/schema";
import { MAX_QUANTITY } from "@/lib/admin-shared";
import { adjustStock, setStockIfUnchanged } from "@/lib/inventory";
import { markOrderPaid } from "@/lib/orders";

/**
 * Real-SQL tests for stock writes and their interaction with `markOrderPaid`.
 * Runs only via `npm run test:db` against a disposable, migrated database
 * (TEST_DATABASE_URL; see test/setup-db.ts). Each test creates its own rows
 * and removes them afterwards.
 */

vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), updateTag: vi.fn(), refresh: vi.fn() }));

const created = { users: [] as string[], categories: [] as string[], products: [] as string[] };

afterEach(async () => {
  if (created.users.length) {
    await db.delete(orders).where(inArray(orders.userId, created.users)); // items cascade
  }
  if (created.products.length) await db.delete(products).where(inArray(products.id, created.products)); // stock cascades
  if (created.categories.length) {
    await db.delete(categories).where(inArray(categories.id, created.categories));
  }
  if (created.users.length) await db.delete(user).where(inArray(user.id, created.users));
  created.users = [];
  created.categories = [];
  created.products = [];
});

/** A one-size product with `quantity` units; returns its ids. */
async function oneSizeProduct(quantity: number) {
  const tag = randomUUID().slice(0, 8);
  const categoryId = randomUUID();
  const productId = randomUUID();
  const stockId = randomUUID();
  await db.batch([
    db.insert(categories).values({ id: categoryId, slug: `test-${tag}`, name: `Test ${tag}` }),
    db.insert(products).values({
      id: productId,
      categoryId,
      slug: `test-product-${tag}`,
      reference: `TEST-${tag}`,
      name: `Test product ${tag}`,
      color: "Noir",
      description: "Fixture",
      priceCents: 10_000,
      images: [{ src: "https://images.unsplash.com/photo-1", alt: "Fixture" }],
    }),
    db.insert(productStock).values({ id: stockId, productId, size: null, quantity }),
  ]);
  created.categories.push(categoryId);
  created.products.push(productId);
  return { productId, stockId, slug: `test-product-${tag}` };
}

async function customer() {
  const id = `test-${randomUUID()}`;
  await db.insert(user).values({ id, name: "Test Customer", email: `${id}@example.test` });
  created.users.push(id);
  return id;
}

/** A pending order for `quantity` units of a one-size product. */
async function pendingOrder(userId: string, product: { productId: string; slug: string }, quantity: number) {
  const orderId = randomUUID();
  await db.batch([
    db.insert(orders).values({
      id: orderId,
      userId,
      currency: "USD",
      subtotalCents: 10_000 * quantity,
      totalCents: 10_000 * quantity,
      shippingAddress: {
        name: "Test",
        phone: "+1 555 0100",
        line1: "1 Test St",
        line2: "",
        city: "Test",
        state: "TS",
        postalCode: "123456",
      },
      razorpayOrderId: `order_test_${orderId}`,
    }),
    db.insert(orderItems).values({
      orderId,
      productId: product.productId,
      productName: "Test product",
      productSlug: product.slug,
      size: null,
      unitPriceCents: 10_000,
      quantity,
    }),
  ]);
  return orderId;
}

async function quantityOf(stockId: string) {
  const row = await db.query.productStock.findFirst({ where: eq(productStock.id, stockId) });
  return row?.quantity;
}

const paymentId = () => `pay_test_${randomUUID()}`;

describe("setStockIfUnchanged", () => {
  it("sets when the expected quantity matches", async () => {
    const { stockId } = await oneSizeProduct(3);
    expect(await setStockIfUnchanged(stockId, 3, 10)).toEqual({ ok: true, quantity: 10 });
    expect(await quantityOf(stockId)).toBe(10);
  });

  it("refuses a stale expected quantity and leaves the row alone", async () => {
    const { stockId } = await oneSizeProduct(3);
    expect(await setStockIfUnchanged(stockId, 5, 10)).toEqual({ ok: false, reason: "changed", current: 3 });
    expect(await quantityOf(stockId)).toBe(3);
  });

  it("refuses to overwrite a sale that landed after the page loaded", async () => {
    const product = await oneSizeProduct(3);
    const order = await pendingOrder(await customer(), product, 1);
    // Admin loaded the page at 3; the sale takes it to 2; the admin's "set to 10" must not apply.
    expect(await markOrderPaid(order, paymentId())).toEqual({ transitioned: true, stockConflict: false });
    expect(await setStockIfUnchanged(product.stockId, 3, 10)).toEqual({
      ok: false,
      reason: "changed",
      current: 2,
    });
    expect(await quantityOf(product.stockId)).toBe(2);
  });

  it("reports a missing stock line", async () => {
    expect(await setStockIfUnchanged(randomUUID(), 0, 1)).toEqual({ ok: false, reason: "missing" });
  });
});

describe("adjustStock", () => {
  it("adds and removes relative to the current quantity", async () => {
    const { stockId } = await oneSizeProduct(3);
    expect(await adjustStock(stockId, 5)).toEqual({ ok: true, quantity: 8 });
    expect(await adjustStock(stockId, -8)).toEqual({ ok: true, quantity: 0 });
  });

  it("refuses to go below zero and leaves the row alone", async () => {
    const { stockId } = await oneSizeProduct(3);
    expect(await adjustStock(stockId, -4)).toEqual({ ok: false, reason: "out_of_range", current: 3 });
    expect(await quantityOf(stockId)).toBe(3);
  });

  it("refuses to exceed the maximum", async () => {
    const { stockId } = await oneSizeProduct(3);
    expect(await adjustStock(stockId, MAX_QUANTITY)).toEqual({
      ok: false,
      reason: "out_of_range",
      current: 3,
    });
  });

  it("reports a missing stock line", async () => {
    expect(await adjustStock(randomUUID(), 1)).toEqual({ ok: false, reason: "missing" });
  });

  it("composes with a concurrent sale (no lost update)", async () => {
    const product = await oneSizeProduct(2);
    const order = await pendingOrder(await customer(), product, 2);
    const [restock, paid] = await Promise.all([
      adjustStock(product.stockId, 5),
      markOrderPaid(order, paymentId()),
    ]);
    expect(restock.ok).toBe(true);
    expect(paid).toEqual({ transitioned: true, stockConflict: false });
    expect(await quantityOf(product.stockId)).toBe(5); // 2 + 5 - 2, whichever ran first
  });
});

describe("markOrderPaid (stock side)", () => {
  it("sells the last unit once: the other order is flagged, stock never goes negative", async () => {
    const product = await oneSizeProduct(1);
    const userId = await customer();
    const [a, b] = [await pendingOrder(userId, product, 1), await pendingOrder(userId, product, 1)];

    const results = await Promise.all([markOrderPaid(a, paymentId()), markOrderPaid(b, paymentId())]);

    expect(results.every((r) => r.transitioned)).toBe(true);
    expect(results.filter((r) => r.stockConflict)).toHaveLength(1);
    expect(await quantityOf(product.stockId)).toBe(0);
  });

  it("is idempotent: a second confirmation changes nothing", async () => {
    const product = await oneSizeProduct(5);
    const order = await pendingOrder(await customer(), product, 2);
    expect(await markOrderPaid(order, paymentId())).toEqual({ transitioned: true, stockConflict: false });
    expect(await markOrderPaid(order, paymentId())).toEqual({ transitioned: false, stockConflict: false });
    expect(await quantityOf(product.stockId)).toBe(3);
  });

  it("flags the order when an admin zeroed the stock before payment", async () => {
    const product = await oneSizeProduct(2);
    const order = await pendingOrder(await customer(), product, 1);
    expect(await setStockIfUnchanged(product.stockId, 2, 0)).toEqual({ ok: true, quantity: 0 });
    expect(await markOrderPaid(order, paymentId())).toEqual({ transitioned: true, stockConflict: true });
    expect(await quantityOf(product.stockId)).toBe(0);
  });
});
