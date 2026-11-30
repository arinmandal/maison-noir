import {
  findOrderByRazorpayId,
  isWebhookEventProcessed,
  markOrderPaid,
  recordPaymentError,
  recordWebhookEvent,
} from "@/lib/orders";
import { verifyWebhookSignature } from "@/lib/razorpay";

/**
 * Razorpay webhooks. Subscribe to exactly two events in the Dashboard:
 *
 * - `order.paid`: the order's payment was captured. The only event that
 *   moves an order to paid here (with auto-capture it also covers payments
 *   that were still `authorized` when the Checkout handler ran).
 * - `payment.failed`: records the failure reason; the order stays payable.
 *
 * Delivery is at-least-once and unordered, so:
 * 1. The signature is checked over the raw body, before anything is parsed.
 * 2. `x-razorpay-event-id` already in `webhook_events` → 200, no work.
 * 3. `markOrderPaid` only moves a *pending* order, so a duplicate (or the
 *    Checkout handler having confirmed first) is a no-op, and a late
 *    `payment.failed` can't touch a paid order.
 * 4. The event id is stored only after processing succeeds; any error → 500
 *    and Razorpay retries (with backoff, for up to 24h).
 *
 * Browser redirects never reach this code: payment state changes only on a
 * signed event (or the server-verified Checkout handler in `checkout/actions.ts`).
 * Razorpay times out after 5s: this does at most a few small queries.
 */

type PaymentEntity = {
  id?: unknown;
  order_id?: unknown;
  amount?: unknown;
  currency?: unknown;
  status?: unknown;
  error_description?: unknown;
};

type OrderEntity = { id?: unknown; status?: unknown };

type WebhookBody = {
  event?: unknown;
  payload?: { payment?: { entity?: PaymentEntity }; order?: { entity?: OrderEntity } };
};

export async function POST(request: Request) {
  const raw = await request.text();

  let verified: boolean;
  try {
    verified = verifyWebhookSignature(raw, request.headers.get("x-razorpay-signature"));
  } catch (error) {
    // RAZORPAY_WEBHOOK_SECRET missing: fail loudly so Razorpay retries once it's configured.
    console.error("[razorpay webhook] cannot verify signature", error);
    return new Response("Webhook not configured", { status: 500 });
  }
  if (!verified) return new Response("Invalid signature", { status: 400 });

  const eventId = request.headers.get("x-razorpay-event-id");
  if (!eventId || eventId.length > 100) {
    return new Response("Missing event id", { status: 400 });
  }
  if (await isWebhookEventProcessed(eventId)) return new Response("Duplicate", { status: 200 });

  let body: WebhookBody;
  try {
    body = JSON.parse(raw) as WebhookBody;
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }
  const event = typeof body.event === "string" ? body.event : "unknown";

  try {
    if (event === "order.paid") {
      await handleOrderPaid(eventId, body.payload?.payment?.entity, body.payload?.order?.entity);
    } else if (event === "payment.failed") {
      await handlePaymentFailed(body.payload?.payment?.entity);
    }
    // Any other event: not subscribed by this flow; acknowledged and ignored.
    await recordWebhookEvent(eventId, event);
  } catch (error) {
    console.error("[razorpay webhook] processing failed", eventId, event, error);
    return new Response("Error", { status: 500 });
  }
  return new Response("OK", { status: 200 });
}

async function handleOrderPaid(
  eventId: string,
  payment: PaymentEntity | undefined,
  rzpOrder: OrderEntity | undefined,
) {
  if (typeof payment?.order_id !== "string" || typeof payment.id !== "string") {
    console.error("[razorpay webhook] order.paid without a payment entity", eventId);
    return;
  }
  // The event must describe one captured payment for one paid Razorpay order.
  if (payment.status !== "captured" || rzpOrder?.id !== payment.order_id || rzpOrder.status !== "paid") {
    console.error("[razorpay webhook] order.paid is not a captured payment", eventId, payment.id);
    return;
  }

  const order = await findOrderByRazorpayId(payment.order_id);
  if (!order) {
    // Not one of ours (or from a checkout that failed after Razorpay accepted it): manual review.
    console.error("[razorpay webhook] payment for unknown order", eventId, payment.order_id, payment.id);
    return;
  }
  // Compared with OUR stored total and currency, never the event's own order amount.
  if (payment.amount !== order.totalCents || payment.currency !== order.currency) {
    console.error("[razorpay webhook] amount/currency mismatch", eventId, order.id, payment.id);
    await recordPaymentError(payment.order_id, "Payment amount did not match the order.");
    return;
  }
  await markOrderPaid(order.id, payment.id);
}

async function handlePaymentFailed(payment: PaymentEntity | undefined) {
  if (typeof payment?.order_id !== "string") return;
  // Not cancelled: the customer can retry on the same Razorpay order. Only
  // touches pending orders, so a late or out-of-order failure can't undo a payment.
  const reason =
    typeof payment.error_description === "string" && payment.error_description
      ? payment.error_description
      : "Payment failed.";
  await recordPaymentError(payment.order_id, reason);
}
