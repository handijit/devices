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

  /** A choice as a page draws it: typing opens its list, Escape closes it and shows the value. */
  const mountChoice = (
    value: string,
    { answersEscape = true, ...attributes }: Record<string, unknown> = {}
  ) => {
    const box = mount("input", {
      role: "combobox",
      "aria-expanded": "false",
      ...(attributes as Record<string, string>),
    });
    box.value = value;
    const heard: string[] = [];
    box.addEventListener("input", () => heard.push(box.value));
    box.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        heard.push("Escape");
        if (answersEscape) box.value = value;
        box.setAttribute("aria-expanded", "false");
      } else if (event.key.length === 1) {
        // The first letter takes the place of the value, as in a selected text.
        const isOpen = box.getAttribute("aria-expanded") === "true";
        box.value = isOpen ? box.value + event.key : event.key;
        if (attributes["data-list"] !== "none")
          box.setAttribute("aria-expanded", "true");
      }
    });
    return { box, heard };
  };

  test("should give the screen a code read into a choice, and the choice what it held", () => {
    const stop = listen({ scope: "screen" });
    const { box, heard } = mountChoice("Bahar Anaokulu");
    const events = type(box, "KRT1");
    expect(scans).toEqual([
      expect.objectContaining({ code: "KRT1", target: "choice" }),
    ]);
    expect(box.value).toBe("Bahar Anaokulu");
    expect(heard).toEqual(["Escape"]);
    // The reader's Enter chooses nothing; the keys before it are typed as anybody's.
    expect(events.map((event) => event.defaultPrevented)).toEqual([
      false,
      false,
      false,
      false,
      true,
    ]);
    expect(reached.at(-1)).toBe("Escape");
    // The next code is read as the first one.
    type(box, "KRT2", { start: 1000 });
    expect(scans.map((scan) => scan.code)).toEqual(["KRT1", "KRT2"]);
    expect(box.value).toBe("Bahar Anaokulu");
    stop();
  });

  test("should write the text back where Escape does not, without one when no list is open", () => {
    const stop = listen({ scope: "screen" });
    const open = mountChoice("Bahar", { answersEscape: false });
    type(open.box, "KRT1");
    expect(open.heard).toEqual(["Escape", "Bahar"]);
    const closed = mountChoice("Kira", { "data-list": "none" });
    type(closed.box, "KRT2", { start: 1000 });
    expect(closed.heard).toEqual(["Kira"]);
    expect([open.box.value, closed.box.value]).toEqual(["Bahar", "Kira"]);
    stop();
  });

  test("should remember the choice a burst reached in its middle", () => {
    const stop = listen({ scope: "screen" });
    const { box } = mountChoice("Bahar");
    type(mount("div"), "KR", { suffix: null });
    type(box, "T1", { start: 10 });
    expect(scans.map((scan) => scan.code)).toEqual(["KRT1"]);
    expect(box.value).toBe("Bahar");
    stop();
  });

  test("should leave what a person types into a choice, also a fast one", () => {
    const stop = listen({ scope: "screen" });
    const { box } = mountChoice("Bahar");
    type(box, "ayse", { suffix: null });
    vi.runAllTimers();
    type(box, "li", { start: 1000, gap: 200 });
    expect(scans).toEqual([]);
    expect(box.value).toBe("ayseli");
    stop();
  });

  test("should leave a code to a search box and to a choice that takes codes", () => {
    const stop = listen({ scope: "screen" });
    const search = mountChoice("", { type: "search" });
    const line = mountChoice("");
    const lines = mount("div", { "data-takes-codes": "" });
    lines.append(line.box);
    type(search.box, "KRT1");
    type(line.box, "KRT2", { start: 1000 });
    type(mount("textarea"), "KRT3", { start: 2000 });
    expect(scans).toEqual([]);
    expect([search.box.value, line.box.value]).toEqual(["KRT1", "KRT2"]);
    stop();
  });

  test("should read a scan field with scope screen, and no choice with the others", () => {
    const stop = listen({ scope: "screen" });
    type(mount("input", { "data-scan-field": "" }), "KRT1");
    expect(scans).toEqual([
      expect.objectContaining({ code: "KRT1", target: "scan-field" }),
    ]);
    stop();
    const stopOther = listen({ scope: "scan-fields" });
    type(mountChoice("Bahar").box, "KRT2", { start: 1000 });
    expect(scans).toHaveLength(1);
    stopOther();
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
