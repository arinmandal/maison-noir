"use server";

import {
  availableFor,
  isProductId,
  itemCount,
  loadLiveProducts,
  maxFor,
  normalize,
  readCartCookie,
  writeCartCookie,
  type StoredLine,
} from "@/lib/cart";
import { MAX_LINES, lineKey, type CartActionState } from "@/lib/cart-shared";

/**
 * Cart mutations. Server actions are public POST endpoints, so every argument
 * is treated as untrusted and checked against live stock before writing.
 * A refused change writes nothing. Setting the cookie re-renders the page.
 */

function parseSize(size: unknown): string | null | undefined {
  if (size === null) return null;
  if (typeof size === "string" && size.length > 0 && size.length <= 32) return size;
  return undefined;
}

function parseKey(key: unknown): { productId: string; size: string | null } | null {
  if (typeof key !== "string") return null;
  const i = key.indexOf(":");
  if (i < 0) return null;
  const productId = key.slice(0, i);
  const size = parseSize(key.slice(i + 1) || null);
  if (!isProductId(productId) || size === undefined) return null;
  return { productId, size };
}

/** Current cookie plus live data, with stale lines already corrected. */
async function loadCart(extraId?: string) {
  const stored = await readCartCookie();
  const live = await loadLiveProducts([...stored.map((l) => l.p), ...(extraId ? [extraId] : [])]);
  return { lines: normalize(stored, live), live };
}

/** Rejects malformed input without touching the DB; still reports the real count. */
async function invalid(message: string): Promise<CartActionState> {
  return { ok: false, message, count: itemCount(await readCartCookie()) };
}

function fail(message: string, lines: StoredLine[]): CartActionState {
  return { ok: false, message, count: itemCount(lines) };
}

async function save(lines: StoredLine[], message: string): Promise<CartActionState> {
  await writeCartCookie(lines);
  return { ok: true, message, count: itemCount(lines) };
}

export async function addToCart(
  productId: unknown,
  size: unknown,
  quantity: unknown = 1,
): Promise<CartActionState> {
  const parsedSize = parseSize(size);
  if (!isProductId(productId) || parsedSize === undefined) {
    return invalid("Something went wrong. Please try again.");
  }
  const qty = Number.isInteger(quantity) && (quantity as number) > 0 ? (quantity as number) : null;

  const { lines, live } = await loadCart(productId);
  if (!qty) return fail("Choose a valid quantity.", lines);

  const product = live.get(productId);
  if (!product) return fail("This piece is no longer available.", lines);

  const available = availableFor(product, parsedSize);
  if (available === null) {
    return fail(product.sized ? "Please select a size." : "Something went wrong.", lines);
  }
  if (available === 0) return fail("Sold out.", lines);

  const key = lineKey(productId, parsedSize);
  const existing = lines.find((l) => lineKey(l.p, l.s) === key);
  const inBag = existing?.q ?? 0;
  const max = maxFor(available);

  if (inBag + qty > max) {
    const limit = max < available ? `You can hold up to ${max}` : `Only ${available} available`;
    return fail(
      inBag > 0 ? `${limit}, and you already have ${inBag} in your bag.` : `${limit}.`,
      lines,
    );
  }
  if (!existing && lines.length >= MAX_LINES) return fail("Your bag is full.", lines);

  const next = existing
    ? lines.map((l) => (l === existing ? { ...l, q: inBag + qty } : l))
    : [...lines, { p: productId, s: parsedSize, q: qty }];
  return save(next, `Added to your bag${parsedSize ? `, size ${parsedSize}` : ""}.`);
}

export async function setCartQuantity(key: unknown, quantity: unknown): Promise<CartActionState> {
  const target = parseKey(key);
  if (!target || !Number.isInteger(quantity) || (quantity as number) < 0) {
    return invalid("Choose a valid quantity.");
  }
  const qty = quantity as number;
  if (qty === 0) return removeFromCart(key);

  const { lines, live } = await loadCart();
  const existing = lines.find((l) => lineKey(l.p, l.s) === key);
  const product = live.get(target.productId);
  const available = product ? availableFor(product, target.size) : null;
  if (!existing || !available) {
    // The line vanished (sold out or removed); persist the corrected cart.
    await writeCartCookie(lines);
    return fail("This piece is no longer available.", lines);
  }

  const max = maxFor(available);
  if (qty > max) {
    return fail(max < available ? `You can hold up to ${max}.` : `Only ${available} available.`, lines);
  }
  return save(
    lines.map((l) => (l === existing ? { ...l, q: qty } : l)),
    "Quantity updated.",
  );
}

export async function removeFromCart(key: unknown): Promise<CartActionState> {
  if (!parseKey(key)) return invalid("Something went wrong.");
  const { lines } = await loadCart();
  return save(
    lines.filter((l) => lineKey(l.p, l.s) !== key),
    "Removed from your bag.",
  );
}
