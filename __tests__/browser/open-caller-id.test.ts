import { afterEach, describe, expect, test, vi } from "vitest";

import openCallerId from "../../lib/browser/open-caller-id";
import type { CallerIdEvent } from "../../lib/index";
import { fakePort, settle } from "../support/serial";

const OPEN = { baudRate: 9600 };

afterEach(() => {
  vi.useRealTimers();
});

describe("openCallerId", () => {
  test("should turn caller ID on and report a call completed by the next line", async () => {
    const device = fakePort();
    const calls: CallerIdEvent[] = [];
    const connection = await openCallerId(device.port, {
      open: OPEN,
      onCall: (event) => calls.push(event),
    });
    expect(device.written).toEqual(["AT+VCID=1\r"]);
    device.stream().send("RING\r\nNMBR = 5321234567\r\nNAME = A\r\nRING\r\n");
    await settle();
    expect(calls).toEqual([
      expect.objectContaining({
        kind: "call",
        number: "5321234567",
        name: "A",
      }),
    ]);
    await connection.close();
  });

  test("should complete a call idleMs after its last line", async () => {
    vi.useFakeTimers();
    const device = fakePort();
    const calls: CallerIdEvent[] = [];
    const connection = await openCallerId(device.port, {
      open: OPEN,
      init: null,
      idleMs: 200,
      onCall: (event) => calls.push(event),
    });
    expect(device.written).toEqual([]);
    device.stream().send("NMBR = 1\n");
    await vi.advanceTimersByTimeAsync(150);
    device.stream().send("NAME = B\n");
    await vi.advanceTimersByTimeAsync(199);
    expect(calls).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toEqual([
      expect.objectContaining({ number: "1", name: "B" }),
    ]);
    // A timer with nothing collected reports nothing.
    device.stream().send("OK\n");
    await vi.advanceTimersByTimeAsync(500);
    expect(calls).toHaveLength(1);
    await connection.close();
  });

  test("should report a throwing onCall from the idle timer through onError", async () => {
    vi.useFakeTimers();
    const device = fakePort();
    const errors: unknown[] = [];
    const broken = new Error("handler broke");
    const connection = await openCallerId(device.port, {
      open: OPEN,
      init: null,
      onCall: () => {
        throw broken;
      },
      onError: (error) => errors.push(error),
    });
    device.stream().send("NMBR = 1\n");
    await vi.advanceTimersByTimeAsync(500);
    expect(errors).toEqual([broken]);
    await connection.close();
  });

  test("should swallow a throwing onCall from the timer when there is no onError", async () => {
    vi.useFakeTimers();
    const device = fakePort();
    const connection = await openCallerId(device.port, {
      open: OPEN,
      init: null,
      onCall: () => {
        throw new Error("handler broke");
      },
    });
    device.stream().send("NMBR = 1\n");
    await vi.advanceTimersByTimeAsync(500);
    await connection.close();
    expect(vi.getTimerCount()).toBe(0);
  });

  test("should drop the idle timer once the connection has closed", async () => {
    vi.useFakeTimers();
    const device = fakePort();
    const calls: CallerIdEvent[] = [];
    const connection = await openCallerId(device.port, {
      open: OPEN,
      init: "ATZ\r",
      onCall: (event) => calls.push(event),
    });
    expect(device.written).toEqual(["ATZ\r"]);
    device.stream().send("NMBR = 1\n");
    await vi.advanceTimersByTimeAsync(10);
    await connection.close();
    await vi.advanceTimersByTimeAsync(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(calls).toEqual([]);
  });

  test("should report a modem that refuses the command and still read it", async () => {
    const refused = new Error("io");
    const device = fakePort({ writeError: refused });
    const errors: unknown[] = [];
    const calls: CallerIdEvent[] = [];
    const connection = await openCallerId(device.port, {
      open: OPEN,
      onCall: (event) => calls.push(event),
      onError: (error) => errors.push(error),
      texts: { writeFailed: "No caller ID" },
    });
    expect(errors).toEqual([
      expect.objectContaining({
        code: "WRITE_FAILED",
        message: "No caller ID",
        cause: refused,
      }),
    ]);
    device.stream().send("ERRM = ICLID_202\n");
    await settle();
    expect(calls).toEqual([{ kind: "error", code: "ICLID_202" }]);
    await connection.close();
  });

  test("should swallow a refused command when there is no onError", async () => {
    const device = fakePort({ writeError: new Error("io") });
    const connection = await openCallerId(device.port, {
      open: OPEN,
      onCall: () => {},
    });
    await connection.close();
    expect(device.closes()).toBe(1);
  });
});
