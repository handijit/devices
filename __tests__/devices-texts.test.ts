import { describe, expect, test } from "vitest";

import DEVICES_TEXTS from "../lib/modules/devices-texts";

describe("DEVICES_TEXTS", () => {
  test("should word every finding in Turkish, numbers in the Turkish format", () => {
    const words = DEVICES_TEXTS.findings;
    expect(words.mismatch("KRT-001")).toContain("(KRT-001)");
    expect(words.layoutTurkishQ("A-1")).toContain("“A-1”");
    expect(words.layoutUs("A*1")).toContain("“A*1”");
    expect(words.extraPrefix("]C1")).toContain("“]C1”");
    expect(words.extraSuffix("\t")).toContain("“\t”");
    expect(words.missing(2)).toMatch(/^2 karakter eksik/);
    expect(words.slow(1234.5)).toContain("1.234,5 ms");
    expect(words.unknown("\x02")).toContain("(\x02)");
    for (const text of [
      words.match,
      words.layoutOther,
      words.capsLock,
      words.noSuffix,
      words.tabSuffix,
    ])
      expect(text.length).toBeGreaterThan(20);
  });

  test("should word a test scan's facts", () => {
    const words = DEVICES_TEXTS.test;
    expect(words.visible("A·B")).toBe("“A·B”");
    expect(words.speedValue(4.5, 1200)).toBe(
      "ortalama 4,5 ms, en uzun 1.200 ms"
    );
    expect(words.durationValue(30, 7)).toBe("30 ms, 7 karakter");
    expect(words.suffixes).toEqual({
      enter: "Enter",
      tab: "Tab",
      none: "Yok (bekleme ile algılandı)",
    });
  });

  test("should hold one sentence per serial failure", () => {
    expect(Object.keys(DEVICES_TEXTS.serial).sort()).toEqual([
      "disconnected",
      "notAllowed",
      "notSupported",
      "openFailed",
      "readFailed",
      "writeFailed",
    ]);
  });
});
