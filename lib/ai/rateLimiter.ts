/**
 * In-memory fixed-window rate limiter for POST /api/intent.
 *
 * Two limits apply: a per-client limit (so one student or script cannot hog the
 * key) and a global limit (a backstop, because the client IP comes from
 * proxy headers that a caller can spoof when no trusted proxy sits in front).
 *
 * State lives in process memory: on a single Docker container this is exact;
 * on serverless (Vercel) each warm instance keeps its own counters, so treat it
 * as best effort and also set a quota cap on the Gemini key in Google Cloud.
 */

export interface RateLimitConfig {
  perClientPerMinute: number;
  globalPerMinute: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds: number;
  scope?: "client" | "global";
}

const WINDOW_MS = 60_000;
const MAX_TRACKED_CLIENTS = 10_000;

function readPositiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export function getRateLimitConfig(): RateLimitConfig {
  return {
    perClientPerMinute: readPositiveInt(process.env.INTENT_RATE_LIMIT_PER_MINUTE, 20),
    globalPerMinute: readPositiveInt(process.env.INTENT_RATE_LIMIT_GLOBAL_PER_MINUTE, 300),
  };
}

interface Window {
  start: number;
  count: number;
}

export class FixedWindowRateLimiter {
  private clients = new Map<string, Window>();
  private global: Window = { start: 0, count: 0 };

  constructor(
    private readonly config: RateLimitConfig,
    private readonly now: () => number = Date.now
  ) {}

  check(clientId: string): RateLimitDecision {
    const t = this.now();

    if (t - this.global.start >= WINDOW_MS) {
      this.global = { start: t, count: 0 };
      this.prune(t);
    }

    let client = this.clients.get(clientId);
    if (!client || t - client.start >= WINDOW_MS) {
      client = { start: t, count: 0 };
      this.clients.set(clientId, client);
    }

    if (client.count >= this.config.perClientPerMinute) {
      return {
        allowed: false,
        scope: "client",
        retryAfterSeconds: Math.ceil((client.start + WINDOW_MS - t) / 1000),
      };
    }
    if (this.global.count >= this.config.globalPerMinute) {
      return {
        allowed: false,
        scope: "global",
        retryAfterSeconds: Math.ceil((this.global.start + WINDOW_MS - t) / 1000),
      };
    }

    client.count++;
    this.global.count++;
    return { allowed: true, retryAfterSeconds: 0 };
  }

  private prune(t: number) {
    for (const [id, w] of this.clients) {
      if (t - w.start >= WINDOW_MS) this.clients.delete(id);
    }
    // Hard cap so a flood of spoofed IPs cannot grow memory without bound
    if (this.clients.size > MAX_TRACKED_CLIENTS) this.clients.clear();
  }
}

export function getClientId(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const real = headers.get("x-real-ip")?.trim();
  return real ? real.slice(0, 64) : "unknown";
}
