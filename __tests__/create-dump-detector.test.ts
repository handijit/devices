import { describe, expect, test } from "vitest";

import createDumpDetector from "../lib/modules/create-dump-detector";
import DUMP_DEFAULTS from "../lib/modules/dump-defaults";

describe("DUMP_DEFAULTS", () => {
  test("should be 250 ms and 3 scans, frozen", () => {
    expect(DUMP_DEFAULTS).toEqual({ maxGapMs: 250, minScans: 3 });
    expect(Object.isFrozen(DUMP_DEFAULTS)).toBe(true);
  });
});

describe("createDumpDetector", () => {
  test("should report a quick run of three scans as one dump once it pauses", () => {
    const detector = createDumpDetector();
    expect(detector.push({ code: "A", at: 100 })).toEqual([]);
    expect(detector.push({ code: "B", at: 200 })).toEqual([]);
    expect(detector.push({ code: "C", at: 450 })).toEqual([]);
    expect(detector.pending).toBe(3);
    expect(detector.flush(699)).toEqual([]);
    expect(detector.flush(700)).toEqual([
      {
        kind: "dump",
        scans: [
          { code: "A", at: 100 },
          { code: "B", at: 200 },
          { code: "C", at: 450 },
        ],
      },
    ]);
    expect(detector.pending).toBe(0);
  });

  test("should report a short run as live scans, settled by the next scan after a pause", () => {
    const detector = createDumpDetector();
    detector.push({ code: "A", at: 0 });
    detector.push({ code: "B", at: 100 });
    expect(detector.push({ code: "C", at: 1000 })).toEqual([
      { kind: "live", code: "A", at: 0 },
      { kind: "live", code: "B", at: 100 },
    ]);
    expect(detector.pending).toBe(1);
  });

  test("should measure the gap from a scan's end to the next one's start", () => {
    const detector = createDumpDetector({ minScans: 2 });
    detector.push({ code: "A", at: 0 });
    // Ended at 400 after 200 ms of typing: it started 200 ms after A ended.
    expect(detector.push({ code: "B", at: 400, durationMs: 200 })).toEqual([]);
    expect(detector.flush(1000)).toEqual([
      {
        kind: "dump",
        scans: [
          { code: "A", at: 0 },
          { code: "B", at: 400 },
        ],
      },
    ]);
  });

  test("should take its own gap and run length", () => {
    const detector = createDumpDetector({ maxGapMs: 50, minScans: 1 });
    detector.push({ code: "A", at: 0 });
    expect(detector.push({ code: "B", at: 51 })).toEqual([
      { kind: "dump", scans: [{ code: "A", at: 0 }] },
    ]);
  });

  test("should flush nothing when empty and forget everything on reset", () => {
    const detector = createDumpDetector();
    expect(detector.flush(1e9)).toEqual([]);
    detector.push({ code: "A", at: 0 });
    detector.reset();
    expect(detector.pending).toBe(0);
    expect(detector.flush(1e9)).toEqual([]);
  });
});
