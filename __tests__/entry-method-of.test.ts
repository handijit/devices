import { describe, expect, test } from "vitest";

import entryMethodOf from "../lib/modules/entry-method-of";

describe("entryMethodOf", () => {
  test("should call a fast burst sent by a quick Enter scanned", () => {
    expect(entryMethodOf([0, 5, 10, 15], "ABCD", 25)).toBe("scanned");
  });

  test("should accept gaps up to maxInterKeyMs and the Enter within twice that", () => {
    expect(entryMethodOf([0, 35, 70], "ABC", 140)).toBe("scanned");
    expect(entryMethodOf([0, 36, 70], "ABC", 80)).toBe("typed");
    expect(entryMethodOf([0, 35, 70], "ABC", 141)).toBe("typed");
    expect(entryMethodOf([0, 35, 70], "ABC", 69)).toBe("typed");
  });

  test("should follow the configured limit and minimum length", () => {
    expect(entryMethodOf([0, 50, 100], "ABC", 200, { maxInterKeyMs: 50 })).toBe(
      "scanned"
    );
    expect(entryMethodOf([0, 5], "AB", 10)).toBe("typed");
    expect(entryMethodOf([0, 5], "AB", 10, { minLength: 2 })).toBe("scanned");
  });

  test("should call a pasted or edited code typed: one key time per character", () => {
    expect(entryMethodOf([], "ABCD", 0)).toBe("typed");
    expect(entryMethodOf([0, 5, 10], "ABCD", 20)).toBe("typed");
    expect(entryMethodOf([0, 5, 10, 15, 20], "ABCD", 30)).toBe("typed");
  });

  test("should count an astral character as one key", () => {
    expect(entryMethodOf([0, 5, 10], "A😀B", 20)).toBe("scanned");
  });

  test("should call keys out of order typed", () => {
    expect(entryMethodOf([0, 10, 5], "ABC", 20)).toBe("typed");
  });

  test("should call an Enter without a time typed", () => {
    expect(entryMethodOf([0, 5, 10], "ABC", NaN)).toBe("typed");
  });
});
