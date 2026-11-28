"use client";

import { useActionState } from "react";
import { refreshCatalog, type AdminActionState } from "./actions";

export function RefreshCatalogForm() {
  const [state, action, pending] = useActionState<AdminActionState>(refreshCatalog, null);

  return (
    <form action={action} className="flex flex-wrap items-center gap-4">
      <button type="submit" className="btn btn-secondary btn-sm" disabled={pending}>
        {pending ? "Refreshing…" : "Refresh catalog cache"}
      </button>
      <p aria-live="polite" className="text-body-sm text-success">
        {state?.message}
      </p>
    </form>
  );
}
