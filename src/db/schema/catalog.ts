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

import type { ProductImage } from "@/lib/catalog";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const productBadge = pgEnum("product_badge", ["New", "Limited"]);

export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  /** Kicker shown above the name on home tiles, e.g. "Leather goods". */
  eyebrow: text("eyebrow"),
  imageUrl: text("image_url"),
  /** Shown as a tile on the home page, ordered by `position`. */
  featured: boolean("featured").notNull().default(false),
  position: integer("position").notNull().default(0),
  ...timestamps,
});

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    slug: text("slug").notNull().unique(),
    reference: text("reference").notNull().unique(),
    name: text("name").notNull(),
    color: text("color").notNull(),
    description: text("description").notNull(),
    priceCents: integer("price_cents").notNull(),
    badge: productBadge("badge"),
    /** Ordered; the first image is the one used on cards. */
    images: jsonb("images").$type<ProductImage[]>().notNull(),
    details: text("details").array().notNull().default(sql`'{}'::text[]`),
    ...timestamps,
  },
  (t) => [
    index("products_category_id_idx").on(t.categoryId),
    check("products_price_cents_nonnegative", sql`${t.priceCents} >= 0`),
  ],
);

/**
 * Units on hand. A one-size product has a single row with a null `size`;
 * a sized product has one row per size label, ordered by `position`.
 */
export const productStock = pgTable(
  "product_stock",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    size: text("size"),
    quantity: integer("quantity").notNull().default(0),
    position: integer("position").notNull().default(0),
    updatedAt: timestamps.updatedAt,
  },
  (t) => [
    unique("product_stock_product_size_unique").on(t.productId, t.size).nullsNotDistinct(),
    check("product_stock_quantity_nonnegative", sql`${t.quantity} >= 0`),
  ],
);

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  stock: many(productStock),
}));

export const productStockRelations = relations(productStock, ({ one }) => ({
  product: one(products, { fields: [productStock.productId], references: [products.id] }),
}));
