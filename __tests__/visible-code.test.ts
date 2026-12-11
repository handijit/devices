import { describe, expect, test } from "vitest";

import visibleCode from "../lib/modules/visible-code";

describe("visibleCode", () => {
  test("should show Tab, space and control characters as signs", () => {
    expect(visibleCode("A\tB C\x02\x00\x1f\x7f")).toBe(
      "A⇥B·C\\x02\\x00\\x1f\\x7f"
    );
  });

  test("should keep printable text, Turkish letters and astral characters", () => {
    expect(visibleCode("KRT-001ığ😀")).toBe("KRT-001ığ😀");
    expect(visibleCode("")).toBe("");
  });
});
