import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import routeMeasurements from "../../lib/browser/route-measurements";
import { mount, type } from "../support/keyboard";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe("routeMeasurements", () => {
  test("should send a reading to the selected field, as small as two characters", () => {
    const onMeasurement = vi.fn();
    const stop = routeMeasurements({
      select: () => "front-left-door",
      onMeasurement,
      defaultUnit: "um",
    });
    type(mount("div"), "95");
    expect(onMeasurement).toHaveBeenCalledWith(
      "front-left-door",
      { value: 95, unit: "um" },
      expect.objectContaining({ code: "95", target: "outside" })
    );
    stop();
  });

  test("should hand a reading without a selected field to onUnrouted", () => {
    const onMeasurement = vi.fn();
    const onUnrouted = vi.fn();
    const stop = routeMeasurements({
      select: () => null,
      onMeasurement,
      onUnrouted,
    });
    type(mount("div"), "0,125mm");
    expect(onMeasurement).not.toHaveBeenCalled();
    expect(onUnrouted).toHaveBeenCalledWith(
      { value: 0.125, unit: "mm" },
      expect.objectContaining({ code: "0,125mm" })
    );
    stop();
  });

  test("should hand a burst that is no reading to onUnreadable", () => {
    const onUnreadable = vi.fn();
    const stop = routeMeasurements({
      select: () => 1,
      onMeasurement: () => {},
      onUnreadable,
    });
    type(mount("div"), "KRT-001");
    expect(onUnreadable).toHaveBeenCalledWith(
      expect.objectContaining({ code: "KRT-001" })
    );
    stop();
  });

  test("should drop what no handler takes, and follow the listener options", () => {
    const select = vi.fn(() => null);
    const stop = routeMeasurements({
      select,
      onMeasurement: () => {},
      minLength: 4,
      suffix: "enter",
    });
    const div = mount("div");
    type(div, "95");
    type(div, "ABCD", { start: 1000 });
    type(div, "1234", { start: 2000 });
    expect(select).toHaveBeenCalledTimes(1);
    stop();
  });
});
