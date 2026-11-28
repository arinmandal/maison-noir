"use client";

import Form from "next/form";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { MAX_QUERY_LENGTH } from "@/lib/catalog";

/** Delay between the last keystroke and a live results update. */
const LIVE_DELAY_MS = 300;

function searchHref(query: string) {
  const q = query.trim();
  return q ? `/search?q=${encodeURIComponent(q)}` : "/search";
}

/**
 * Search field that submits to `/search?q=`. With `live`, results update as
 * the visitor types (replacing history, so Back leaves the search page).
 */
export function SearchForm({
  query = "",
  live = false,
  autoFocus = false,
  onSubmit,
}: {
  /** The query the page is currently showing. */
  query?: string;
  live?: boolean;
  autoFocus?: boolean;
  onSubmit?: () => void;
}) {
  const router = useRouter();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [value, setValue] = useState(query);
  const [shownQuery, setShownQuery] = useState(query);
  const [pending, startTransition] = useTransition();

  // A navigation from elsewhere (e.g. the header) changed the query: show it.
  if (query !== shownQuery) {
    setShownQuery(query);
    if (query !== value.trim()) setValue(query);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  function update(next: string) {
    setValue(next);
    if (!live) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (next.trim() === query) return;
      startTransition(() => router.replace(searchHref(next), { scroll: false }));
    }, LIVE_DELAY_MS);
  }

  return (
    <Form
      action="/search"
      role="search"
      onSubmit={(e) => {
        clearTimeout(timer.current);
        if (!value.trim()) {
          e.preventDefault();
          inputRef.current?.focus();
          return;
        }
        onSubmit?.();
      }}
      className="flex h-14 items-center gap-3 border-b border-ink lg:h-16"
    >
      <label htmlFor={id} className="sr-only">
        Search the collection
      </label>
      <SearchIcon className={`shrink-0 transition-opacity ${pending ? "opacity-40" : ""}`} />
      <input
        ref={inputRef}
        id={id}
        name="q"
        type="search"
        value={value}
        onChange={(e) => update(e.target.value)}
        maxLength={MAX_QUERY_LENGTH}
        placeholder="Search bags, shoes, colours…"
        autoComplete="off"
        enterKeyHint="search"
        autoFocus={autoFocus}
        className="min-w-0 flex-1 bg-transparent text-heading-2 outline-none placeholder:text-subtle [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          className="btn-icon -mr-2.5 shrink-0"
          aria-label="Clear search"
          onClick={() => {
            update("");
            inputRef.current?.focus();
          }}
        >
          <CloseIcon />
        </button>
      )}
      <span className="sr-only" aria-live="polite">
        {pending ? "Searching" : ""}
      </span>
    </Form>
  );
}
