/**
 * Cart types and constants, safe to import from Client Components.
 * The server side (cookie I/O, live stock, validation) is `src/lib/cart.ts`.
 *
 * The cart cookie stores only `{ p: productId, s: size | null, q: qty }[]`:
 * never prices or stock, which are always reloaded from the DB.
 */

export const CART_COOKIE = "mn_cart";
export const MAX_LINES = 20;
export const MAX_LINE_QTY = 10;
/** Fired on `window` after a cart action so the header count re-reads the cookie. */
export const CART_CHANGE_EVENT = "cart:change";

export type CartLine = {
  key: string;
  productId: string;
  slug: string;
  name: string;
  color: string;
  image: { src: string; alt: string } | null;
  size: string | null;
  unitPriceCents: number;
  /** Quantity shown, already clamped to what is available. */
  quantity: number;
  /** Most the customer can hold of this line right now (stock, capped at MAX_LINE_QTY). */
  maxQuantity: number;
  lineTotalCents: number;
  /** Set when the stored quantity couldn't be honored. */
  notice?: "reduced" | "unavailable";
};

export type Cart = {
  lines: CartLine[];
  /** Sum over available lines only, in integer cents. */
  subtotalCents: number;
  itemCount: number;
};

export type CartActionState = { ok: boolean; message: string; count: number };

export function lineKey(productId: string, size: string | null) {
  return `${productId}:${size ?? ""}`;
}

/**
 * Order-independent fingerprint of what a bag contains (product, size,
 * quantity, unit price). Checkout sends the one it rendered so the server can
 * refuse if the bag changed in any way, not only when the total differs.
 */
export function bagSignature(
  lines: Pick<CartLine, "productId" | "size" | "quantity" | "unitPriceCents">[],
): string {
  return lines
    .map((l) => `${lineKey(l.productId, l.size)}:${l.quantity}:${l.unitPriceCents}`)
    .sort()
    .join("|");
}

/** Total units in a raw `document.cookie` string; 0 for anything malformed. */
export function countFromCookie(cookieHeader: string): number {
  const raw = cookieHeader
    .split("; ")
    .find((c) => c.startsWith(`${CART_COOKIE}=`))
    ?.slice(CART_COOKIE.length + 1);
  if (!raw) return 0;
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(raw));
    if (!Array.isArray(parsed)) return 0;
    return parsed.reduce(
      (sum: number, l) =>
        sum + (l && Number.isInteger(l.q) && l.q > 0 ? Math.min(l.q, MAX_LINE_QTY) : 0),
      0,
    );
  } catch {
    return 0;
  }
}
