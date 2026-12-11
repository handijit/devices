import { describe, expect, test } from "vitest";

import toMicrometres from "../lib/modules/to-micrometres";

describe("toMicrometres", () => {
  test("should convert micrometres, millimetres and mils, to 0.001", () => {
    expect(toMicrometres({ value: 125, unit: "um" })).toBe(125);
    expect(toMicrometres({ value: 0.125, unit: "mm" })).toBe(125);
    expect(toMicrometres({ value: 4.9, unit: "mil" })).toBe(124.46);
    expect(toMicrometres({ value: 0.0000001, unit: "mm" })).toBe(0);
  });

  test("should never give a negative zero", () => {
    expect(Object.is(toMicrometres({ value: -0.0000001, unit: "mm" }), 0)).toBe(
      true
    );
  });

  test("should give null for another unit or none", () => {
    expect(toMicrometres({ value: 1, unit: "°c" })).toBe(null);
    expect(toMicrometres({ value: 1, unit: null })).toBe(null);
    expect(toMicrometres({ value: 1, unit: "constructor" })).toBe(null);
  });
});
