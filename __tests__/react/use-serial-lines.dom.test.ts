import { act, renderHook } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import type { SerialPortLike } from "../../lib/browser/serial.type";
import useSerialLines from "../../lib/react/use-serial-lines";
import type { SerialLinesHookOptions } from "../../lib/react/use-serial-lines";
import { fakePort, settle } from "../support/serial";

const flush = async (): Promise<void> => {
  await act(async () => {
    await settle();
  });
};

type Props = Partial<SerialLinesHookOptions> & { port: SerialPortLike | null };

const render = (initialProps: Props) => {
  const onLine = vi.fn();
  const onError = vi.fn();
  const hook = renderHook(
    (props: Props) =>
      useSerialLines({ baudRate: 9600, onLine, onError, ...props }),
    { initialProps }
  );
  return { ...hook, onLine, onError };
};

describe("useSerialLines", () => {
  test("should be idle without a port, or while disabled", async () => {
    const device = fakePort();
    const { result, rerender, unmount } = render({ port: null });
    expect(result.current).toEqual({ status: "idle", error: null });
    rerender({ port: device.port, isEnabled: false });
    await flush();
    expect(result.current).toEqual({ status: "idle", error: null });
    expect(device.opened).toEqual([]);
    unmount();
  });

  test("should open the port, give its lines and close it on unmount", async () => {
    const device = fakePort();
    const { result, unmount, onLine } = render({
      port: device.port,
      dataBits: 8,
      stopBits: 1,
      parity: "none",
      flowControl: "none",
    });
    expect(result.current.status).toBe("opening");
    await flush();
    expect(result.current).toEqual({ status: "open", error: null });
    expect(device.opened).toEqual([
      {
        baudRate: 9600,
        dataBits: 8,
        stopBits: 1,
        parity: "none",
        flowControl: "none",
      },
    ]);
    device.stream().send("1.234 kg\r\n");
    await flush();
    expect(onLine).toHaveBeenCalledWith("1.234 kg");
    unmount();
    await settle();
    expect(device.closes()).toBe(1);
  });

  test("should give the latest onLine each line", async () => {
    const device = fakePort();
    const first = vi.fn();
    const second = vi.fn();
    const { rerender, unmount } = renderHook(
      ({ onLine }: { onLine: (line: string) => void }) =>
        useSerialLines({ port: device.port, baudRate: 9600, onLine }),
      { initialProps: { onLine: first } }
    );
    await flush();
    rerender({ onLine: second });
    device.stream().send("a\n");
    await flush();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith("a");
    unmount();
  });

  test("should say failed, with the error, when the port does not open", async () => {
    const device = fakePort({ openError: new Error("busy") });
    const { result, onError, unmount } = render({
      port: device.port,
      texts: { openFailed: "Cannot open" },
    });
    await flush();
    expect(result.current.status).toBe("failed");
    expect(result.current.error).toMatchObject({
      code: "OPEN_FAILED",
      message: "Cannot open",
    });
    expect(onError).toHaveBeenCalledWith(result.current.error);
    unmount();
  });

  test("should stay open after a resumed read error, and say closed when the device goes", async () => {
    const device = fakePort();
    const { result, onError, unmount } = render({ port: device.port });
    await flush();
    const first = device.stream();
    device.replaceReadable();
    first.fail(new Error("framing"));
    await flush();
    expect(result.current.status).toBe("open");
    expect(result.current.error).toMatchObject({ code: "READ_FAILED" });
    const second = device.stream();
    device.unplug();
    second.fail(new Error("gone"));
    await flush();
    expect(result.current.status).toBe("closed");
    expect(result.current.error).toMatchObject({ code: "DISCONNECTED" });
    expect(onError).toHaveBeenCalledTimes(3);
    unmount();
  });

  test("should reopen when an option changes, after the previous connection has closed", async () => {
    const device = fakePort();
    const { result, rerender, unmount } = render({ port: device.port });
    await flush();
    rerender({ port: device.port, baudRate: 19200 });
    expect(result.current.status).toBe("opening");
    await flush();
    expect(device.closes()).toBe(1);
    expect(device.opened.map((options) => options.baudRate)).toEqual([
      9600, 19200,
    ]);
    expect(result.current.status).toBe("open");
    unmount();
  });

  test("should not open a port whose effect was dropped before the previous one closed", async () => {
    const device = fakePort();
    const { rerender, unmount } = render({ port: device.port });
    rerender({ port: device.port, baudRate: 4800 });
    rerender({ port: device.port, baudRate: 2400 });
    await flush();
    // The effects for 9600 and 4800 were dropped before their turn came: only 2400 opens.
    expect(device.opened.map((options) => options.baudRate)).toEqual([2400]);
    unmount();
    await settle();
  });

  test("should ignore a failure that comes after the effect was dropped", async () => {
    let failOpen: (error: unknown) => void = () => {};
    const port: SerialPortLike = {
      ...fakePort().port,
      open: () =>
        new Promise<void>((_, reject) => {
          failOpen = reject;
        }),
    };
    const { result, onError, unmount } = render({ port });
    await flush();
    unmount();
    failOpen(new Error("late"));
    await settle();
    expect(onError).not.toHaveBeenCalled();
    expect(result.current.status).toBe("opening");
  });

  test("should ignore an open that completes after the effect was dropped, and close it", async () => {
    let finishOpen: () => void = () => {};
    const device = fakePort();
    const port: SerialPortLike = {
      ...device.port,
      get readable() {
        return device.port.readable;
      },
      open: () =>
        new Promise<void>((resolve) => {
          finishOpen = resolve;
        }),
      close: device.port.close,
    };
    const { unmount } = render({ port });
    await flush();
    unmount();
    finishOpen();
    await settle();
    expect(device.closes()).toBe(1);
  });
});
