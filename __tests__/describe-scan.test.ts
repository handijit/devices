import { describe, expect, test } from "vitest";

import describeScan from "../lib/modules/describe-scan";
import { scanResult } from "./support/scan";

describe("describeScan", () => {
  test("should word the code, the speed, the duration and the suffix", () => {
    expect(
      describeScan(
        scanResult({
          code: "A B\t",
          suffix: "none",
          averageGapMs: 4.5,
          maxGapMs: 12,
          durationMs: 40,
          length: 4,
        })
      )
    ).toEqual({
      code: "“A·B⇥”",
      speed: "ortalama 4,5 ms, en uzun 12 ms",
      duration: "40 ms, 4 karakter",
      suffix: "Yok (bekleme ile algılandı)",
    });
  });

  test("should use the program's words where given", () => {
    const facts = describeScan(scanResult({ suffix: "tab" }), {
      test: {
        visible: (code) => `[${code}]`,
        suffixes: { enter: "Return", tab: "Tabulator", none: "Pause" },
      },
    });
    expect(facts.code).toBe("[KRT-001]");
    expect(facts.suffix).toBe("Tabulator");
    expect(facts.duration).toBe("30 ms, 7 karakter");
  });
});
