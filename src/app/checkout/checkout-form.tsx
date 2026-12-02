"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { useId, useRef, useState, useTransition, type ReactNode } from "react";

import { Field, Spinner } from "@/components/auth-form";
import { notifyCartChange } from "@/components/cart-count";
import { bagSignature, type Cart, type CartLine } from "@/lib/cart-shared";
import { formatPrice } from "@/lib/catalog";
import {
  ADDRESS_LABELS,
  parseAddress,
  type AddressErrors,
  type ShippingAddress,
} from "@/lib/orders-shared";

import { CLIENT_SERVICES } from "../account/account-ui";
import { confirmPayment, startCheckout, type CheckoutSession } from "./actions";

const money = (cents: number) => formatPrice(cents / 100);

/** Brand ink (`--color-ink`), for the Razorpay modal's accent. */
const THEME_COLOR = "#161412";

type RazorpaySuccess = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};
type RazorpayFailure = { error?: { description?: string } };
type RazorpayInstance = {
  open(): void;
  on(event: "payment.failed", cb: (response: RazorpayFailure) => void): void;
};
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

/**
 * Where the customer is in the payment flow. Only `confirming` follows a
 * successful payment, and even then the server decides whether it is paid
 * (signature + Razorpay API); this component never marks anything paid.
 */
type Status =
  | { kind: "idle" }
  | { kind: "preparing" }
  | { kind: "awaiting" }
  | { kind: "confirming" }
  | { kind: "cancelled" }
  | { kind: "declined"; reason: string }
  | { kind: "changed"; message: string }
  | { kind: "error"; title: string; message: string; contact?: boolean };

const FIELDS: {
  name: keyof ShippingAddress;
  autoComplete: string;
  type?: string;
  inputMode?: "tel" | "numeric";
  optional?: boolean;
  wide?: boolean;
}[] = [
  { name: "name", autoComplete: "shipping name", wide: true },
  { name: "phone", autoComplete: "shipping tel", type: "tel", inputMode: "tel", wide: true },
  { name: "line1", autoComplete: "shipping address-line1", wide: true },
  { name: "line2", autoComplete: "shipping address-line2", optional: true, wide: true },
  { name: "city", autoComplete: "shipping address-level2" },
  { name: "state", autoComplete: "shipping address-level1" },
  { name: "postalCode", autoComplete: "shipping postal-code", inputMode: "numeric" },
];

/**
 * Shipping form, order summary and Razorpay Standard Checkout. Validation
 * here is for instant feedback only: `startCheckout` re-validates the
 * address, the bag and the total on the server. The subtotal and bag
 * signature sent along only detect a change since this page rendered; they
 * are never charged.
 */
export function CheckoutForm({
  cart,
  customerName,
  customerEmail,
}: {
  cart: Cart;
  customerName: string;
  customerEmail: string;
}) {
  const router = useRouter();
  const id = useId();
  const [values, setValues] = useState<ShippingAddress>({
    name: customerName,
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
  });
  const [errors, setErrors] = useState<AddressErrors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [script, setScript] = useState<"loading" | "ready" | "failed">("loading");
  const [, startTransition] = useTransition();
  // The modal stays open after a failed attempt (Razorpay offers a retry),
  // so remember the decline to show when it's finally closed.
  const lastDecline = useRef<string | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  const busy = status.kind === "preparing" || status.kind === "awaiting" || status.kind === "confirming";
  const locked = busy || script !== "ready";

  function show(next: Status) {
    setStatus(next);
    // Bring the message into view (it sits under the summary on small screens).
    requestAnimationFrame(() => statusRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }

  function openRazorpay(session: CheckoutSession) {
    if (!window.Razorpay) {
      setScript("failed");
      setStatus({ kind: "idle" });
      return;
    }
    lastDecline.current = null;
    const rzp = new window.Razorpay({
      key: session.keyId,
      order_id: session.razorpayOrderId,
      amount: session.amount,
      currency: session.currency,
      name: "Maison Noir",
      description: `Order ${session.orderId.slice(0, 8).toUpperCase()}`,
      prefill: session.prefill,
      theme: { color: THEME_COLOR },
      retry: { enabled: true },
      handler: (response: RazorpaySuccess) => {
        setStatus({ kind: "confirming" });
        startTransition(async () => {
          // `ok` means the signature checked out; the order page shows whether
          // the server has marked it paid yet. Stay "confirming" while it loads.
          let message: string;
          try {
            const result = await confirmPayment(session.orderId, response);
            if (result.ok) {
              notifyCartChange(); // the action removed the purchased lines from the bag
              router.replace(`/account/orders/${result.orderId}?confirming=1`);
              return;
            }
            message = result.message;
          } catch {
            message =
              "We lost the connection while confirming. If you were charged, your order will update automatically within a few minutes.";
          }
          show({ kind: "error", title: "We couldn't confirm your payment", message, contact: true });
        });
      },
      modal: {
        ondismiss: () => {
          show(
            lastDecline.current
              ? { kind: "declined", reason: lastDecline.current }
              : { kind: "cancelled" },
          );
        },
      },
    });
    rzp.on("payment.failed", (response) => {
      // Informational only: the server learns about failures from the webhook.
      lastDecline.current = response.error?.description || "The payment was declined.";
    });
    setStatus({ kind: "awaiting" });
    rzp.open();
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (locked) return;

    const parsed = parseAddress(values);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      setStatus({ kind: "idle" });
      const first = FIELDS.find((f) => parsed.errors[f.name]);
      if (first) document.getElementById(`${id}-${first.name}`)?.focus();
      return;
    }
    setErrors({});
    setStatus({ kind: "preparing" });

    startTransition(async () => {
      let result;
      try {
        result = await startCheckout(parsed.address, cart.subtotalCents, bagSignature(cart.lines));
      } catch {
        show({
          kind: "error",
          title: "Connection problem",
          message: "We couldn't reach the Maison. Check your connection and try again.",
        });
        return;
      }
      if (result.ok) {
        openRazorpay(result.session);
      } else if (result.kind === "paid") {
        // This bag was already paid for: show that order rather than charge again.
        setStatus({ kind: "confirming" });
        notifyCartChange();
        router.replace(`/account/orders/${result.orderId}?confirming=1`);
      } else if (result.kind === "address") {
        setErrors(result.errors);
        setStatus({ kind: "idle" });
      } else if (result.kind === "changed") {
        show({ kind: "changed", message: result.message });
        // Re-render with the live bag so the summary shows what changed.
        router.refresh();
      } else {
        show({ kind: "error", title: "Payment couldn't start", message: result.message });
      }
    });
  }

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onReady={() => setScript("ready")}
        onError={() => setScript("failed")}
      />

      <form
        onSubmit={onSubmit}
        noValidate
        aria-busy={busy}
        className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-16"
      >
        <div className="flex flex-col gap-8 border-t border-line pt-8 lg:col-span-7">
          <section aria-labelledby="contact-heading" className="flex flex-col gap-3">
            <h2 id="contact-heading" className="text-title">
              Contact
            </h2>
            <p className="text-body-sm text-muted">
              Signed in as <span className="break-all text-ink">{customerEmail}</span>. This email
              is shared with Razorpay for your payment receipt.
            </p>
          </section>

          <fieldset disabled={busy} className="flex min-w-0 flex-col gap-6">
            <legend className="text-title mb-6">Shipping address</legend>
            <div className="grid gap-6 sm:grid-cols-2">
              {FIELDS.map((f) => (
                <div key={f.name} className={f.wide ? "sm:col-span-2" : undefined}>
                  <Field
                    id={`${id}-${f.name}`}
                    name={f.name}
                    label={f.optional ? `${ADDRESS_LABELS[f.name]} (optional)` : ADDRESS_LABELS[f.name]}
                    type={f.type ?? "text"}
                    inputMode={f.inputMode}
                    autoComplete={f.autoComplete}
                    required={!f.optional}
                    value={values[f.name]}
                    error={errors[f.name]}
                    onChange={(e) => {
                      const value = e.target.value;
                      setValues((v) => ({ ...v, [f.name]: value }));
                      if (errors[f.name]) setErrors((er) => ({ ...er, [f.name]: undefined }));
                    }}
                  />
                </div>
              ))}
            </div>
          </fieldset>
        </div>

        <aside aria-labelledby="checkout-summary" className="lg:col-span-5">
          <div className="flex flex-col gap-5 bg-canvas p-6 lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="checkout-summary" className="text-title">
                Order summary
              </h2>
              {!busy && (
                <Link href="/cart" className="link-muted text-body-sm">
                  Edit bag
                </Link>
              )}
            </div>

            <ul className="flex flex-col divide-y divide-line border-y border-line" aria-label="Items">
              {cart.lines.map((line) => (
                <SummaryLine key={line.key} line={line} />
              ))}
            </ul>

            <dl className="flex flex-col gap-3 text-body-sm">
              <div className="flex justify-between">
                <dt className="text-muted">
                  Subtotal ({cart.itemCount} {cart.itemCount === 1 ? "item" : "items"})
                </dt>
                <dd className="tabular-nums">{money(cart.subtotalCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Shipping</dt>
                <dd>Complimentary</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-line pt-4">
                <dt className="text-body">Total</dt>
                <dd className="text-title tabular-nums">{money(cart.subtotalCents)}</dd>
              </div>
            </dl>

            <div ref={statusRef} aria-live="polite" className="empty:hidden">
              <StatusMessage status={status} />
              {script === "failed" && (
                <Notice tone="danger" title="The payment window couldn't load">
                  <p>Check your connection or allow checkout.razorpay.com in your content blocker.</p>
                  <button type="button" className="link self-start" onClick={() => window.location.reload()}>
                    Reload the page
                  </button>
                </Notice>
              )}
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={locked}>
              {(busy || script === "loading") && <Spinner />}
              {buttonLabel(status, script, money(cart.subtotalCents))}
            </button>

            <p className="text-caption text-muted">
              Payments are processed securely by Razorpay. Card details never reach our servers, and
              your order is confirmed only once Razorpay confirms the payment.
            </p>
          </div>
        </aside>
      </form>
    </>
  );
}

function buttonLabel(status: Status, script: "loading" | "ready" | "failed", total: string) {
  if (status.kind === "preparing") return "Preparing secure payment…";
  if (status.kind === "awaiting") return "Complete payment in the Razorpay window";
  if (status.kind === "confirming") return "Confirming payment…";
  if (script === "loading") return "Loading secure payment…";
  if (status.kind === "cancelled" || status.kind === "declined" || status.kind === "error") {
    return `Try again · Pay ${total}`;
  }
  return `Pay ${total}`;
}

function SummaryLine({ line }: { line: CartLine }) {
  return (
    <li className="flex gap-4 py-4">
      <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden bg-paper">
        {line.image && (
          <Image src={line.image.src} alt="" fill sizes="4rem" className="object-cover" />
        )}
        <span
          aria-hidden="true"
          className="absolute right-0 top-0 flex size-5 items-center justify-center bg-ink text-caption text-paper tabular-nums"
        >
          {line.quantity}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <p className="text-body-sm">{line.name}</p>
          <p className="text-body-sm tabular-nums">{money(line.lineTotalCents)}</p>
        </div>
        <p className="text-caption text-muted">
          {line.color}
          {line.size && ` · Size ${line.size}`}
        </p>
        <p className="text-caption text-muted tabular-nums">
          Qty {line.quantity}
          {line.quantity > 1 && ` × ${money(line.unitPriceCents)}`}
        </p>
      </div>
    </li>
  );
}

function StatusMessage({ status }: { status: Status }) {
  switch (status.kind) {
    case "awaiting":
      return (
        <Notice tone="neutral" title="Payment window open">
          <p>Finish paying in the Razorpay window. Keep this page open until you&apos;re redirected.</p>
        </Notice>
      );
    case "confirming":
      return (
        <Notice tone="neutral" title="Confirming your payment">
          <p>This takes a moment. Please don&apos;t close or refresh this page.</p>
        </Notice>
      );
    case "cancelled":
      return (
        <Notice tone="neutral" title="Payment not completed">
          <p>
            You closed the payment window, so you haven&apos;t been charged. Your bag and address are
            saved; pay whenever you&apos;re ready.
          </p>
        </Notice>
      );
    case "declined":
      return (
        <Notice tone="danger" title="Payment declined">
          <p>{status.reason}</p>
          <p>You haven&apos;t been charged. Try again with another card or payment method.</p>
        </Notice>
      );
    case "changed":
      return (
        <Notice tone="danger" title="Your bag has changed">
          <p>{status.message}</p>
          <Link href="/cart" className="link self-start">
            Review your bag
          </Link>
        </Notice>
      );
    case "error":
      return (
        <Notice tone="danger" title={status.title}>
          <p>{status.message}</p>
          {status.contact && (
            <p>
              Questions? Call Client Services on{" "}
              <a href={CLIENT_SERVICES.href} className="link whitespace-nowrap">
                {CLIENT_SERVICES.label}
              </a>
              , or see{" "}
              <Link href="/account/orders" className="link">
                your orders
              </Link>
              .
            </p>
          )}
        </Notice>
      );
    default:
      return null;
  }
}

function Notice({
  tone,
  title,
  children,
}: {
  tone: "neutral" | "danger";
  title: string;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex flex-col gap-2 border bg-paper px-4 py-3 text-body-sm ${
        tone === "danger" ? "border-danger" : "border-line-strong"
      }`}
    >
      <p className={`eyebrow ${tone === "danger" ? "text-danger" : "text-ink"}`}>{title}</p>
      <div className="flex flex-col gap-2 text-muted">{children}</div>
    </div>
  );
}
