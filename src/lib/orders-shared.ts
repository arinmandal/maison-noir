/**
 * Order types, constants and pure helpers, safe to import from Client Components.
 * Server-side order logic (DB, payment confirmation) lives in `src/lib/orders.ts`.
 */

/**
 * The single currency the store charges in (Razorpay international payments).
 * Amounts are integer minor units (cents), matching `formatPrice` in `catalog.ts`.
 */
export const STORE_CURRENCY = "USD";

/** Razorpay's minimum order amount: 100 minor units ($1.00). */
export const MIN_ORDER_CENTS = 100;

export type OrderStatus = "pending" | "paid" | "cancelled";

export type ShippingAddress = {
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
};

const LIMITS: Record<keyof ShippingAddress, number> = {
  name: 80,
  phone: 20,
  line1: 120,
  line2: 120,
  city: 60,
  state: 60,
  postalCode: 12,
};

const LABELS: Record<keyof ShippingAddress, string> = {
  name: "Full name",
  phone: "Phone number",
  line1: "Address",
  line2: "Apartment, suite",
  city: "City",
  state: "State",
  postalCode: "ZIP / PIN code",
};

/** A US ZIP (12345 or 12345-6789) or an Indian PIN code (6 digits). */
const POSTAL_CODE_RE = /^(?:[0-9]{5}(?:-[0-9]{4})?|[0-9]{6})$/;

export type AddressErrors = Partial<Record<keyof ShippingAddress, string>>;

/**
 * Validates untrusted input into a clean address. Used on the server (the
 * source of truth) and in the browser (for instant feedback only).
 */
export function parseAddress(
  input: unknown,
): { ok: true; address: ShippingAddress } | { ok: false; errors: AddressErrors } {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const errors: AddressErrors = {};
  const address = {} as ShippingAddress;

  for (const key of Object.keys(LIMITS) as (keyof ShippingAddress)[]) {
    const value = typeof raw[key] === "string" ? (raw[key] as string).trim().replace(/\s+/g, " ") : "";
    if (!value && key !== "line2") errors[key] = `${LABELS[key]} is required.`;
    else if (value.length > LIMITS[key]) errors[key] = `${LABELS[key]} is too long.`;
    address[key] = value;
  }
  if (address.phone && !/^\+?[0-9 ()-]{7,20}$/.test(address.phone)) {
    errors.phone = "Enter a valid phone number.";
  }
  if (address.postalCode && !POSTAL_CODE_RE.test(address.postalCode)) {
    errors.postalCode = "Enter a 5-digit ZIP code or a 6-digit PIN code.";
  }
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, address };
}

export const ADDRESS_LABELS = LABELS;

export function sameAddress(a: ShippingAddress, b: ShippingAddress) {
  return (Object.keys(LIMITS) as (keyof ShippingAddress)[]).every((k) => a[k] === b[k]);
}

/** Customer-facing wording for an order's state. */
export function orderStatusLabel(status: OrderStatus, stockConflict = false) {
  if (status === "paid") return stockConflict ? "Paid, needs attention" : "Paid";
  if (status === "cancelled") return "Cancelled";
  return "Payment not completed";
}
