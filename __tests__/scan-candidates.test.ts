import { describe, expect, test } from "vitest";

import scanCandidates from "../lib/modules/scan-candidates";

describe("scanCandidates", () => {
  test("should try the trimmed code first, then its repair", () => {
    expect(scanCandidates("  KRT*001 ")).toEqual(["KRT*001", "KRT-001"]);
    expect(scanCandidates("ABCı")).toEqual(["ABCı", "ABCi"]);
  });

  test("should give the code alone when nothing is to repair", () => {
    expect(scanCandidates("KRT-001")).toEqual(["KRT-001"]);
  });

  test("should give the code alone when the setting turns repair off", () => {
    expect(scanCandidates("KRT*001", { repairLayout: false })).toEqual([
      "KRT*001",
    ]);
    expect(scanCandidates("KRT*001", { repairLayout: true })).toEqual([
      "KRT*001",
      "KRT-001",
    ]);
  });
});
