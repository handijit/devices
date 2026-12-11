import { describe, expect, test } from "vitest";

import fromTurkishQ from "../lib/modules/from-turkish-q";
import { TURKISH_Q, US } from "./support/layouts";

describe("fromTurkishQ", () => {
  test("should read every differing key back to the US character", () => {
    expect(fromTurkishQ(TURKISH_Q)).toBe(US);
  });

  test("should keep digits, capitals and characters on the same key", () => {
    expect(fromTurkishQ("KRT 2026 !%")).toBe("KRT 2026 !%");
    expect(fromTurkishQ("")).toBe("");
  });

  test("should read a whole code key by key", () => {
    expect(fromTurkishQ("KRT*001çşı")).toBe("KRT-001.;i");
  });

  test("should keep an astral character whole", () => {
    expect(fromTurkishQ("a😀ı")).toBe("a😀i");
  });
});
