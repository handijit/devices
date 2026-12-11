import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import isScanClaimed from "../../lib/browser/is-scan-claimed";
import useMeasurementInput from "../../lib/react/use-measurement-input";
import type { MeasurementInputOptions } from "../../lib/react/use-measurement-input";
import { mount, type } from "../support/keyboard";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe("useMeasurementInput", () => {
  test("should route readings to the field selected now, holding the claim while enabled", () => {
    const onMeasurement = vi.fn();
    const onUnrouted = vi.fn();
    const onUnreadable = vi.fn();
    const { rerender, unmount } = renderHook<
      void,
      MeasurementInputOptions<string>
    >((options) => useMeasurementInput(options), {
      initialProps: {
        select: () => "hood",
        onMeasurement,
        onUnrouted,
        onUnreadable,
        defaultUnit: "um",
      },
    });
    expect(isScanClaimed()).toBe(true);
    const div = mount("div");
    act(() => {
      type(div, "95");
    });
    expect(onMeasurement).toHaveBeenCalledWith(
      "hood",
      { value: 95, unit: "um" },
      expect.objectContaining({ code: "95" })
    );
    rerender({
      select: () => null,
      onMeasurement,
      onUnrouted,
      onUnreadable,
      defaultUnit: "um",
    });
    act(() => {
      type(div, "120", { start: 1000 });
      type(div, "KRT-001", { start: 2000 });
    });
    expect(onUnrouted).toHaveBeenCalledWith(
      { value: 120, unit: "um" },
      expect.objectContaining({ code: "120" })
    );
    expect(onUnreadable).toHaveBeenCalledWith(
      expect.objectContaining({ code: "KRT-001" })
    );
    rerender({
      select: () => "hood",
      onMeasurement,
      onUnrouted,
      onUnreadable,
      isEnabled: false,
    });
    expect(isScanClaimed()).toBe(false);
    act(() => {
      type(div, "99", { start: 3000 });
    });
    expect(onMeasurement).toHaveBeenCalledTimes(1);
    unmount();
  });

  test("should follow the listener options and let optional handlers be missing", () => {
    const onMeasurement = vi.fn();
    const { unmount } = renderHook(() =>
      useMeasurementInput<number>({
        select: () => null,
        onMeasurement,
        minLength: 3,
        maxInterKeyMs: 50,
        suffix: "enter",
        scope: "outside",
      })
    );
    const div = mount("div");
    act(() => {
      type(div, "95");
      type(div, "120", { start: 1000, gap: 50 });
      type(div, "ABC", { start: 2000 });
    });
    expect(onMeasurement).not.toHaveBeenCalled();
    unmount();
    expect(isScanClaimed()).toBe(false);
  });
});
