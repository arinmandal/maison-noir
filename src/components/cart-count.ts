"use client";

import { useSyncExternalStore } from "react";
import { CART_CHANGE_EVENT, countFromCookie } from "@/lib/cart-shared";

/**
 * Units in the bag, read from the cart cookie in the browser so the header
 * stays static on prerendered routes. It renders 0 on the server and during
 * hydration, then updates. Cart actions dispatch `CART_CHANGE_EVENT`.
 */
export function useCartCount() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function subscribe(onChange: () => void) {
  window.addEventListener(CART_CHANGE_EVENT, onChange);
  // Another tab may have changed the cart.
  window.addEventListener("focus", onChange);
  return () => {
    window.removeEventListener(CART_CHANGE_EVENT, onChange);
    window.removeEventListener("focus", onChange);
  };
}

function getSnapshot() {
  return countFromCookie(document.cookie);
}

function getServerSnapshot() {
  return 0;
}

export function notifyCartChange() {
  window.dispatchEvent(new Event(CART_CHANGE_EVENT));
}
