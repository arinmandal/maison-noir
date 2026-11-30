"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Spinner } from "@/components/auth-form";

const INTERVAL_MS = 3000;
const MAX_AUTO_CHECKS = 20; // about a minute

/**
 * Shown while an order is pending. Re-renders the page every few seconds so
 * a webhook-confirmed payment appears without a manual reload; after about a
 * minute it stops and leaves a manual "Check again". Unmounts once the server
 * renders the order as paid.
 */
export function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [checks, setChecks] = useState(0);
  const auto = checks < MAX_AUTO_CHECKS;

  useEffect(() => {
    if (!auto) return;
    const timer = setTimeout(() => {
      startTransition(() => router.refresh());
      setChecks((c) => c + 1);
    }, INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [auto, checks, router]);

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
        onClick={() => startTransition(() => router.refresh())}
      >
        {pending ? "Checking…" : "Check again"}
      </button>
    </div>
  );
}
