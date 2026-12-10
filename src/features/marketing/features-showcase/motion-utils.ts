"use client";

import { useEffect, useState, type RefObject } from "react";

export const LUXURY_EASE = [0.22, 1, 0.36, 1] as const;

export const CARD_SPRING = {
  type: "spring" as const,
  stiffness: 220,
  damping: 26,
  mass: 0.85,
};

/**
 * Safely observes element intersection without failing in SSR or jsdom tests
 * lacking `IntersectionObserver`. Allows ambient product demos to pause smoothly
 * whenever scrolled outside the active viewport.
 */
export function useViewportVisibility(ref: RefObject<HTMLElement | null>): boolean {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return visible;
}

/**
 * Latching one-time scroll-reveal hook guarded for SSR and jsdom tests without `IntersectionObserver`.
 */
export function useRevealedInViewport(ref: RefObject<HTMLElement | null>): boolean {
  const [revealed, setRevealed] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return revealed;
}
