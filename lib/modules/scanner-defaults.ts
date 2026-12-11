import type { ScannerSettings } from "../types/scanner";

/**
 * A scanner types a character every 2–20 ms; people rarely type two keys within 35 ms. These
 * are the defaults of Stok Takip Programı's stored `devices.scanner` setting.
 */
const SCANNER_DEFAULTS: Readonly<ScannerSettings> = Object.freeze({
  minLength: 4,
  maxInterKeyMs: 35,
  suffix: "any",
  repairLayout: true,
});

export default SCANNER_DEFAULTS;
