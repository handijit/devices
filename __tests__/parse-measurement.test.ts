import { describe, expect, test } from "vitest";

import parseMeasurement from "../lib/modules/parse-measurement";

describe("parseMeasurement", () => {
  test.each([
    ["125", { value: 125, unit: null }],
    ["125 µm", { value: 125, unit: "um" }],
    ["125μm", { value: 125, unit: "um" }],
    ["0,125mm", { value: 0.125, unit: "mm" }],
    ["4.9 mil", { value: 4.9, unit: "mil" }],
    ["4.9 MILS", { value: 4.9, unit: "mil" }],
    ["-3.5°C", { value: -3.5, unit: "°c" }],
    ["+ 12 %", { value: 12, unit: "%" }],
    [".5", { value: 0.5, unit: null }],
    [",5 g/m2", { value: 0.5, unit: "g/m2" }],
    ["  95\r", { value: 95, unit: null }],
  ])("should read %j", (text, expected) => {
    expect(parseMeasurement(text)).toEqual(expected);
  });

  test("should give the default unit to a reading that names none", () => {
    expect(parseMeasurement("95", { defaultUnit: "um" })).toEqual({
      value: 95,
      unit: "um",
    });
    expect(parseMeasurement("95 mm", { defaultUnit: "um" })?.unit).toBe("mm");
  });

  test("should never give a negative zero", () => {
    expect(Object.is(parseMeasurement("-0")?.value, 0)).toBe(true);
  });

  test.each([
    "",
    "abc",
    "1.2.3",
    "12 3",
    "--1",
    "5 m m",
    "Infinity",
    "NaN",
    "1,000.5",
  ])("should give null for %j", (text) => {
    expect(parseMeasurement(text)).toBe(null);
  });
});
