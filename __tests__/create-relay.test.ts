import { afterEach, describe, expect, test, vi } from "vitest";

import createRelay from "../lib/modules/create-relay";

const recorder = () => {
  const log: string[] = [];
  const send = vi.fn(async (bytes: Uint8Array) => {
    log.push(`send ${[...bytes].join(" ")}`);
  });
  const wait = vi.fn(async (ms: number) => {
    log.push(`wait ${String(ms)}`);
  });
  return { log, send, wait };
};

afterEach(() => {
  vi.useRealTimers();
});

describe("createRelay", () => {
  test("should pulse: on, wait, off", async () => {
    const { log, send, wait } = recorder();
    const relay = createRelay({
      send,
      on: Uint8Array.of(1),
      off: Uint8Array.of(0),
      pulseMs: 300,
      wait,
    });
    await relay.pulse();
    expect(log).toEqual(["send 1", "wait 300", "send 0"]);
  });

  test("should send text commands as UTF-8, and nothing to switch off without an off command", async () => {
    const { log, send, wait } = recorder();
    const relay = createRelay({ send, on: "Aç", wait });
    await relay.on();
    await relay.off();
    await relay.pulse();
    expect(log).toEqual(["send 65 195 167", "send 65 195 167", "wait 1000"]);
  });

  test("should run the calls one after another in the order made, a failure stopping only its own", async () => {
    const { log, wait } = recorder();
    let calls = 0;
    const send = vi.fn(async (bytes: Uint8Array) => {
      calls += 1;
      log.push(`send ${[...bytes].join(" ")}`);
      if (calls === 1) throw new Error("port gone");
    });
    const relay = createRelay({
      send,
      on: Uint8Array.of(1),
      off: Uint8Array.of(0),
      wait,
    });
    const results = await Promise.allSettled([
      relay.pulse(),
      relay.on(),
      relay.off(),
    ]);
    expect(results.map((result) => result.status)).toEqual([
      "rejected",
      "fulfilled",
      "fulfilled",
    ]);
    expect((results[0] as PromiseRejectedResult).reason).toEqual(
      new Error("port gone")
    );
    expect(log).toEqual(["send 1", "send 1", "send 0"]);
  });

  test("should wait with setTimeout by default", async () => {
    vi.useFakeTimers();
    const { log, send } = recorder();
    const relay = createRelay({
      send,
      on: Uint8Array.of(1),
      off: Uint8Array.of(0),
      pulseMs: 500,
    });
    const pulse = relay.pulse();
    await vi.advanceTimersByTimeAsync(499);
    expect(log).toEqual(["send 1"]);
    await vi.advanceTimersByTimeAsync(1);
    await pulse;
    expect(log).toEqual(["send 1", "send 0"]);
    expect(vi.getTimerCount()).toBe(0);
  });
});
