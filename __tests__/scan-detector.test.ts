import { describe, expect, test } from "vitest";

import ScanDetector from "../lib/core/ScanDetector";
import type { KeyInput, ScanDetectorOptions } from "../lib/index";
import { burst } from "./support/scan";

const OPTIONS: ScanDetectorOptions = {
  minLength: 4,
  maxInterKeyMs: 35,
  suffix: "any",
};

const feed = (detector: ScanDetector, keys: KeyInput[]) =>
  keys.map((key) => detector.key(key));

describe("ScanDetector", () => {
  test("should report a fast burst ended by Enter with its measured speed", () => {
    const detector = new ScanDetector(OPTIONS);
    const verdicts = feed(detector, burst("KRT1", { gap: 4, suffixGap: 10 }));
    expect(verdicts.map((verdict) => verdict.isBurst)).toEqual([
      false,
      true,
      true,
      true,
      true,
    ]);
    expect(verdicts.at(-1)?.scan).toEqual({
      code: "KRT1",
      suffix: "enter",
      durationMs: 22,
      averageGapMs: 4,
      maxGapMs: 4,
      length: 4,
    });
    expect(detector.pending).toBe(0);
  });

  test("should report a Tab suffix, and a one-character scan with no gaps", () => {
    const tab = new ScanDetector(OPTIONS);
    expect(
      feed(tab, burst("ABCD", { suffix: "Tab" })).at(-1)?.scan?.suffix
    ).toBe("tab");
    const single = new ScanDetector({ ...OPTIONS, minLength: 1 });
    expect(feed(single, burst("Z")).at(-1)?.scan).toMatchObject({
      code: "Z",
      averageGapMs: 0,
      maxGapMs: 0,
      durationMs: 5,
    });
  });

  test("should round the gaps to a tenth of a millisecond", () => {
    const detector = new ScanDetector(OPTIONS);
    const keys: KeyInput[] = [
      { key: "A", timeStamp: 0 },
      { key: "B", timeStamp: 3.33 },
      { key: "C", timeStamp: 6.71 },
      { key: "D", timeStamp: 10.04 },
      { key: "Enter", timeStamp: 12.6 },
    ];
    expect(feed(detector, keys).at(-1)?.scan).toMatchObject({
      averageGapMs: 3.3,
      maxGapMs: 3.4,
      durationMs: 13,
    });
  });

  test("should take a burst shorter than minLength for typing", () => {
    const detector = new ScanDetector(OPTIONS);
    const verdict = feed(detector, burst("ABC")).at(-1);
    expect(verdict).toEqual({ scan: null, isBurst: false });
  });

  test("should refuse a suffix the setting does not expect, and a suffix after too long a pause", () => {
    const enterOnly = new ScanDetector({ ...OPTIONS, suffix: "enter" });
    expect(feed(enterOnly, burst("ABCD", { suffix: "Tab" })).at(-1)?.scan).toBe(
      null
    );
    const late = new ScanDetector(OPTIONS);
    expect(
      feed(late, burst("ABCD", { suffixGap: 70 })).at(-1)?.scan?.suffix
    ).toBe("enter");
    const tooLate = new ScanDetector({ ...OPTIONS, suffix: "enter" });
    expect(feed(tooLate, burst("ABCD", { suffixGap: 71 })).at(-1)?.scan).toBe(
      null
    );
  });

  test("should start a new burst after a pause and report the paused one when the setting takes pauses", () => {
    const detector = new ScanDetector(OPTIONS);
    feed(detector, burst("ABCD", { suffix: null }));
    const verdict = detector.key({ key: "X", timeStamp: 15 + 36 });
    expect(verdict.scan).toMatchObject({ code: "ABCD", suffix: "none" });
    expect(verdict.isBurst).toBe(false);
    expect(detector.pending).toBe(1);
  });

  test("should drop a paused burst without reporting it when the setting needs a key", () => {
    const detector = new ScanDetector({ ...OPTIONS, suffix: "enter" });
    feed(detector, burst("ABCD", { suffix: null }));
    expect(detector.flush(100)).toBe(null);
    expect(detector.pending).toBe(0);
  });

  test("should not flush a burst that has not paused, nor an empty one", () => {
    const detector = new ScanDetector(OPTIONS);
    expect(detector.flush(1000)).toBe(null);
    feed(detector, burst("ABCD", { suffix: null }));
    expect(detector.flush(15 + 35)).toBe(null);
    expect(detector.pending).toBe(4);
    expect(detector.flush(15 + 36)?.code).toBe("ABCD");
  });

  test("should restart on a clock that goes back", () => {
    const detector = new ScanDetector(OPTIONS);
    feed(detector, burst("ABCD", { start: 100, suffix: null }));
    const verdict = detector.key({ key: "E", timeStamp: 50 });
    expect(verdict).toEqual({ scan: null, isBurst: false });
    expect(detector.pending).toBe(1);
    // An Enter before the last character is no suffix either.
    feed(detector, burst("FGH", { start: 52, gap: 1, suffix: null }));
    expect(detector.key({ key: "Enter", timeStamp: 40 }).scan).toBe(null);
  });

  test("should ignore passive keys inside a burst and report a paused burst on one", () => {
    const detector = new ScanDetector(OPTIONS);
    const keys: KeyInput[] = [
      { key: "A", timeStamp: 0 },
      { key: "Shift", timeStamp: 2 },
      { key: "B", timeStamp: 4 },
      { key: "CapsLock", timeStamp: 6 },
      { key: "Dead", timeStamp: 7 },
      { key: "Unidentified", timeStamp: 8 },
      { key: "C", timeStamp: 9 },
      { key: "D", timeStamp: 12 },
      { key: "Enter", timeStamp: 15 },
    ];
    const verdicts = feed(detector, keys);
    expect(verdicts[1]).toEqual({ scan: null, isBurst: true });
    expect(verdicts.at(-1)?.scan?.code).toBe("ABCD");

    feed(detector, burst("WXYZ", { start: 100, suffix: null }));
    const shift = detector.key({ key: "Shift", timeStamp: 200 });
    expect(shift.scan?.code).toBe("WXYZ");
    expect(shift.isBurst).toBe(false);
    expect(detector.key({ key: "Shift", timeStamp: 201 })).toEqual({
      scan: null,
      isBurst: false,
    });
  });

  test("should end a burst on a shortcut, a composition or another key, reporting it once paused", () => {
    for (const end of [
      { key: "c", ctrlKey: true },
      { key: "v", metaKey: true },
      { key: "a", isComposing: true },
      { key: "ArrowDown" },
      { key: "x", altKey: true },
      { key: undefined },
      { key: "" },
    ] as const) {
      const running = new ScanDetector(OPTIONS);
      feed(running, burst("ABCD", { suffix: null }));
      expect(running.key({ ...end, timeStamp: 20 })).toEqual({
        scan: null,
        isBurst: false,
      });
      expect(running.pending).toBe(0);

      const paused = new ScanDetector(OPTIONS);
      feed(paused, burst("ABCD", { suffix: null }));
      expect(paused.key({ ...end, timeStamp: 200 }).scan?.code).toBe("ABCD");
    }
  });

  test("should take a character typed with AltGr (Ctrl+Alt) as part of the burst", () => {
    const detector = new ScanDetector(OPTIONS);
    const keys: KeyInput[] = [
      { key: "A", timeStamp: 0 },
      { key: "@", timeStamp: 4, ctrlKey: true, altKey: true },
      { key: "B", timeStamp: 8 },
      { key: "C", timeStamp: 12 },
      { key: "Enter", timeStamp: 16 },
    ];
    expect(feed(detector, keys).at(-1)?.scan?.code).toBe("A@BC");
  });

  test("should start over on configure and on reset", () => {
    const detector = new ScanDetector(OPTIONS);
    feed(detector, burst("ABC", { suffix: null }));
    detector.configure({ ...OPTIONS, minLength: 2 });
    expect(detector.pending).toBe(0);
    expect(feed(detector, burst("AB")).at(-1)?.scan?.code).toBe("AB");
    feed(detector, burst("ABC", { suffix: null }));
    detector.reset();
    expect(detector.pending).toBe(0);
  });

  test("should read the Ctrl+] of a data matrix as its group separator", () => {
    const detector = new ScanDetector(OPTIONS);
    const verdicts = feed(detector, [
      ...burst("21A1", { suffix: null }),
      { key: "Control", timeStamp: 18, ctrlKey: true },
      { key: "]", timeStamp: 20, ctrlKey: true },
      ...burst("10B2", { start: 25 }),
    ]);
    expect(verdicts.slice(4, 6)).toEqual([
      { scan: null, isBurst: true },
      { scan: null, isBurst: true },
    ]);
    expect(verdicts.at(-1)?.scan?.code).toBe("21A1\u001D10B2");
  });

  test("should take a person's Ctrl+] as a shortcut, before a burst and after it paused", () => {
    const detector = new ScanDetector(OPTIONS);
    expect(detector.key({ key: "]", timeStamp: 0, ctrlKey: true })).toEqual({
      scan: null,
      isBurst: false,
    });
    expect(detector.pending).toBe(0);
    feed(detector, burst("KRT1", { start: 100, suffix: null }));
    expect(
      detector.key({ key: "Control", timeStamp: 500, ctrlKey: true })
    ).toMatchObject({ scan: { code: "KRT1", suffix: "none" }, isBurst: false });
    feed(detector, burst("KRT1", { start: 1000, suffix: null }));
    expect(
      detector.key({ key: "]", timeStamp: 900, ctrlKey: true }).isBurst
    ).toBe(false);
  });
});
