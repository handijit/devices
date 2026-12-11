import { describe, expect, test } from "vitest";

import hasTurkishOnlyCharacter from "../lib/modules/has-turkish-only-character";

describe("hasTurkishOnlyCharacter", () => {
  test.each([..."ıİğĞüÜşŞöÖçÇé"])("should find %s", (character) => {
    expect(hasTurkishOnlyCharacter(`AB${character}1`)).toBe(true);
  });

  test("should find none in ASCII or in an empty code", () => {
    expect(hasTurkishOnlyCharacter("KRT-001*/.")).toBe(false);
    expect(hasTurkishOnlyCharacter("")).toBe(false);
  });
});
