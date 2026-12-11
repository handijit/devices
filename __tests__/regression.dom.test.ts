import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import listenForScans from "../lib/browser/listen-for-scans";
import type { ScanEvent } from "../lib/browser/listen-for-scans";
import { mount, press, type } from "./support/keyboard";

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
});
