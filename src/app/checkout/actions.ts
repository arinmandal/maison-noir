"use server";

import { getCart, readCartCookie, writeCartCookie } from "@/lib/cart";
import { bagSignature, lineKey } from "@/lib/cart-shared";
import {
  attachRazorpayOrder,
  cancelUnsubmittedOrder,
  countRecentOrders,
  createPendingOrder,
  findReusablePendingOrder,
  getOrderForUser,
  markOrderPaid,
  updatePendingAddress,
} from "@/lib/orders";
import {
  MIN_ORDER_CENTS,
  STORE_CURRENCY,
  parseAddress,
  sameAddress,
  type AddressErrors,
} from "@/lib/orders-shared";
import {
  createRazorpayOrder,
  fetchRazorpayOrder,
  fetchRazorpayOrderPayments,
  fetchRazorpayPayment,
  isRazorpayId,
  razorpayKeyId,
  verifyPaymentSignature,
} from "@/lib/razorpay";
import { requireUser } from "@/lib/session";

/**
 * Checkout actions. Server actions are public POST endpoints: every argument
 * is untrusted. The browser never supplies a price or a payment status:
 * totals come from `getCart()` (live DB prices and stock), and payment is
 * confirmed only by a valid Razorpay signature plus the payment as fetched
 * from Razorpay's API.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Orders a customer may start per hour (each one creates a Razorpay order). */
const MAX_ORDERS_PER_HOUR = 15;

export type CheckoutSession = {
  orderId: string;
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  prefill: { name: string; email: string; contact: string };
};

export type StartCheckoutResult =
  | { ok: true; session: CheckoutSession }
  | { ok: false; kind: "address"; errors: AddressErrors }
  | { ok: false; kind: "changed" | "error"; message: string }
  /** Razorpay already holds a payment for this bag: show that order instead of charging again. */
  | { ok: false; kind: "paid"; orderId: string };

export async function startCheckout(
  address: unknown,
  expectedTotalCents: unknown,
  expectedBag: unknown,
): Promise<StartCheckoutResult> {
  const user = await requireUser("/checkout");

  const parsed = parseAddress(address);
  if (!parsed.ok) return { ok: false, kind: "address", errors: parsed.errors };

  // Stock + price revalidation: refuse rather than silently charge a
  // different amount or quantity than the customer reviewed.
  const cart = await getCart();
  if (cart.lines.length === 0) {
    return { ok: false, kind: "changed", message: "Your bag is empty." };
  }
  if (cart.lines.some((l) => l.notice)) {
    return {
      ok: false,
      kind: "changed",
      message: "Availability changed for something in your bag. Please review it before paying.",
    };
  }
  // Compare the whole bag, not just the total: a different item or size at
  // the same price must not be charged without the customer seeing it.
  if (cart.subtotalCents !== expectedTotalCents || bagSignature(cart.lines) !== expectedBag) {
    return {
      ok: false,
      kind: "changed",
      message: "Your bag changed since this page loaded (an item, size, price or quantity is different). Please review it before paying.",
    };
  }
  const totalCents = cart.subtotalCents;
  if (totalCents < MIN_ORDER_CENTS) {
    return { ok: false, kind: "error", message: "This order is below the minimum amount." };
  }

  // Razorpay expects the contact as digits with an optional leading "+".
  const contact = parsed.address.phone.replace(/[^\d+]/g, "");
  const prefill = { name: parsed.address.name, email: user.email, contact };

  const reusable = await findReusablePendingOrder(user.id, cart.lines, totalCents);
  if (reusable?.razorpayOrderId) {
    // Razorpay may already hold a payment we haven't recorded (webhook delayed
    // or unreachable): never reopen a paid order or change where it ships.
    let rzpStatus: string;
    try {
      rzpStatus = (await fetchRazorpayOrder(reusable.razorpayOrderId)).status;
    } catch (error) {
      console.error("[checkout] Razorpay order fetch failed", reusable.id, error);
      return {
        ok: false,
        kind: "error",
        message: "We couldn't start the payment. Please try again in a moment.",
      };
    }
    if (rzpStatus === "paid") {
      await settleFromRazorpay({ ...reusable, razorpayOrderId: reusable.razorpayOrderId });
      await removeOrderedLines(reusable.items);
      return { ok: false, kind: "paid", orderId: reusable.id };
    }
    if (rzpStatus !== "created" && rzpStatus !== "attempted") {
      console.error("[checkout] unexpected Razorpay order status", reusable.id, rzpStatus);
      return {
        ok: false,
        kind: "error",
        message: "We couldn't start the payment. Please try again in a moment.",
      };
    }
    if (!sameAddress(reusable.shippingAddress, parsed.address)) {
      await updatePendingAddress(reusable.id, parsed.address);
    }
    return {
      ok: true,
      session: {
        orderId: reusable.id,
        keyId: razorpayKeyId(),
        razorpayOrderId: reusable.razorpayOrderId,
        amount: totalCents,
        currency: STORE_CURRENCY,
        prefill,
      },
    };
  }

  if ((await countRecentOrders(user.id, 60 * 60 * 1000)) >= MAX_ORDERS_PER_HOUR) {
    return {
      ok: false,
      kind: "error",
      message: "Too many checkout attempts. Please wait a while and try again.",
    };
  }

  const orderId = await createPendingOrder({
    userId: user.id,
    address: parsed.address,
    lines: cart.lines,
    totalCents,
  });

  let razorpayOrderId: string;
  try {
    const rzp = await createRazorpayOrder({
      amountCents: totalCents,
      currency: STORE_CURRENCY,
      receipt: orderId,
    });
    if (rzp.amount !== totalCents || rzp.currency !== STORE_CURRENCY) {
      throw new Error(`Razorpay order ${rzp.id} has an unexpected amount or currency`);
    }
    razorpayOrderId = rzp.id;
  } catch (error) {
    console.error("[checkout] Razorpay order creation failed", orderId, error);
    await cancelUnsubmittedOrder(orderId, error instanceof Error ? error.message : "create failed");
    return {
      ok: false,
      kind: "error",
      message: "We couldn't start the payment. Please try again in a moment.",
    };
  }
  await attachRazorpayOrder(orderId, razorpayOrderId);

  return {
    ok: true,
    session: {
      orderId,
      keyId: razorpayKeyId(),
      razorpayOrderId,
      amount: totalCents,
      currency: STORE_CURRENCY,
      prefill,
    },
  };
}

export type ConfirmPaymentResult = { ok: true; orderId: string } | { ok: false; message: string };

/**
 * Called by Checkout's success handler. Only trusts what it can verify:
 * the HMAC signature over OUR stored Razorpay order id, and the payment as
 * fetched from Razorpay. On success the client navigates to the order page, which shows
 * "confirming" until the order is paid (the webhook finishes any payment
 * that isn't captured yet).
 */
export async function confirmPayment(
  orderId: unknown,
  response: unknown,
): Promise<ConfirmPaymentResult> {
  const user = await requireUser("/checkout");
  const { razorpay_payment_id: paymentId, razorpay_signature: signature } =
    (response && typeof response === "object" ? response : {}) as Record<string, unknown>;

  if (typeof orderId !== "string" || !UUID.test(orderId) || !isRazorpayId(paymentId, "pay")) {
    return { ok: false, message: "We couldn't verify this payment." };
  }
  const order = await getOrderForUser(orderId, user.id);
  if (!order?.razorpayOrderId) return { ok: false, message: "We couldn't find this order." };

  if (!verifyPaymentSignature(order.razorpayOrderId, paymentId, signature)) {
    console.error("[checkout] bad payment signature", orderId, paymentId);
    return {
      ok: false,
      message:
        "We couldn't verify this payment. If you were charged, your order will update automatically within a few minutes.",
    };
  }

  if (order.status === "pending") {
    try {
      const payment = await fetchRazorpayPayment(paymentId);
      const matches =
        payment.order_id === order.razorpayOrderId &&
        payment.amount === order.totalCents &&
        payment.currency === order.currency;
      if (!matches) {
        console.error("[checkout] payment does not match order", orderId, paymentId);
      } else if (payment.status === "captured") {
        await markOrderPaid(order.id, payment.id);
      }
      // "authorized": Razorpay auto-captures moments later; the webhook, or
      // the order page's `checkOrderPayment` poll, marks it paid.
    } catch (error) {
      // Signature is valid, so money moved: the webhook will settle it.
      console.error("[checkout] payment fetch failed; leaving it to the webhook", orderId, error);
    }
  }

  await removeOrderedLines(order.items);
  return { ok: true, orderId: order.id };
}

/**
 * Polled by the order page while a just-paid order is still pending. Asks
 * Razorpay directly (server to server) whether the order has a captured
 * payment matching our stored amount and currency, and records it. This
 * covers payments captured after the Checkout handler ran when the webhook
 * is late or can't reach the app (e.g. running locally). Never trusts the
 * browser: it only takes our order id, scoped to the signed-in owner.
 */
export async function checkOrderPayment(orderId: unknown): Promise<void> {
  const user = await requireUser("/account/orders");
  if (typeof orderId !== "string" || !UUID.test(orderId)) return;
  const order = await getOrderForUser(orderId, user.id);
  if (order?.status !== "pending" || !order.razorpayOrderId) return;
  try {
    await settleFromRazorpay({ ...order, razorpayOrderId: order.razorpayOrderId });
  } catch (error) {
    console.error("[checkout] payment check failed", orderId, error);
  }
}

/** Marks the order paid if Razorpay holds a matching captured payment for it. */
async function settleFromRazorpay(order: {
  id: string;
  razorpayOrderId: string;
  totalCents: number;
  currency: string;
}) {
  const payments = await fetchRazorpayOrderPayments(order.razorpayOrderId);
  const captured = payments.find(
    (p) =>
      p.status === "captured" &&
      p.order_id === order.razorpayOrderId &&
      p.amount === order.totalCents &&
      p.currency === order.currency,
  );
  if (captured) await markOrderPaid(order.id, captured.id);
}

/** Takes the purchased quantities out of the bag, keeping anything added since. */
async function removeOrderedLines(
  items: { productId: string | null; size: string | null; quantity: number }[],
) {
  const bought = new Map(
    items.flatMap((i) => (i.productId ? [[lineKey(i.productId, i.size), i.quantity] as const] : [])),
  );
  const lines = (await readCartCookie()).flatMap((l) => {
    const q = l.q - (bought.get(lineKey(l.p, l.s)) ?? 0);
    return q > 0 ? [{ ...l, q }] : [];
  });
  await writeCartCookie(lines);
}
