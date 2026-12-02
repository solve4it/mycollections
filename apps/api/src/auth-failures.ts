/**
 * Skeleton for the authentication-failure throttle (#247): the shape the tests pin,
 * with no behavior yet.
 */

export interface FailedRequest {
  method: string;
  routeOptions: { url?: string };
  log: { warn: (fields: Record<string, unknown>, message: string) => void };
}

export interface FailureThrottleOptions {
  freeFailures?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  quietResetMs?: number;
  warnEveryMs?: number;
  maxHeld?: number;
  now?: () => number;
  sleep?: (ms: number, signal: AbortSignal) => Promise<void>;
}

export class FailureThrottle {
  constructor(_options: FailureThrottleOptions = {}) {}

  get failures(): number {
    return 0;
  }

  record(): { delayMs: number; warn: boolean; failures: number } {
    return { delayMs: 0, warn: false, failures: 0 };
  }

  async failed(_request: FailedRequest): Promise<void> {}

  close(): void {}
}
