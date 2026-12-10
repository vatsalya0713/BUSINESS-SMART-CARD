"use client";

import { useSyncExternalStore } from "react";

import { publicCardUrl } from "@/config/site";

const subscribeNoop = () => () => {};
const getServerOriginSnapshot = (): string | undefined => undefined;

/**
 * Returns the active browser HTTP(S) origin when executing in the client.
 */
export function getBrowserOrigin(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const origin = window.location?.origin;
  if (!origin || !/^https?:\/\//i.test(origin)) return undefined;
  return origin.replace(/\/+$/, "");
}

/**
 * Computes the public card URL using the current browser origin when available,
 * falling back cleanly to `siteConfig.url` during SSR.
 */
export function getRuntimePublicCardUrl(slug: string): string {
  return publicCardUrl(slug, getBrowserOrigin());
}

/**
 * Hydration-safe hook that resolves `publicCardUrl(slug)` on SSR and switches
 * to the live `window.location.origin` on the client without effect-triggered re-renders.
 */
export function usePublicCardUrl(slug: string): string {
  const browserOrigin = useSyncExternalStore(
    subscribeNoop,
    getBrowserOrigin,
    getServerOriginSnapshot,
  );
  return publicCardUrl(slug, browserOrigin);
}

/**
 * Detects loopback origins (`localhost`, `127.0.0.1`, `[::1]`, `0.0.0.0`)
 * that are unreachable from external phones or WhatsApp recipients.
 */
export function isLocalhostUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]" || host === "0.0.0.0";
  } catch {
    return false;
  }
}
