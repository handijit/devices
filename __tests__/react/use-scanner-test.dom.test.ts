import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import isScanClaimed from "../../lib/browser/is-scan-claimed";
import useScannerTest from "../../lib/react/use-scanner-test";
import type { ScannerTestOptions } from "../../lib/react/use-scanner-test";
import { mount, type } from "../support/keyboard";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe("useScannerTest", () => {
  test("should hold the scanner while shown and capture only while armed", () => {
    const { result, rerender, unmount } = renderHook(
      (options: ScannerTestOptions) => useScannerTest(options),
      { initialProps: { isArmed: false } }
    );
    expect(isScanClaimed()).toBe(true);
    const div = mount("div");
    act(() => {
      type(div, "KRT-001");
    });
    expect(result.current.last).toBe(null);
    expect(result.current.findings).toEqual([]);
    rerender({ isArmed: true });
    act(() => {
      type(div, "KRT-001", { start: 1000 });
    });
    expect(result.current.last).toMatchObject({ code: "KRT-001" });
    expect(result.current.findings).toEqual([]);
    unmount();
    expect(isScanClaimed()).toBe(false);
  });

  test("should capture slow and short scans with generous limits and diagnose them", () => {
    const { result, unmount } = renderHook(() =>
      useScannerTest({ isArmed: true, expected: "KRT-001" })
    );
    act(() => {
      type(mount("div"), "KRT*001", { gap: 120, suffix: null });
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.last).toMatchObject({
      code: "KRT*001",
      suffix: "none",
      maxGapMs: 120,
    });
    expect(result.current.findings).toEqual([
      { kind: "layout-turkish-q", repaired: "KRT-001" },
      { kind: "no-suffix" },
      { kind: "slow", maxGapMs: 120 },
    ]);
    act(() => {
      result.current.reset();
    });
    expect(result.current.last).toBe(null);
    unmount();
  });

  test("should warn about speed against the program's limit", () => {
    const { result, unmount } = renderHook(() =>
      useScannerTest({ isArmed: true, maxInterKeyMs: 150 })
    );
    act(() => {
      type(mount("div"), "AB", { gap: 100 });
    });
    expect(result.current.findings).toEqual([]);
    unmount();
  });
});
