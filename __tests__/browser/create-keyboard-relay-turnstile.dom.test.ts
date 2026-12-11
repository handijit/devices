import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import createKeyboardRelayTurnstile from "../../lib/browser/create-keyboard-relay-turnstile";
import DeviceError from "../../lib/core/DeviceError";
import type { Relay } from "../../lib/index";
import { mount, type } from "../support/keyboard";

const relayOf = (): Relay & { pulses: number } => {
  const relay = {
    pulses: 0,
    pulse: async () => {
      relay.pulses += 1;
    },
    on: async () => {},
    off: async () => {},
  };
  return relay;
};

let clock = 0;
const now = (): number => clock;

beforeEach(() => {
  vi.useFakeTimers();
  clock = 10_000;
});

afterEach(() => {
  document.body.replaceChildren();
});

describe("createKeyboardRelayTurnstile", () => {
  test("should resolve a waiting read with the card the reader typed", async () => {
    const gate = createKeyboardRelayTurnstile({ relay: relayOf(), now });
    const read = gate.waitForRead();
    type(mount("div"), "00123456");
    await expect(read).resolves.toEqual({
      kind: "card",
      code: "00123456",
      at: 10_000,
      direction: null,
    });
    gate.close();
  });

  test("should give waiting reads in order, with the kind and way configured", async () => {
    const gate = createKeyboardRelayTurnstile({
      relay: relayOf(),
      kind: "fingerprint",
      direction: "in",
      now,
    });
    const first = gate.waitForRead();
    const second = gate.waitForRead();
    const div = mount("div");
    type(div, "1111");
    type(div, "2222", { start: 1000 });
    await expect(first).resolves.toMatchObject({
      code: "1111",
      kind: "fingerprint",
      direction: "in",
    });
    await expect(second).resolves.toMatchObject({ code: "2222" });
    gate.close();
  });

  test("should keep a read nobody waited for holdMs, and drop it after", async () => {
    const gate = createKeyboardRelayTurnstile({
      relay: relayOf(),
      holdMs: 2000,
      now,
    });
    const div = mount("div");
    type(div, "1111");
    clock += 2000;
    await expect(gate.waitForRead()).resolves.toMatchObject({ code: "1111" });

    type(div, "2222", { start: 5000 });
    clock += 2001;
    const late = gate.waitForRead();
    type(div, "3333", { start: 9000 });
    await expect(late).resolves.toMatchObject({ code: "3333" });
    gate.close();
  });

  test("should reject a wait whose signal aborts, and one already aborted", async () => {
    const gate = createKeyboardRelayTurnstile({ relay: relayOf(), now });
    const controller = new AbortController();
    const waiting = gate.waitForRead({ signal: controller.signal });
    const other = gate.waitForRead();
    controller.abort("leaving the screen");
    await expect(waiting).rejects.toBe("leaving the screen");
    await expect(gate.waitForRead({ signal: controller.signal })).rejects.toBe(
      "leaving the screen"
    );
    // The aborted wait left the queue: the next card goes to the one still waiting.
    type(mount("div"), "4444");
    await expect(other).resolves.toMatchObject({ code: "4444" });
    gate.close();
  });

  test("should not let a resolved wait react to its signal later", async () => {
    const gate = createKeyboardRelayTurnstile({ relay: relayOf(), now });
    const controller = new AbortController();
    const read = gate.waitForRead({ signal: controller.signal });
    type(mount("div"), "5555");
    await expect(read).resolves.toMatchObject({ code: "5555" });
    controller.abort();
    gate.close();
  });

  test("should open the way asked for, with the way-out relay when there is one", async () => {
    const relay = relayOf();
    const outRelay = relayOf();
    const twoWay = createKeyboardRelayTurnstile({ relay, outRelay, now });
    await twoWay.openGate();
    await twoWay.openGate({ direction: "in" });
    await twoWay.openGate({ direction: "out" });
    expect([relay.pulses, outRelay.pulses]).toEqual([2, 1]);
    twoWay.close();

    const oneRelay = relayOf();
    const oneWay = createKeyboardRelayTurnstile({ relay: oneRelay, now });
    await oneWay.openGate({ direction: "out" });
    expect(oneRelay.pulses).toBe(1);
    oneWay.close();
  });

  test("should answer no stored passes", async () => {
    const gate = createKeyboardRelayTurnstile({ relay: relayOf() });
    await expect(gate.readPasses({ since: 0 })).resolves.toEqual([]);
    gate.close();
  });

  test("should reject every wait with DISCONNECTED once closed, and stop listening", async () => {
    const gate = createKeyboardRelayTurnstile({ relay: relayOf(), now });
    const controller = new AbortController();
    const waiting = gate.waitForRead({ signal: controller.signal });
    const div = mount("div");
    gate.close();
    gate.close();
    const error = await waiting.catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(DeviceError);
    expect(error).toMatchObject({ code: "DISCONNECTED" });
    await expect(gate.waitForRead()).rejects.toMatchObject({
      code: "DISCONNECTED",
    });
    type(div, "6666");
    controller.abort();
  });

  test("should read the clock from Date.now by default", async () => {
    vi.setSystemTime(new Date("2026-12-12T09:00:00Z"));
    const gate = createKeyboardRelayTurnstile({ relay: relayOf() });
    const read = gate.waitForRead();
    type(mount("div"), "7777");
    await expect(read).resolves.toMatchObject({
      at: Date.parse("2026-12-12T09:00:00Z"),
    });
    gate.close();
  });

  test("should drop stale cards nobody waited for as new ones come, keeping the fresh ones", async () => {
    const gate = createKeyboardRelayTurnstile({
      relay: { pulse: async () => {}, on: async () => {}, off: async () => {} },
      holdMs: 2000,
      now,
    });
    const div = mount("div");
    for (let card = 0; card < 50; card += 1) {
      clock = card * 1000;
      type(div, `CARD${String(card).padStart(4, "0")}`, { start: card * 1000 });
    }
    // Only the cards still fresh are held; the next wait gets the oldest of them.
    await expect(gate.waitForRead()).resolves.toMatchObject({
      code: "CARD0047",
    });
    gate.close();
  });
});
