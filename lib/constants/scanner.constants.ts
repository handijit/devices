import type { ScanSuffixSetting } from "../types/scanner";

/** Keys a scanner presses between characters without meaning anything (Shift for capitals). */
const PASSIVE_KEYS: ReadonlySet<string> = new Set([
  "Shift",
  "CapsLock",
  "Dead",
  "Unidentified",
]);

/** Ends a variable-length field of a GS1 code (a data matrix's batch or serial number). */
const GROUP_SEPARATOR = "\u001D";

/** Some scanners pause a little before the suffix: this many gaps is still the same scan. */
const SUFFIX_GAP_FACTOR = 2;

/** The suffix settings a stored value may hold. */
const SUFFIX_SETTINGS: readonly ScanSuffixSetting[] = ["enter", "tab", "any"];

/** `entryMethodOf`'s shortest scanned code. */
const DEFAULT_ENTRY_MIN_LENGTH = 3;

export {
  GROUP_SEPARATOR,
  DEFAULT_ENTRY_MIN_LENGTH,
  PASSIVE_KEYS,
  SUFFIX_GAP_FACTOR,
  SUFFIX_SETTINGS,
};
