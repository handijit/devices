import { describe, expect, test } from "vitest";

import normalizeScannerSettings from "../lib/modules/normalize-scanner-settings";
import SCANNER_DEFAULTS from "../lib/modules/scanner-defaults";
import SCANNER_LIMITS from "../lib/modules/scanner-limits";

describe("SCANNER_DEFAULTS and SCANNER_LIMITS", () => {
  test("should hold the stored setting's defaults and ranges, frozen", () => {
    expect(SCANNER_DEFAULTS).toEqual({
      minLength: 4,
      maxInterKeyMs: 35,
      suffix: "any",
      repairLayout: true,
    });
    expect(SCANNER_LIMITS).toEqual({
      minLength: { min: 2, max: 32 },
      maxInterKeyMs: { min: 10, max: 150 },
    });
    expect(Object.isFrozen(SCANNER_DEFAULTS)).toBe(true);
    expect(Object.isFrozen(SCANNER_LIMITS.minLength)).toBe(true);
  });
});

describe("normalizeScannerSettings", () => {
  test("should keep every valid field and drop a program's own", () => {
    expect(
      normalizeScannerSettings({
        minLength: 2,
        maxInterKeyMs: 150,
        suffix: "tab",
        repairLayout: false,
        outsideField: "open",
      })
    ).toEqual({
      minLength: 2,
      maxInterKeyMs: 150,
      suffix: "tab",
      repairLayout: false,
    });
  });

  test.each([undefined, null, 3, "x", [], {}])(
    "should give the defaults for %j",
    (value) => {
      expect(normalizeScannerSettings(value)).toEqual(SCANNER_DEFAULTS);
    }
  );

  test("should take the default for each field missing or out of range", () => {
    for (const minLength of [1, 33, 4.5, NaN, Infinity, "4", -0])
      expect(normalizeScannerSettings({ minLength }).minLength).toBe(4);
    expect(normalizeScannerSettings({ minLength: 32 }).minLength).toBe(32);
    for (const maxInterKeyMs of [9, 151, 35.5, NaN, null])
      expect(normalizeScannerSettings({ maxInterKeyMs }).maxInterKeyMs).toBe(
        35
      );
    expect(normalizeScannerSettings({ maxInterKeyMs: 10 }).maxInterKeyMs).toBe(
      10
    );
    for (const suffix of ["none", "ENTER", 1, null])
      expect(normalizeScannerSettings({ suffix }).suffix).toBe("any");
    expect(normalizeScannerSettings({ suffix: "enter" }).suffix).toBe("enter");
    for (const repairLayout of ["true", 0, null])
      expect(normalizeScannerSettings({ repairLayout }).repairLayout).toBe(
        true
      );
  });

  test("should never change the stored value", () => {
    const stored = Object.freeze({ minLength: 99, suffix: "tab" });
    expect(normalizeScannerSettings(stored).suffix).toBe("tab");
    expect(stored).toEqual({ minLength: 99, suffix: "tab" });
  });
});
