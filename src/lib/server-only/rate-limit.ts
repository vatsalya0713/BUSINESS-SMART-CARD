import "server-only";

export type RateLimitScope = "local-process" | "distributed";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  /** Distinguishes single-worker in-memory limiting from distributed Redis/Upstash protection. */
  scope: RateLimitScope;
}

export interface RateLimitProvider {
  readonly scope: RateLimitScope;
  check(key: string, maxRequests: number, windowMs: number): RateLimitResult | Promise<RateLimitResult>;
  reset?(key?: string): void | Promise<void>;
}

interface WindowEntry {
  timestamps: number[];
}

/**
 * Single-process sliding-window rate limiter intended strictly for local development
 * and single-instance smoke tests. Do NOT treat as globally distributed across
 * serverless workers without configuring a distributed provider (e.g. Redis/Upstash).
 */
export class LocalMemoryRateLimitProvider implements RateLimitProvider {
  readonly scope: RateLimitScope = "local-process";
  private readonly buckets = new Map<string, WindowEntry>();

  check(key: string, maxRequests = 15, windowMs = 60_000): RateLimitResult {
    const now = Date.now();
    const cutoff = now - windowMs;
    const entry = this.buckets.get(key) ?? { timestamps: [] };
    const recent = entry.timestamps.filter((ts) => ts > cutoff);

    if (recent.length >= maxRequests) {
      const oldest = recent[0] ?? now;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      this.buckets.set(key, { timestamps: recent });
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
        scope: this.scope,
      };
    }

    recent.push(now);
    this.buckets.set(key, { timestamps: recent });
    if (this.buckets.size > 5000) {
      const firstKey = this.buckets.keys().next().value;
      if (firstKey) this.buckets.delete(firstKey);
    }

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - recent.length),
      retryAfterSeconds: 0,
      scope: this.scope,
    };
  }

  reset(key?: string): void {
    if (key) {
      this.buckets.delete(key);
    } else {
      this.buckets.clear();
    }
  }
}

const defaultLocalProvider = new LocalMemoryRateLimitProvider();
let activeProvider: RateLimitProvider = defaultLocalProvider;

export function setRateLimitProvider(provider: RateLimitProvider): void {
  activeProvider = provider;
}

export function getRateLimitProvider(): RateLimitProvider {
  return activeProvider;
}

export function resetRateLimitProvider(): void {
  defaultLocalProvider.reset();
  activeProvider = defaultLocalProvider;
}

/**
 * Synchronous sliding-window check backed by the configured local provider when synchronous,
 * or async helper `checkRateLimitAsync` for distributed providers.
 */
export function checkRateLimit(
  key: string,
  maxRequests = 15,
  windowMs = 60_000,
): RateLimitResult {
  const res = activeProvider.check(key, maxRequests, windowMs);
  if (res instanceof Promise) {
    // Synchronous fallback only if an async provider was registered without awaiting `checkRateLimitAsync`
    return defaultLocalProvider.check(key, maxRequests, windowMs);
  }
  return res;
}

export async function checkRateLimitAsync(
  key: string,
  maxRequests = 15,
  windowMs = 60_000,
): Promise<RateLimitResult> {
  return await activeProvider.check(key, maxRequests, windowMs);
}
