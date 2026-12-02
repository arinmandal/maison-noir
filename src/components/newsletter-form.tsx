"use client";

import { useState } from "react";

/**
 * Newsletter sign-up. There is no mailing list behind it yet, so submitting
 * says so instead of pretending to subscribe (or reloading the page).
 */
export function NewsletterForm() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <form
      className="flex max-w-narrow flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
      }}
    >
      <h2 className="eyebrow">Newsletter</h2>
      <p className="text-body-sm text-muted">
        Be the first to hear about new collections, private sales and stories from the atelier.
      </p>
      <div className="flex border-b border-ink">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          required
          placeholder="Email address"
          autoComplete="email"
          className="min-w-0 flex-1 bg-transparent py-3 text-body-sm outline-none placeholder:text-subtle"
        />
        <button type="submit" className="eyebrow link-reveal self-center">
          Subscribe
        </button>
      </div>
      <p role="status" className="text-caption text-muted empty:hidden">
        {submitted ? "Newsletter sign-up isn't open yet: your email was not saved." : ""}
      </p>
    </form>
  );
}
