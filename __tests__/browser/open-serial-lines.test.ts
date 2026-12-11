import { describe, expect, test, vi } from "vitest";

import openSerialLines from "../../lib/browser/open-serial-lines";
import type { SerialPortLike } from "../../lib/browser/serial.type";
import DeviceError from "../../lib/core/DeviceError";
import DEVICES_TEXTS from "../../lib/modules/devices-texts";
import { fakePort, settle } from "../support/serial";

const OPEN = { baudRate: 9600 };

const codes = (errors: unknown[]): unknown[] =>
  errors.map((error) =>
    error instanceof DeviceError ? error.code : (error as Error).message
  );

describe("openSerialLines", () => {
  test("should open the port and give each complete line", async () => {
    const device = fakePort();
    const lines: string[] = [];
    const connection = await openSerialLines(device.port, {
      open: { baudRate: 9600, dataBits: 8, parity: "none" },
      onLine: (line) => lines.push(line),
    });
    expect(device.opened).toEqual([
      { baudRate: 9600, dataBits: 8, parity: "none" },
    ]);
    device.stream().send("ST,GS,+0001.");
    device.stream().send("234kg\r\nUS,");
    await settle();
    expect(lines).toEqual(["ST,GS,+0001.234kg"]);
    await connection.close();
    expect(device.closes()).toBe(1);
  });

  test("should reject with OPEN_FAILED, in the program's words, when the port does not open", async () => {
    const cause = Object.assign(new Error("busy"), {
      name: "InvalidStateError",
    });
    const device = fakePort({ openError: cause });
    const error = await openSerialLines(device.port, {
      open: OPEN,
      onLine: () => {},
      texts: { openFailed: "Cannot open" },
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(DeviceError);
    expect(error).toMatchObject({
      code: "OPEN_FAILED",
      message: "Cannot open",
      cause,
    });
  });

  test("should report a throwing onLine and keep reading", async () => {
    const device = fakePort();
    const errors: unknown[] = [];
    const lines: string[] = [];
    const connection = await openSerialLines(device.port, {
      open: OPEN,
      onLine: (line) => {
        lines.push(line);
        if (line === "bad") throw new Error("handler broke");
      },
      onError: (error) => errors.push(error),
    });
    device.stream().send("bad\ngood\n");
    await settle();
    expect(lines).toEqual(["bad", "good"]);
    expect(codes(errors)).toEqual(["handler broke"]);
    await connection.close();
  });

  test("should swallow a throwing onLine when there is no onError", async () => {
    const device = fakePort();
    const connection = await openSerialLines(device.port, {
      open: OPEN,
      onLine: () => {
        throw new Error("handler broke");
      },
    });
    device.stream().send("a\n");
    await settle();
    device.stream().end();
    await connection.closed;
    expect(device.closes()).toBe(1);
  });

  test("should report a read error and resume on the port's new stream", async () => {
    const device = fakePort();
    const lines: string[] = [];
    const errors: unknown[] = [];
    const connection = await openSerialLines(device.port, {
      open: OPEN,
      onLine: (line) => lines.push(line),
      onError: (error) => errors.push(error),
    });
    const framing = new Error("framing");
    const first = device.stream();
    first.send("one\ntw");
    await settle();
    device.replaceReadable();
    first.fail(framing);
    await settle();
    device.stream().send("o\n");
    await settle();
    // The broken line's head is kept: the new stream continues the same bytes.
    expect(lines).toEqual(["one", "two"]);
    expect(codes(errors)).toEqual(["READ_FAILED"]);
    expect((errors[0] as DeviceError).cause).toBe(framing);
    await connection.close();
    expect(codes(errors)).toEqual(["READ_FAILED"]);
  });

  test("should stop instead of spinning when the port hands out the failed stream again", async () => {
    const device = fakePort();
    const errors: unknown[] = [];
    const connection = await openSerialLines(device.port, {
      open: OPEN,
      onLine: () => {},
      onError: (error) => errors.push(error),
    });
    device.stream().fail(new Error("overrun"));
    await connection.closed;
    expect(codes(errors)).toEqual(["READ_FAILED", "DISCONNECTED"]);
    expect(device.closes()).toBe(1);
  });

  test("should give the unfinished last line and report DISCONNECTED when the device goes", async () => {
    const device = fakePort();
    const lines: string[] = [];
    const errors: unknown[] = [];
    const connection = await openSerialLines(device.port, {
      open: OPEN,
      onLine: (line) => lines.push(line),
      onError: (error) => errors.push(error),
      texts: { disconnected: "Gone" },
    });
    device.stream().send("1.234 kg");
    const lost = new Error("NetworkError");
    const stream = device.stream();
    device.unplug();
    stream.fail(lost);
    await connection.closed;
    expect(lines).toEqual(["1.234 kg"]);
    expect(codes(errors)).toEqual(["READ_FAILED", "DISCONNECTED"]);
    expect((errors[1] as DeviceError).message).toBe("Gone");
    expect(device.closes()).toBe(1);
  });

  test("should report DISCONNECTED when the stream ends by itself", async () => {
    const device = fakePort();
    const errors: unknown[] = [];
    const connection = await openSerialLines(device.port, {
      open: OPEN,
      onLine: () => {},
      onError: (error) => errors.push(error),
      decoder: { skipEmpty: false },
    });
    device.stream().end();
    await connection.closed;
    expect(codes(errors)).toEqual(["DISCONNECTED"]);
    expect((errors[0] as DeviceError).message).toBe(
      DEVICES_TEXTS.serial.disconnected
    );
  });

  test("should read nothing from a port without a readable side, and close it", async () => {
    const device = fakePort();
    device.unplug();
    const errors: unknown[] = [];
    const connection = await openSerialLines(device.port, {
      open: OPEN,
      onLine: () => {},
      onError: (error) => errors.push(error),
    });
    await connection.closed;
    expect(codes(errors)).toEqual(["DISCONNECTED"]);
    // Closing a connection that already stopped does nothing more.
    await connection.close();
    expect(device.closes()).toBe(1);
  });

  test("should close quietly: no report, a failing cancel or close swallowed", async () => {
    const cancelError = new Error("cancel failed");
    const stream = new ReadableStream<Uint8Array>({
      cancel: () => {
        throw cancelError;
      },
    });
    const port: SerialPortLike = {
      readable: stream,
      writable: null,
      open: async () => {},
      close: vi.fn(async () => {
        throw new Error("close failed");
      }),
      getInfo: () => ({}),
    };
    const errors: unknown[] = [];
    const connection = await openSerialLines(port, {
      open: OPEN,
      onLine: () => {},
      onError: (error) => errors.push(error),
    });
    await connection.close();
    await connection.closed;
    expect(errors).toEqual([]);
    expect(port.close).toHaveBeenCalledTimes(1);
  });

  test("should not report a read that fails because it is being closed", async () => {
    let rejectRead: (error: unknown) => void = () => {};
    const reader = {
      read: () =>
        new Promise<ReadableStreamReadResult<Uint8Array>>((_, reject) => {
          rejectRead = reject;
        }),
      cancel: async () => {
        rejectRead(new Error("aborted"));
      },
      releaseLock: () => {},
    };
    const port: SerialPortLike = {
      readable: {
        getReader: () => reader,
      } as unknown as ReadableStream<Uint8Array>,
      writable: null,
      open: async () => {},
      close: async () => {},
      getInfo: () => ({}),
    };
    const errors: unknown[] = [];
    const connection = await openSerialLines(port, {
      open: OPEN,
      onLine: () => {},
      onError: (error) => errors.push(error),
    });
    await connection.close();
    expect(errors).toEqual([]);
  });
});
