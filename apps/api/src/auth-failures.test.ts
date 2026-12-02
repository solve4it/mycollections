import { describe, expect, it, vi } from "vitest";
import { type FailedRequest, FailureThrottle } from "./auth-failures.js";

/** A clock the test moves by hand. */
function clock() {
  const state = { t: 0 };
  return { state, now: () => state.t };
}

/** A sleep that never ends on its own, only when the throttle aborts it. */
function sleepUntilAborted(_ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => signal.addEventListener("abort", () => resolve(), { once: true }));
}

function fakeRequest(): FailedRequest & { warn: ReturnType<typeof vi.fn> } {
  const warn = vi.fn();
  return { method: "GET", routeOptions: { url: "/api/collections" }, log: { warn }, warn };
}

/** Lets every settled promise run its callbacks. */
async function flush() {
  for (let i = 0; i < 10; i++) await Promise.resolve();
}

describe("FailureThrottle.record (#247)", () => {
  it("lets ten failures through, then doubles the delay from 250 ms up to a 5 s ceiling", () => {
    const { now } = clock();
    const throttle = new FailureThrottle({ now });
    const delays = Array.from({ length: 25 }, () => throttle.record().delayMs);
    expect(delays).toEqual([...Array(10).fill(0), 250, 500, 1000, 2000, 4000, ...Array(10).fill(5000)]);
    expect(throttle.failures).toBe(25);
  });

  it("keeps counting through a gap just short of 15 quiet minutes", () => {
    const { state, now } = clock();
    const throttle = new FailureThrottle({ now });
    for (let i = 0; i < 11; i++) throttle.record();
    state.t += 900_000 - 1;
    expect(throttle.record()).toMatchObject({ delayMs: 500, failures: 12 });
  });

  it("starts over after 15 minutes with no failure", () => {
    const { state, now } = clock();
    const throttle = new FailureThrottle({ now });
    for (let i = 0; i < 11; i++) throttle.record();
    state.t += 900_000;
    expect(throttle.record()).toMatchObject({ delayMs: 0, failures: 1 });
    expect(throttle.failures).toBe(1);
  });

  it("asks for a warning when the threshold is crossed, then at most once a minute", () => {
    const { state, now } = clock();
    const throttle = new FailureThrottle({ now });
    const warns = Array.from({ length: 30 }, () => throttle.record().warn);
    expect(warns.indexOf(true)).toBe(10);
    expect(warns.filter(Boolean)).toHaveLength(1);
    state.t += 59_999;
    expect(throttle.record().warn).toBe(false);
    state.t += 1;
    expect(throttle.record().warn).toBe(true);
    expect(throttle.record().warn).toBe(false);
  });
});

describe("FailureThrottle.failed (#247)", () => {
  it("holds a failure past the threshold for its delay, and logs the warning with allowlisted fields", async () => {
    const sleeps: number[] = [];
    const throttle = new FailureThrottle({
      freeFailures: 1,
      sleep: async (ms) => {
        sleeps.push(ms);
      },
    });
    const request = fakeRequest();
    await throttle.failed(request);
    await throttle.failed(request);
    await throttle.failed(request);
    expect(sleeps).toEqual([250, 500]);
    expect(request.warn).toHaveBeenCalledTimes(1);
    expect(request.warn).toHaveBeenCalledWith(
      { failures: 2, delayMs: 250, method: "GET", route: "/api/collections" },
      "repeated authentication failures; delaying 401 responses",
    );
  });

  it("holds at most maxHeld replies at once and sends the rest at once", async () => {
    const throttle = new FailureThrottle({ freeFailures: 0, maxHeld: 2, sleep: sleepUntilAborted });
    const settled = [false, false, false];
    for (let i = 0; i < 3; i++) {
      void throttle.failed(fakeRequest()).then(() => {
        settled[i] = true;
      });
    }
    await flush();
    expect(settled).toEqual([false, false, true]);
    throttle.close();
  });

  it("releases every held reply on close, and holds nothing after it", async () => {
    const throttle = new FailureThrottle({ freeFailures: 0, sleep: sleepUntilAborted });
    const settled = [false, false];
    for (let i = 0; i < 2; i++) {
      void throttle.failed(fakeRequest()).then(() => {
        settled[i] = true;
      });
    }
    await flush();
    expect(settled).toEqual([false, false]);
    throttle.close();
    await flush();
    expect(settled).toEqual([true, true]);
    let after = false;
    void throttle.failed(fakeRequest()).then(() => {
      after = true;
    });
    await flush();
    expect(after).toBe(true);
  });

  it("frees a held slot once its reply goes out", async () => {
    const releases: (() => void)[] = [];
    const throttle = new FailureThrottle({
      freeFailures: 0,
      maxHeld: 1,
      sleep: () => new Promise<void>((resolve) => releases.push(resolve)),
    });
    const first = throttle.failed(fakeRequest());
    await flush();
    expect(releases).toHaveLength(1);
    releases[0]?.();
    await first;
    void throttle.failed(fakeRequest());
    await flush();
    expect(releases).toHaveLength(2);
    throttle.close();
  });

  it("waits for real with the default sleep, and close cuts the wait short", async () => {
    const throttle = new FailureThrottle({ freeFailures: 0, baseDelayMs: 60_000 });
    let settled = false;
    const held = throttle.failed(fakeRequest()).then(() => {
      settled = true;
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(settled).toBe(false);
    throttle.close();
    await held;
    expect(settled).toBe(true);
  });
});
