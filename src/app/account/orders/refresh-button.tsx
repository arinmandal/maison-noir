"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Spinner } from "@/components/auth-form";
import { checkOrderPayment } from "@/app/checkout/actions";

const INTERVAL_MS = 3000;
const MAX_AUTO_CHECKS = 20; // about a minute

/**
 * Shown while a just-paid order is pending. Every few seconds it asks the
 * server to check the payment with Razorpay (`checkOrderPayment`, which
 * records a captured payment even if the webhook never arrives), then
 * re-renders the page. After about a minute it stops and leaves a manual
 * "Check again". Unmounts once the server renders the order as paid.
 */
export function RefreshButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [checks, setChecks] = useState(0);
  const auto = checks < MAX_AUTO_CHECKS;

  function check() {
    startTransition(async () => {
      try {
        await checkOrderPayment(orderId);
      } catch {
        // Offline or a server error: the page refresh below still shows the stored state.
      }
      router.refresh();
    });
  }

  useEffect(() => {
    if (!auto) return;
    const timer = setTimeout(() => {
      check();
      setChecks((c) => c + 1);
    }, INTERVAL_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `check` only closes over stable values
  }, [auto, checks]);

  if (auto) {
    return (
      <p role="status" className="flex items-center gap-3 text-body-sm text-muted">
        <Spinner />
        Checking for confirmation…
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-body-sm text-muted">
        Still waiting for Razorpay. Some payment methods take a few minutes to confirm.
      </p>
      <button
        type="button"
        className="btn btn-secondary btn-sm self-start"
        disabled={pending}
        onClick={check}
      >
        {pending ? "Checking…" : "Check again"}
      </button>
    </div>
  );
}
