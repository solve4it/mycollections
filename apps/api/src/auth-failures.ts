/**
 * The authentication-failure throttle (#247): backpressure on repeated 401s, and a
 * signal in the log that they are happening.
 *
 * It is not brute-force protection. A correct token or pairing code never reaches it,
 * so a client that gives up on a slow reply loses nothing but that reply. What makes
 * guessing hopeless is the secrets themselves: the generated device token and the
 * pairing code are 256 bits each (device-token.ts, pairing.ts), while an `API_TOKEN`
 * the operator sets is only as strong as they make it (startup warns under 32
 * characters, config.ts). What this adds is that a stuck client or a guessing loop can no longer
 * spin at full speed, and that someone reading the log is told it is happening.
 *
 * One counter per app: on a loopback API every client shares an address, so an
 * address-keyed counter would be one bucket anyway. It never sends 429 or Retry-After —
 * the web client recovers (re-pairs) only on a 401 — so a held reply is the same
 * `401 {"error":"Unauthorized"}`, only later.
 */

/** The parts of a Fastify request the throttle reads. Never headers, url or body. */
export interface FailedRequest {
  method: string;
  routeOptions: { url?: string };
  log: { warn: (fields: Record<string, unknown>, message: string) => void };
}

export interface FailureThrottleOptions {
  /** Failures answered at once before any delay: typos, a stale tab's bounce to /setup. */
  freeFailures?: number;
  /** The first delay, doubled on every further failure. */
  baseDelayMs?: number;
  /** The ceiling on one delay. */
  maxDelayMs?: number;
  /** A gap this long with no failure starts the count over. */
  quietResetMs?: number;
  /** At most one warn line per this many milliseconds while failures keep coming. */
  warnEveryMs?: number;
  /** Replies held at once; past this a 401 goes out at once, so sockets cannot pile up. */
  maxHeld?: number;
  now?: () => number;
  /** Must resolve when `signal` aborts, which is how `close()` releases held replies. */
  sleep?: (ms: number, signal: AbortSignal) => Promise<void>;
}

export const AUTH_FAILURE_WARNING = "repeated authentication failures; delaying 401 responses";

/** A timer that never keeps the process alive, cut short by `signal`. */
function sleepUnlessAborted(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    timer.unref();
    signal.addEventListener("abort", done, { once: true });
  });
}

export class FailureThrottle {
  readonly #freeFailures: number;
  readonly #baseDelayMs: number;
  readonly #maxDelayMs: number;
  readonly #quietResetMs: number;
  readonly #warnEveryMs: number;
  readonly #maxHeld: number;
  readonly #now: () => number;
  readonly #sleep: (ms: number, signal: AbortSignal) => Promise<void>;
  readonly #abort = new AbortController();
  #failures = 0;
  #lastFailureAt = 0;
  #lastWarnAt: number | undefined;
  #held = 0;

  constructor(options: FailureThrottleOptions = {}) {
    this.#freeFailures = options.freeFailures ?? 10;
    this.#baseDelayMs = options.baseDelayMs ?? 250;
    this.#maxDelayMs = options.maxDelayMs ?? 5000;
    this.#quietResetMs = options.quietResetMs ?? 15 * 60 * 1000;
    this.#warnEveryMs = options.warnEveryMs ?? 60 * 1000;
    this.#maxHeld = options.maxHeld ?? 32;
    this.#now = options.now ?? Date.now;
    this.#sleep = options.sleep ?? sleepUnlessAborted;
  }

  /** Failures counted since the last quiet reset. */
  get failures(): number {
    return this.#failures;
  }

  /**
   * Counts one failure and says how long to hold its reply and whether to warn. Reads
   * the clock only; the reset is checked lazily here, so there is no timer to clean up.
   */
  record(): { delayMs: number; warn: boolean; failures: number } {
    const now = this.#now();
    if (this.#failures > 0 && now - this.#lastFailureAt >= this.#quietResetMs) {
      this.#failures = 0;
      this.#lastWarnAt = undefined;
    }
    this.#failures += 1;
    this.#lastFailureAt = now;

    const over = this.#failures - this.#freeFailures;
    if (over <= 0) return { delayMs: 0, warn: false, failures: this.#failures };
    // The exponent is capped, so a long run never computes Infinity.
    const delayMs = Math.min(this.#baseDelayMs * 2 ** Math.min(over - 1, 30), this.#maxDelayMs);
    const warn = this.#lastWarnAt === undefined || now - this.#lastWarnAt >= this.#warnEveryMs;
    if (warn) this.#lastWarnAt = now;
    return { delayMs, warn, failures: this.#failures };
  }

  /** Counts a failed request, warns when due, and holds its reply for the delay. */
  async failed(request: FailedRequest): Promise<void> {
    const { delayMs, warn, failures } = this.record();
    if (warn) {
      // An allowlist built field by field: never headers, the url (query strings carry
      // collection data, #41) or the body, which is where the credential would be.
      request.log.warn(
        { failures, delayMs, method: request.method, route: request.routeOptions.url },
        AUTH_FAILURE_WARNING,
      );
    }
    if (delayMs === 0 || this.#abort.signal.aborted || this.#held >= this.#maxHeld) return;
    this.#held += 1;
    try {
      await this.#sleep(delayMs, this.#abort.signal);
    } finally {
      this.#held -= 1;
    }
  }

  /** Sends every held reply now and holds none after; the app's onClose calls it. */
  close(): void {
    this.#abort.abort();
  }
}
