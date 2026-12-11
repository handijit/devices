import DUMP_DEFAULTS from "./dump-defaults";

/**
 * Memory (batch) scanners. A scanner that stores codes while away from the computer sends them
 * back one of two ways: typed out as a keyboard, code after code with no pause a person could
 * make (the dump), or as a text file on a USB drive the scanner presents. The detector tells a
 * dump from live scanning by the gap between scans; the parser reads the file.
 *
 * Neither names a model: a dump is a run of scans closer together than a person can aim the
 * next label (`maxGapMs`), and the file is lines of delimited columns whose code and quantity
 * columns the program's device profile names. The defaults are starting points that the
 * model test (service engine §16.3) confirms per scanner.
 */

/** A finished scan and when it ended, in the timestamps of the keyboard events. */
type TimedScan = {
  code: string;
  /** When the scan ended (its last key or suffix), e.g. `KeyboardEvent.timeStamp`. */
  at: number;
  /** From its first character to its end (`ScanResult.durationMs`); default 0. */
  durationMs?: number;
};

/** What the detector made of the scans. */
type DumpEvent =
  | { kind: "live"; code: string; at: number }
  | { kind: "dump"; scans: { code: string; at: number }[] };

/** Options of `createDumpDetector`. */
type DumpDetectorOptions = {
  /**
   * The longest pause, from one scan's end to the next one's start, inside a dump. A person
   * aiming at the next label takes longer. Default 250 ms.
   */
  maxGapMs?: number;
  /** The fewest scans that make a dump; a shorter quick run is live scanning. Default 3. */
  minScans?: number;
};

/** Tells a memory scanner's dump from live scans. */
type DumpDetector = {
  /** A scan; the events it settled (a live scan it proved alone, a dump it ended). */
  push: (scan: TimedScan) => DumpEvent[];
  /**
   * The events settled by `now` (no scan since `maxGapMs`). A consumer calls it from a timer
   * set after each push, so a live scan waits `maxGapMs` before it is reported.
   */
  flush: (now: number) => DumpEvent[];
  /** Scans waiting to be settled. */
  readonly pending: number;
  reset: () => void;
};

/** Tells a memory scanner's dump from live scans by the gap between them. */
const createDumpDetector = ({
  maxGapMs = DUMP_DEFAULTS.maxGapMs,
  minScans = DUMP_DEFAULTS.minScans,
}: DumpDetectorOptions = {}): DumpDetector => {
  let run: { code: string; at: number }[] = [];

  const settle = (): DumpEvent[] => {
    const scans = run;
    run = [];
    if (scans.length >= minScans) return [{ kind: "dump", scans }];
    return scans.map(({ code, at }) => ({ kind: "live", code, at }));
  };

  return {
    push: ({ code, at, durationMs = 0 }) => {
      const last = run.at(-1);
      const events =
        last !== undefined && at - durationMs - last.at > maxGapMs
          ? settle()
          : [];
      run.push({ code, at });
      return events;
    },
    flush: (now) => {
      const last = run.at(-1);
      return last !== undefined && now - last.at >= maxGapMs ? settle() : [];
    },
    get pending() {
      return run.length;
    },
    reset: () => {
      run = [];
    },
  };
};

export type { DumpDetector, DumpDetectorOptions, DumpEvent, TimedScan };
export default createDumpDetector;
