import { describe, expect, test } from "vitest";

import diagnoseScan from "../lib/modules/diagnose-scan";
import { scanResult } from "./support/scan";

const kinds = (...args: Parameters<typeof diagnoseScan>) =>
  diagnoseScan(...args);

describe("diagnoseScan", () => {
  test("should find a match", () => {
    expect(kinds(scanResult(), "KRT-001", 35)).toEqual([{ kind: "match" }]);
  });

  test("should trim the expected text and treat a blank one as none", () => {
    expect(kinds(scanResult(), "  KRT-001 ", 35)).toEqual([{ kind: "match" }]);
    expect(kinds(scanResult(), "   ", 35)).toEqual([]);
    expect(kinds(scanResult(), null, 35)).toEqual([]);
  });

  test("should tell a US scanner on Turkish Q and a Turkish Q scanner on US", () => {
    expect(kinds(scanResult({ code: "KRT*001" }), "KRT-001", 35)).toEqual([
      { kind: "layout-turkish-q", repaired: "KRT-001" },
    ]);
    expect(kinds(scanResult({ code: "KRT-001" }), "KRT*001", 35)).toEqual([
      { kind: "layout-us", repaired: "KRT*001" },
    ]);
  });

  test("should tell Caps Lock", () => {
    expect(kinds(scanResult({ code: "krt-001" }), "KRT-001", 35)).toEqual([
      { kind: "caps-lock" },
    ]);
  });

  test("should tell an extra prefix and an extra suffix", () => {
    expect(kinds(scanResult({ code: "]C1KRT-001" }), "KRT-001", 35)).toEqual([
      { kind: "extra-prefix", extra: "]C1" },
    ]);
    expect(kinds(scanResult({ code: "KRT-001\t" }), "KRT-001", 35)).toEqual([
      { kind: "extra-suffix", extra: "\t" },
      { kind: "unknown-characters", characters: "\t" },
    ]);
  });

  test("should count the characters missing from a code typed too fast", () => {
    expect(kinds(scanResult({ code: "KR-01" }), "KRT-001", 35)).toEqual([
      { kind: "missing-characters", missing: 2 },
    ]);
  });

  test("should call a shorter code that is not a subsequence a mismatch", () => {
    expect(kinds(scanResult({ code: "XY" }), "KRT-001", 35)).toEqual([
      { kind: "mismatch", expected: "KRT-001" },
    ]);
  });

  test("should tell another layout only when the label has digits and the digits are right", () => {
    expect(kinds(scanResult({ code: "KRT.001" }), "KRT-001", 35)).toEqual([
      { kind: "layout-other" },
    ]);
    // No digit in the label: nothing was right.
    expect(kinds(scanResult({ code: "ABCD" }), "WXYZ", 35)).toEqual([
      { kind: "mismatch", expected: "WXYZ" },
    ]);
    // Only digits: nothing else could be wrong.
    expect(kinds(scanResult({ code: "1235" }), "1234", 35)).toEqual([
      { kind: "mismatch", expected: "1234" },
    ]);
    // Digits differ.
    expect(kinds(scanResult({ code: "KRT.002" }), "KRT-001", 35)).toEqual([
      { kind: "mismatch", expected: "KRT-001" },
    ]);
    // Same digits, different length.
    expect(kinds(scanResult({ code: "KRT-0001" }), "KRT-001", 35)).toEqual([
      { kind: "mismatch", expected: "KRT-001" },
    ]);
  });

  test("should prove a layout mix-up from the scan alone, without a label", () => {
    expect(kinds(scanResult({ code: "KRT*001ç" }), null, 35)).toEqual([
      { kind: "layout-turkish-q", repaired: "KRT-001." },
    ]);
    // An asterisk alone proves nothing.
    expect(kinds(scanResult({ code: "KRT*001" }), null, 35)).toEqual([]);
  });

  test("should list each unexplained character once, Turkish letters explained", () => {
    expect(kinds(scanResult({ code: "\x02A\x02é😀\x7f" }), null, 35)).toEqual([
      { kind: "layout-turkish-q", repaired: "\x02A\x02~😀\x7f" },
      { kind: "unknown-characters", characters: "\x02😀\x7f" },
    ]);
  });

  test("should say how the scan ended", () => {
    expect(kinds(scanResult({ suffix: "none" }), null, 35)).toEqual([
      { kind: "no-suffix" },
    ]);
    expect(kinds(scanResult({ suffix: "tab" }), null, 35)).toEqual([
      { kind: "tab-suffix" },
    ]);
  });

  test("should warn when the slowest gap passes 70 % of the limit", () => {
    expect(kinds(scanResult({ maxGapMs: 24.5 }), null, 35)).toEqual([]);
    expect(kinds(scanResult({ maxGapMs: 24.6 }), null, 35)).toEqual([
      { kind: "slow", maxGapMs: 24.6 },
    ]);
    expect(kinds(scanResult({ maxGapMs: 100 }), null, NaN)).toEqual([]);
  });

  test("should give the findings in order: comparison, characters, suffix, speed", () => {
    expect(
      kinds(
        scanResult({ code: "x\x02", suffix: "tab", maxGapMs: 30 }),
        "KRT-001",
        35
      ).map((finding) => finding.kind)
    ).toEqual(["mismatch", "unknown-characters", "tab-suffix", "slow"]);
  });
});
