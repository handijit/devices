import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { ScanEvent } from "../../lib/browser";
import useBarcodeScanner from "../../lib/react/use-barcode-scanner";
import useScanClaim from "../../lib/react/use-scan-claim";
import isScanClaimed from "../../lib/browser/is-scan-claimed";
import { mount, type } from "../support/keyboard";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe("useBarcodeScanner", () => {
  test("should report scans while mounted, to the latest onScan", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender, unmount } = renderHook(
      ({ onScan }: { onScan: (scan: ScanEvent) => void }) =>
        useBarcodeScanner({ onScan }),
      { initialProps: { onScan: first } }
    );
    const div = mount("div");
    act(() => {
      type(div, "KRT1");
    });
    rerender({ onScan: second });
    act(() => {
      type(div, "KRT2", { start: 1000 });
    });
    expect(first.mock.calls.map(([scan]) => scan.code)).toEqual(["KRT1"]);
    expect(second.mock.calls.map(([scan]) => scan.code)).toEqual(["KRT2"]);
    unmount();
    type(div, "KRT3", { start: 2000 });
    expect(second).toHaveBeenCalledTimes(1);
  });

  test("should listen only while enabled, with the options given", () => {
    const onScan = vi.fn();
    const { rerender, unmount } = renderHook(
      ({ isEnabled }: { isEnabled: boolean }) =>
        useBarcodeScanner({
          onScan,
          isEnabled,
          minLength: 2,
          maxInterKeyMs: 50,
          suffix: "enter",
          scope: "scan-fields",
        }),
      { initialProps: { isEnabled: false } }
    );
    const field = mount("input", { "data-scan-field": "" });
    type(field, "AB", { gap: 50 });
    expect(onScan).not.toHaveBeenCalled();
    rerender({ isEnabled: true });
    type(field, "AB", { start: 1000, gap: 50 });
    expect(onScan).toHaveBeenCalledWith(
      expect.objectContaining({ code: "AB", target: "scan-field" })
    );
    unmount();
  });
});

describe("useScanClaim", () => {
  test("should hold the scanner while active and mounted", () => {
    const { rerender, unmount } = renderHook(
      ({ isActive }: { isActive?: boolean }) => useScanClaim(isActive),
      { initialProps: {} }
    );
    expect(isScanClaimed()).toBe(true);
    rerender({ isActive: false });
    expect(isScanClaimed()).toBe(false);
    rerender({ isActive: true });
    expect(isScanClaimed()).toBe(true);
    unmount();
    expect(isScanClaimed()).toBe(false);
  });
});
