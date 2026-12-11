const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 12;

const requestLogByUser = new Map<string, number[]>();

export function checkAndConsumeAiGenerationQuota(
  userId: string,
  nowMs = Date.now(),
  limit = MAX_REQUESTS_PER_WINDOW,
): { allowed: true; remaining: number } | { allowed: false; retryAfterSec: number } {
  const cutoff = nowMs - WINDOW_MS;
  const recent = (requestLogByUser.get(userId) ?? []).filter((ts) => ts > cutoff);

  if (recent.length >= limit) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + WINDOW_MS - nowMs) / 1000));
    requestLogByUser.set(userId, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(nowMs);
  requestLogByUser.set(userId, recent);
  return { allowed: true, remaining: Math.max(0, limit - recent.length) };
}

export function resetAiQuotaForTests(): void {
  requestLogByUser.clear();
}
