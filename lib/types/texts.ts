import type { ScanSuffix } from "./scanner";

/**
 * Every word the package can put in front of a user, in Turkish (the trade's own words): the
 * scanner test's findings and facts, and the serial port's errors. A program overrides a group
 * or a single text by passing `texts` (see `mergeDevicesTexts`); nothing here names a program
 * or a screen.
 */
type DevicesTexts = {
  findings: {
    match: string;
    mismatch: (expected: string) => string;
    layoutTurkishQ: (repaired: string) => string;
    layoutUs: (repaired: string) => string;
    layoutOther: string;
    capsLock: string;
    extraPrefix: (extra: string) => string;
    extraSuffix: (extra: string) => string;
    missing: (count: number) => string;
    noSuffix: string;
    tabSuffix: string;
    slow: (maxGapMs: number) => string;
    unknown: (characters: string) => string;
  };
  test: {
    visible: (code: string) => string;
    speedValue: (averageMs: number, maxMs: number) => string;
    durationValue: (ms: number, length: number) => string;
    suffixes: Record<ScanSuffix, string>;
  };
  serial: {
    notSupported: string;
    notAllowed: string;
    openFailed: string;
    readFailed: string;
    writeFailed: string;
    disconnected: string;
  };
};

/** Overrides per group: a group given replaces only the texts it names. */
type DevicesTextsOverrides = {
  [Group in keyof DevicesTexts]?: Partial<DevicesTexts[Group]>;
};

export type { DevicesTexts, DevicesTextsOverrides };
