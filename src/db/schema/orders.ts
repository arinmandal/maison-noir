import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import type { ShippingAddress } from "@/lib/orders-shared";

import { user } from "./auth";
import { products } from "./catalog";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/**
 * pending: created when the customer presses Pay; no stock is held. Never
 *   auto-cancelled: Razorpay can still capture a late payment for it.
 * paid: confirmed server-side (payment signature or `order.paid` webhook).
 * cancelled: the Razorpay order could not be created.
 */
export const orderStatus = pgEnum("order_status", ["pending", "paid", "cancelled"]);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    status: orderStatus("status").notNull().default("pending"),
    currency: text("currency").notNull(),
    /** Integer minor units (cents), computed on the server from live DB prices. */
    subtotalCents: integer("subtotal_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    shippingAddress: jsonb("shipping_address").$type<ShippingAddress>().notNull(),
    razorpayOrderId: text("razorpay_order_id").unique(),
    razorpayPaymentId: text("razorpay_payment_id").unique(),
    /** Last failed attempt's reason, from Checkout or the `payment.failed` webhook. */
    lastPaymentError: text("last_payment_error"),
    /** Paid, but stock ran out before it could be decremented: needs a manual refund or restock. */
    stockConflict: boolean("stock_conflict").notNull().default(false),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("orders_user_id_created_at_idx").on(t.userId, t.createdAt),
    check("orders_subtotal_cents_nonnegative", sql`${t.subtotalCents} >= 0`),
    check("orders_total_cents_minimum", sql`${t.totalCents} >= 100`),
    check(
      "orders_paid_fields",
      sql`(${t.status} = 'paid') = (${t.paidAt} IS NOT NULL AND ${t.razorpayPaymentId} IS NOT NULL)`,
    ),
  ],
);

/** Snapshot of what was bought, so history survives later price or catalog changes. */
export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    productName: text("product_name").notNull(),
    productSlug: text("product_slug").notNull(),
    size: text("size"),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (t) => [
    index("order_items_order_id_idx").on(t.orderId),
    // One row per (product, size): the stock decrement in `markOrderPaid` joins on it.
    unique("order_items_order_product_size_unique")
      .on(t.orderId, t.productId, t.size)
      .nullsNotDistinct(),
    check("order_items_unit_price_cents_nonnegative", sql`${t.unitPriceCents} >= 0`),
    check("order_items_quantity_positive", sql`${t.quantity} >= 1`),
  ],
);

/** Razorpay webhook event ids already processed (`x-razorpay-event-id`), for duplicate deliveries. */
export const webhookEvents = pgTable("webhook_events", {
  id: text("id").primaryKey(),
  event: text("event").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});

export const ordersRelations = relations(orders, ({ one, many }) => ({
  items: many(orderItems),
  /** The customer, for admin views (email and name only). */
  user: one(user, { fields: [orders.userId], references: [user.id] }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  /** Live product (null once deleted): only for display extras like the image, never prices. */
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
}));
