import { describe, expect, test } from "vitest";

import repairScannedCode from "../lib/modules/repair-scanned-code";

describe("repairScannedCode", () => {
  test("should be certain when a Turkish letter proves the mix-up", () => {
    expect(repairScannedCode("KRT*001ç")).toEqual({
      kind: "certain",
      code: "KRT-001.",
      layout: "turkish-q",
    });
  });

  test("should only offer a candidate for an asterisk, replacing every one", () => {
    expect(repairScannedCode("A*B*C")).toEqual({
      kind: "candidate",
      code: "A-B-C",
      layout: "turkish-q",
    });
  });

  test("should find nothing in a plain code", () => {
    expect(repairScannedCode("KRT-001")).toEqual({ kind: "none" });
    expect(repairScannedCode("")).toEqual({ kind: "none" });
  });
});
