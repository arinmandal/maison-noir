import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Minimal Razorpay REST client (Orders + Payments) and signature checks.
 * Plain `fetch` with HTTP Basic auth: the two endpoints we use don't justify
 * the SDK. Keys are read lazily so `next build` works without them; any call
 * without them configured throws.
 *
 * Docs: https://razorpay.com/docs/api/orders/create/
 *       https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/build-integration/
 *       https://razorpay.com/docs/webhooks/validate-test/
 */

const API = "https://api.razorpay.com/v1";
const TIMEOUT_MS = 10_000;

function env(name: "RAZORPAY_KEY_ID" | "RAZORPAY_KEY_SECRET" | "RAZORPAY_WEBHOOK_SECRET") {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

/** Public key id, handed to Checkout in the browser. Never the secret. */
export function razorpayKeyId() {
  return env("RAZORPAY_KEY_ID");
}

export class RazorpayError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const auth = Buffer.from(`${env("RAZORPAY_KEY_ID")}:${env("RAZORPAY_KEY_SECRET")}`).toString(
    "base64",
  );
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      authorization: `Basic ${auth}`,
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const json = (await res.json().catch(() => null)) as
    | (T & { error?: { description?: string } })
    | null;
  if (!res.ok || !json) {
    throw new RazorpayError(json?.error?.description ?? `Razorpay ${res.status}`, res.status);
  }
  return json;
}

export type RazorpayOrder = {
  id: string;
  amount: number;
  currency: string;
  receipt: string | null;
  status: "created" | "attempted" | "paid";
};

export type RazorpayPayment = {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  error_description?: string | null;
};

/**
 * `receipt` is our `orders.id`: Razorpay treats it as unique, which links the
 * two records and makes a retried create safe to reason about.
 */
export function createRazorpayOrder(input: {
  amountCents: number;
  currency: string;
  receipt: string;
}) {
  return call<RazorpayOrder>("POST", "/orders", {
    amount: input.amountCents,
    currency: input.currency,
    receipt: input.receipt,
    notes: { order_id: input.receipt },
  });
}

export function fetchRazorpayOrder(orderId: string) {
  return call<RazorpayOrder>("GET", `/orders/${encodeURIComponent(orderId)}`);
}

/** Every payment attempt made against one Razorpay order. */
export async function fetchRazorpayOrderPayments(orderId: string) {
  const res = await call<{ items?: RazorpayPayment[] }>(
    "GET",
    `/orders/${encodeURIComponent(orderId)}/payments`,
  );
  return Array.isArray(res.items) ? res.items : [];
}

export function fetchRazorpayPayment(paymentId: string) {
  return call<RazorpayPayment>("GET", `/payments/${encodeURIComponent(paymentId)}`);
}

function hmacMatches(payload: string, secret: string, signature: unknown): boolean {
  if (typeof signature !== "string" || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(payload).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

/**
 * Checkout success signature: HMAC-SHA256(order_id + "|" + payment_id, key_secret).
 * `orderId` must be the Razorpay order id we stored, not the one the browser sent.
 */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: unknown) {
  return hmacMatches(`${orderId}|${paymentId}`, env("RAZORPAY_KEY_SECRET"), signature);
}

/** Webhook signature: HMAC-SHA256 of the raw, unparsed request body. */
export function verifyWebhookSignature(rawBody: string, signature: unknown) {
  return hmacMatches(rawBody, env("RAZORPAY_WEBHOOK_SECRET"), signature);
}

/** Razorpay ids are short `prefix_` + alphanumerics; reject anything else before using them. */
export function isRazorpayId(value: unknown, prefix: "order" | "pay"): value is string {
  return typeof value === "string" && new RegExp(`^${prefix}_[A-Za-z0-9]{6,40}$`).test(value);
}
