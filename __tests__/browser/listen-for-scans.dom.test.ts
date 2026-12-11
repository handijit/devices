import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import listenForScans from "../../lib/browser/listen-for-scans";
import type { ScanEvent } from "../../lib/browser/listen-for-scans";
import { mount, press, type } from "../support/keyboard";

let scans: ScanEvent[] = [];
let reached: string[] = [];
const onBubble = (event: KeyboardEvent): void => {
  reached.push(event.key);
};

beforeEach(() => {
  vi.useFakeTimers();
  scans = [];
  reached = [];
  document.addEventListener("keydown", onBubble);
});

afterEach(() => {
  document.removeEventListener("keydown", onBubble);
  document.body.replaceChildren();
});

const listen = (options: Partial<Parameters<typeof listenForScans>[0]> = {}) =>
  listenForScans({ onScan: (scan) => scans.push(scan), ...options });

describe("listenForScans", () => {
  test("should report a scan outside fields and keep its keys after the first from the page", () => {
    const stop = listen();
    const button = mount("button");
    const events = type(button, "KRT1");
    expect(scans).toEqual([
      {
        code: "KRT1",
        suffix: "enter",
        durationMs: 20,
        averageGapMs: 5,
        maxGapMs: 5,
        length: 4,
        target: "outside",
      },
    ]);
    expect(events.map((event) => event.defaultPrevented)).toEqual([
      false,
      true,
      true,
      true,
      true,
    ]);
    // The first character reaches the page; the Enter that made the scan reaches nothing.
    expect(reached).toEqual(["K", "R", "T", "1"]);
    stop();
  });

  test("should leave a person's typing alone", () => {
    const stop = listen();
    const button = mount("button");
    const events = type(button, "ab", { gap: 200 });
    expect(scans).toEqual([]);
    expect(events.some((event) => event.defaultPrevented)).toBe(false);
    stop();
  });

  test("should report a burst that ends on a pause from a timer", () => {
    const stop = listen();
    type(mount("div"), "KRT1", { suffix: null });
    vi.advanceTimersByTime(3 * 35 + 9);
    expect(scans).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(scans).toEqual([
      expect.objectContaining({
        code: "KRT1",
        suffix: "none",
        target: "outside",
      }),
    ]);
    expect(vi.getTimerCount()).toBe(0);
    stop();
  });

  test("should report a paused burst at the next key, before the timer", () => {
    const stop = listen();
    const div = mount("div");
    type(div, "KRT1", { suffix: null });
    press(div, "ArrowDown", 15 + 50);
    expect(scans).toEqual([
      expect.objectContaining({ code: "KRT1", suffix: "none" }),
    ]);
    stop();
  });

  test("should not set a timer when the setting needs a suffix", () => {
    const stop = listen({ suffix: "enter" });
    type(mount("div"), "KRT1", { suffix: null });
    expect(vi.getTimerCount()).toBe(0);
    stop();
  });

  test("should ignore key presses into text fields", () => {
    const stop = listen();
    const input = mount("input");
    const events = type(input, "KRT1");
    expect(scans).toEqual([]);
    expect(events.some((event) => event.defaultPrevented)).toBe(false);
    stop();
  });

  test("should report scans into a data-scan-field field with scope scan-fields, the field keeping its keys", () => {
    const stop = listen({ scope: "scan-fields" });
    const field = mount("input", { "data-scan-field": "" });
    const events = type(field, "KRT1");
    expect(scans).toEqual([
      expect.objectContaining({ code: "KRT1", target: "scan-field" }),
    ]);
    expect(events.some((event) => event.defaultPrevented)).toBe(false);
    expect(reached).toEqual(["K", "R", "T", "1", "Enter"]);
    stop();
  });

  test("should still ignore unmarked fields with scope scan-fields", () => {
    const stop = listen({ scope: "scan-fields" });
    type(mount("textarea"), "KRT1");
    expect(scans).toEqual([]);
    stop();
  });

  test("should give a pause-ended scan the place it was typed into", () => {
    const stop = listen({ scope: "scan-fields" });
    const field = mount("input", { "data-scan-field": "" });
    type(field, "KRT1", { suffix: null });
    press(mount("div"), "X", 15 + 50);
    expect(scans).toEqual([
      expect.objectContaining({ code: "KRT1", target: "scan-field" }),
    ]);
    stop();
  });

  test("should take its limits from the options", () => {
    const stop = listen({ minLength: 2, maxInterKeyMs: 50, suffix: "tab" });
    const div = mount("div");
    type(div, "AB", { gap: 50, suffix: "Tab" });
    type(div, "CD", { start: 1000, gap: 5, suffix: "Enter" });
    expect(scans.map((scan) => [scan.code, scan.suffix])).toEqual([
      ["AB", "tab"],
    ]);
    stop();
  });

  test("should listen on the target given, in the capture phase", () => {
    const target = new EventTarget();
    const add = vi.spyOn(target, "addEventListener");
    const remove = vi.spyOn(target, "removeEventListener");
    const stop = listen({ target });
    expect(add).toHaveBeenCalledWith("keydown", expect.any(Function), true);
    stop();
    expect(remove).toHaveBeenCalledWith(
      "keydown",
      add.mock.calls[0]?.[1],
      true
    );
  });

  test("should stop listening and drop its timer on stop", () => {
    const stop = listen();
    const div = mount("div");
    type(div, "KRT", { suffix: null });
    expect(vi.getTimerCount()).toBe(1);
    stop();
    expect(vi.getTimerCount()).toBe(0);
    type(div, "KRT1", { start: 1000 });
    expect(scans).toEqual([]);
    // Stopping twice is harmless.
    stop();
  });
  test("should drop a burst still running when a key goes to a text field", () => {
    const stop = listen();
    type(mount("div"), "KRT1", { suffix: null });
    press(mount("input"), "a", 15 + 10);
    vi.runAllTimers();
    expect(scans).toEqual([]);
    stop();
  });
});
