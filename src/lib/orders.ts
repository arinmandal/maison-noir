import "server-only";

import { randomUUID } from "node:crypto";

import { and, desc, eq, gt, isNotNull, isNull, or, sql } from "drizzle-orm";
import { revalidateTag } from "next/cache";

import { db } from "@/db";
import { orderItems, orders, webhookEvents } from "@/db/schema";
import type { CartLine } from "@/lib/cart-shared";
import { STORE_CURRENCY, type ShippingAddress } from "@/lib/orders-shared";

/**
 * Order lifecycle. Prices and totals always come from the live cart computed
 * on the server (`getCart()`), never from the browser. Pending orders hold no
 * stock: stock is checked and decremented atomically when payment is
 * confirmed, by whichever of the Checkout handler or the webhook gets there first.
 */

export type OrderLineInput = Pick<
  CartLine,
  "productId" | "slug" | "name" | "size" | "unitPriceCents" | "quantity"
>;

/** A pending order is reused for "Pay" again only within this window. */
const REUSE_WINDOW_MS = 24 * 60 * 60 * 1000;

function sameLines(
  a: { productId: string | null; size: string | null; unitPriceCents: number; quantity: number }[],
  b: OrderLineInput[],
) {
  if (a.length !== b.length) return false;
  const key = (l: { productId: string | null; size: string | null; unitPriceCents: number; quantity: number }) =>
    `${l.productId}:${l.size ?? ""}:${l.unitPriceCents}:${l.quantity}`;
  const set = new Set(a.map(key));
  return b.every((l) => set.has(key(l)));
}

/**
 * The customer's most recent pending order for exactly these lines and total,
 * so pressing Pay again (after dismissing Checkout) doesn't pile up orders.
 */
export async function findReusablePendingOrder(
  userId: string,
  lines: OrderLineInput[],
  totalCents: number,
) {
  const order = await db.query.orders.findFirst({
    where: and(
      eq(orders.userId, userId),
      eq(orders.status, "pending"),
      isNotNull(orders.razorpayOrderId),
      gt(orders.createdAt, new Date(Date.now() - REUSE_WINDOW_MS)),
    ),
    orderBy: desc(orders.createdAt),
    with: { items: true },
  });
  if (!order || order.totalCents !== totalCents || order.currency !== STORE_CURRENCY) return null;
  return sameLines(order.items, lines) ? order : null;
}

/** Inserts the order and its line snapshot atomically (one `db.batch`). */
export async function createPendingOrder(input: {
  userId: string;
  address: ShippingAddress;
  lines: OrderLineInput[];
  totalCents: number;
}) {
  const id = randomUUID();
  await db.batch([
    db.insert(orders).values({
      id,
      userId: input.userId,
      currency: STORE_CURRENCY,
      subtotalCents: input.totalCents,
      totalCents: input.totalCents,
      shippingAddress: input.address,
    }),
    db.insert(orderItems).values(
      input.lines.map((l) => ({
        orderId: id,
        productId: l.productId,
        productName: l.name,
        productSlug: l.slug,
        size: l.size,
        unitPriceCents: l.unitPriceCents,
        quantity: l.quantity,
      })),
    ),
  ]);
  return id;
}

export async function updatePendingAddress(orderId: string, address: ShippingAddress) {
  await db
    .update(orders)
    .set({ shippingAddress: address })
    .where(and(eq(orders.id, orderId), eq(orders.status, "pending")));
}

export async function attachRazorpayOrder(orderId: string, razorpayOrderId: string) {
  await db.update(orders).set({ razorpayOrderId }).where(eq(orders.id, orderId));
}

/** Only for orders Razorpay never accepted (no Razorpay order id, so nothing can be paid). */
export async function cancelUnsubmittedOrder(orderId: string, reason: string) {
  await db
    .update(orders)
    .set({ status: "cancelled", lastPaymentError: reason.slice(0, 500) })
    .where(
      and(eq(orders.id, orderId), eq(orders.status, "pending"), isNull(orders.razorpayOrderId)),
    );
}

/** Orders this customer created in the last `windowMs` (abuse cap for `startCheckout`). */
export async function countRecentOrders(userId: string, windowMs: number) {
  return db.$count(
    orders,
    and(eq(orders.userId, userId), gt(orders.createdAt, new Date(Date.now() - windowMs))),
  );
}

/**
 * One order, scoped to its owner. Each item carries its live product's images
 * for display only: names, sizes and prices come from the order snapshot.
 */
export function getOrderForUser(orderId: string, userId: string) {
  return db.query.orders.findFirst({
    where: and(eq(orders.id, orderId), eq(orders.userId, userId)),
    with: { items: { with: { product: { columns: { images: true } } } } },
  });
}

/**
 * Paid orders, plus unpaid ones from the last `pendingWindowMs` (while a late
 * payment could still arrive). Cancelled orders were never payable: hidden.
 */
export function listOrdersForUser(userId: string, pendingWindowMs: number, limit = 50) {
  return db.query.orders.findMany({
    where: and(
      eq(orders.userId, userId),
      or(
        eq(orders.status, "paid"),
        and(
          eq(orders.status, "pending"),
          gt(orders.createdAt, new Date(Date.now() - pendingWindowMs)),
        ),
      ),
    ),
    orderBy: desc(orders.createdAt),
    limit,
    with: { items: true },
  });
}

export function findOrderByRazorpayId(razorpayOrderId: string) {
  return db.query.orders.findFirst({ where: eq(orders.razorpayOrderId, razorpayOrderId) });
}

/** Records why the latest attempt failed. Informational only: the order stays payable. */
export async function recordPaymentError(razorpayOrderId: string, message: string) {
  await db
    .update(orders)
    .set({ lastPaymentError: message.slice(0, 500) })
    .where(and(eq(orders.razorpayOrderId, razorpayOrderId), eq(orders.status, "pending")));
}

type PaidRow = { id: string; stock_conflict: boolean; decremented: number | string };

function isCheckViolation(error: unknown): boolean {
  for (let e = error as { code?: string; cause?: unknown } | undefined; e; e = e.cause as typeof e) {
    if (e.code === "23514") return true;
  }
  return false;
}

/**
 * pending → paid, plus the stock decrement, in ONE statement (the neon-http
 * driver has no interactive transactions):
 *
 * - `flip` only matches a pending order, so a second call (handler + webhook,
 *   or duplicate webhooks) changes nothing: this is the idempotency guarantee.
 * - `stock_conflict` is set when any line is no longer covered by stock (or
 *   its product was deleted); then nothing is decremented and the paid order
 *   is flagged for a manual refund or restock.
 * - If another order took the last units concurrently, the decrement violates
 *   `product_stock_quantity_nonnegative`, the whole statement rolls back, and
 *   the retry sees the new stock and flags the conflict instead.
 */
export async function markOrderPaid(
  orderId: string,
  paymentId: string,
): Promise<{ transitioned: boolean; stockConflict: boolean }> {
  const run = () =>
    db.execute<PaidRow>(sql`
      WITH flip AS (
        UPDATE orders o
        SET status = 'paid',
            paid_at = now(),
            updated_at = now(),
            razorpay_payment_id = ${paymentId},
            last_payment_error = NULL,
            stock_conflict = EXISTS (
              SELECT 1
              FROM order_items oi
              LEFT JOIN product_stock ps
                ON ps.product_id = oi.product_id AND ps.size IS NOT DISTINCT FROM oi.size
              WHERE oi.order_id = o.id
                AND (oi.product_id IS NULL OR ps.id IS NULL OR ps.quantity < oi.quantity)
            )
        WHERE o.id = ${orderId} AND o.status = 'pending'
        RETURNING o.id, o.stock_conflict
      ),
      dec AS (
        UPDATE product_stock ps
        SET quantity = ps.quantity - oi.quantity, updated_at = now()
        FROM order_items oi
        JOIN flip ON oi.order_id = flip.id
        WHERE NOT flip.stock_conflict
          AND ps.product_id = oi.product_id
          AND ps.size IS NOT DISTINCT FROM oi.size
        RETURNING ps.id
      )
      SELECT flip.id, flip.stock_conflict, (SELECT count(*) FROM dec) AS decremented
      FROM flip
    `);

  let result;
  try {
    result = await run();
  } catch (error) {
    if (!isCheckViolation(error)) throw error;
    result = await run();
  }

  const row = result.rows[0];
  if (!row) return { transitioned: false, stockConflict: false };
  if (Number(row.decremented) > 0) revalidateTag("products", "max");
  if (row.stock_conflict) {
    console.error(`[orders] ${orderId} paid (${paymentId}) but stock ran out: needs refund or restock`);
  }
  return { transitioned: true, stockConflict: row.stock_conflict };
}

/** Webhook event ids already handled (`x-razorpay-event-id`). */
export async function isWebhookEventProcessed(eventId: string) {
  const row = await db.query.webhookEvents.findFirst({ where: eq(webhookEvents.id, eventId) });
  return Boolean(row);
}

/** Recorded after successful processing, so a failed attempt is retried by Razorpay. */
export async function recordWebhookEvent(eventId: string, event: string) {
  await db.insert(webhookEvents).values({ id: eventId, event }).onConflictDoNothing();
}

/**
 * Admin: the newest orders, optionally by status, with the customer's email
 * and the line snapshot (for item counts). Uncached: always live.
 * Only call after `requireAdmin()`.
 */
export function listOrdersForAdmin({
  status,
  stockConflict,
  limit = 100,
}: {
  status?: (typeof orders.status.enumValues)[number];
  /** Only paid orders that couldn't be decremented (oversold): need a restock or refund. */
  stockConflict?: boolean;
  limit?: number;
} = {}) {
  return db.query.orders.findMany({
    where: and(
      status ? eq(orders.status, status) : undefined,
      stockConflict ? eq(orders.stockConflict, true) : undefined,
    ),
    orderBy: desc(orders.createdAt),
    limit,
    with: {
      items: { columns: { quantity: true } },
      user: { columns: { email: true, name: true } },
    },
  });
}

/** Admin: any customer's order, with its customer and line snapshot. Only call after `requireAdmin()`. */
export function getOrderForAdmin(orderId: string) {
  return db.query.orders.findFirst({
    where: eq(orders.id, orderId),
    with: {
      items: { with: { product: { columns: { images: true } } } },
      user: { columns: { id: true, email: true, name: true } },
    },
  });
}
