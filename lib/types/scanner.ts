/** The key a scanner sent after a code: Enter, Tab, or nothing (the scan ended on a pause). */
type ScanSuffix = "enter" | "tab" | "none";

/** Which ending makes a scan: Enter, Tab, or any of Enter, Tab and a pause. */
type ScanSuffixSetting = "enter" | "tab" | "any";

/** A finished scan with its measured speed. */
type ScanResult = {
  code: string;
  suffix: ScanSuffix;
  /** From the first character to the suffix (or the last character). */
  durationMs: number;
  averageGapMs: number;
  maxGapMs: number;
  length: number;
};

/** How a scanner is told from a person. */
type ScanDetectorOptions = {
  /** Shorter bursts are taken as typing. */
  minLength: number;
  /** The longest pause between two characters of one scan. */
  maxInterKeyMs: number;
  suffix: ScanSuffixSetting;
};

/** One key press, as a `KeyboardEvent` carries it. */
type KeyInput = {
  /**
   * `KeyboardEvent.key`. Typed loosely on purpose: Chromium fires a `keydown` without `key`
   * when an autofill suggestion is picked, and such a press must not throw.
   */
  key: string | undefined;
  /** `KeyboardEvent.code`: finds a scanner's Ctrl+] under a layout that names the key otherwise. */
  code?: string;
  timeStamp: number;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  isComposing?: boolean;
};

/** What the detector made of one key press. */
type KeyVerdict = {
  /** A finished scan (the burst before this key, ended by a pause, or ended by this key). */
  scan: ScanResult | null;
  /** This key is part of a fast burst: a page may keep it from reaching a button. */
  isBurst: boolean;
};

/**
 * The scanner settings a program stores and shows (Settings › Devices). Field names, ranges
 * and defaults are those of Stok Takip Programı's `devices.scanner` setting.
 */
type ScannerSettings = {
  /** 2–32; default 4. */
  minLength: number;
  /** 10–150 ms; default 35. */
  maxInterKeyMs: number;
  /** Default `any`. */
  suffix: ScanSuffixSetting;
  /** Read a code typed under the wrong keyboard layout back when unambiguous; default true. */
  repairLayout: boolean;
};

/** How a code reached a field: a scanner's burst or a person's hand. */
type EntryMethod = "scanned" | "typed";

/** How a scanner's burst is told from typing in a field. */
type EntryMethodOptions = {
  /**
   * The longest gap between two characters of a scan; the Enter that sends it may come after
   * twice this (as the detector allows). Default 35 ms, as `SCANNER_DEFAULTS`; pass the
   * program's scanner setting so that a field and the global scan agree.
   */
  maxInterKeyMs?: number;
  /** Shorter codes count as typed. Default 3. */
  minLength?: number;
};

export type {
  EntryMethod,
  EntryMethodOptions,
  KeyInput,
  KeyVerdict,
  ScanDetectorOptions,
  ScannerSettings,
  ScanResult,
  ScanSuffix,
  ScanSuffixSetting,
};
