import { SUFFIX_SETTINGS } from "../constants/scanner.constants";
import SCANNER_DEFAULTS from "./scanner-defaults";
import SCANNER_LIMITS from "./scanner-limits";
import type { ScannerSettings, ScanSuffixSetting } from "../types/scanner";

const intWithin = (
  value: unknown,
  { min, max }: { min: number; max: number },
  fallback: number
): number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= min &&
  value <= max
    ? value
    : fallback;

/**
 * Stored scanner settings as the detector takes them: each field that is valid is kept, each
 * that is missing or out of range takes its default. Extra fields (a program's own, such as
 * what a scan outside a field does) are left out; the stored value itself is never changed.
 */
const normalizeScannerSettings = (value: unknown): ScannerSettings => {
  const input =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {};
  return {
    minLength: intWithin(
      input.minLength,
      SCANNER_LIMITS.minLength,
      SCANNER_DEFAULTS.minLength
    ),
    maxInterKeyMs: intWithin(
      input.maxInterKeyMs,
      SCANNER_LIMITS.maxInterKeyMs,
      SCANNER_DEFAULTS.maxInterKeyMs
    ),
    suffix: SUFFIX_SETTINGS.includes(input.suffix as ScanSuffixSetting)
      ? (input.suffix as ScanSuffixSetting)
      : SCANNER_DEFAULTS.suffix,
    repairLayout:
      typeof input.repairLayout === "boolean"
        ? input.repairLayout
        : SCANNER_DEFAULTS.repairLayout,
  };
};

export default normalizeScannerSettings;
