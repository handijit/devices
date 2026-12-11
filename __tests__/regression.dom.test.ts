import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import listenForScans from "../lib/browser/listen-for-scans";
import type { ScanEvent } from "../lib/browser/listen-for-scans";
import useSerialLines from "../lib/react/use-serial-lines";
import { mount, press, type } from "./support/keyboard";
import { fakePort, settle } from "./support/serial";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe("1.0.0 (previously @handijit/devices 0.2.2)", () => {
  test("a scan that ended on a pause was lost when the next key went to a text field before the pause timer", () => {
    const scans: ScanEvent[] = [];
    const stop = listenForScans({ onScan: (scan) => scans.push(scan) });
    type(mount("div"), "KRT1", { suffix: null });
    // 50 ms later, past the burst's pause but before the 115 ms timer, the user types in a field.
    press(mount("input"), "a", 15 + 50);
    expect(scans).toEqual([
      expect.objectContaining({
        code: "KRT1",
        suffix: "none",
        target: "outside",
      }),
    ]);
    vi.runAllTimers();
    expect(scans).toHaveLength(1);
    stop();
  });

  test("useSerialLines stayed open with an unhandled rejection when onError threw", async () => {
    vi.useRealTimers();
    const rejections: unknown[] = [];
    const onRejection = (reason: unknown): void => {
      rejections.push(reason);
    };
    process.on("unhandledRejection", onRejection);
    try {
      const device = fakePort();
      const broken = new Error("onError broke");
      const { result, unmount } = renderHook(() =>
        useSerialLines({
          port: device.port,
          baudRate: 9600,
          onLine: () => {},
          onError: () => {
            throw broken;
          },
        })
      );
      await act(async () => {
        await settle();
      });
      expect(result.current.status).toBe("open");
      await act(async () => {
        device.stream().fail(new Error("framing"));
        await settle();
      });
      // The reading stopped and the port closed; the hook says so and keeps the program's error.
      expect(result.current).toEqual({ status: "closed", error: broken });
      expect(device.closes()).toBe(1);
      unmount();
      await settle();
      expect(device.closes()).toBe(1);
      expect(rejections).toEqual([]);
    } finally {
      process.off("unhandledRejection", onRejection);
    }
  });
});
