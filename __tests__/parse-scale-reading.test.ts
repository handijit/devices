import { describe, expect, test } from "vitest";

import parseScaleReading from "../lib/modules/parse-scale-reading";

describe("parseScaleReading", () => {
  test("should read status, mode and weight", () => {
    expect(parseScaleReading("ST,GS,+0001.234kg")).toEqual({
      kind: "weight",
      value: 1.234,
      unit: "kg",
      grams: 1234,
      stability: "stable",
      mode: "gross",
    });
    expect(parseScaleReading("US,NT,-   0.150 kg")).toEqual({
      kind: "weight",
      value: -0.15,
      unit: "kg",
      grams: -150,
      stability: "unstable",
      mode: "net",
    });
  });

  test("should read every mode name, in any case", () => {
    expect(parseScaleReading("gw,1")).toMatchObject({ mode: "gross" });
    expect(parseScaleReading("NW,1")).toMatchObject({ mode: "net" });
    expect(parseScaleReading("TR,1")).toMatchObject({ mode: "tare" });
    expect(parseScaleReading("st,tr,1")).toMatchObject({
      stability: "stable",
      mode: "tare",
    });
  });

  test("should read the weight alone, with a decimal comma or without a unit", () => {
    expect(parseScaleReading("+001.234kg")).toMatchObject({
      value: 1.234,
      stability: "unknown",
      mode: null,
    });
    expect(parseScaleReading("   1.234 kg")).toMatchObject({ grams: 1234 });
    expect(parseScaleReading("1,234 kg")).toMatchObject({ value: 1.234 });
    expect(parseScaleReading("12")).toMatchObject({ value: 12, unit: "kg" });
    expect(parseScaleReading("12", { defaultUnit: "g" })).toMatchObject({
      unit: "g",
      grams: 12,
    });
  });

  test("should convert pounds, ounces and grams to grams, to three decimals", () => {
    expect(parseScaleReading("1 lb")).toMatchObject({ grams: 453.592 });
    expect(parseScaleReading("2 OZ")).toMatchObject({
      unit: "oz",
      grams: 56.699,
    });
    expect(parseScaleReading("0.0004 g")).toMatchObject({ grams: 0 });
  });

  test("should never give a negative zero", () => {
    expect(parseScaleReading("-0.000kg")).toMatchObject({ value: 0, grams: 0 });
    expect(parseScaleReading("-0.0001 g")).toMatchObject({ grams: 0 });
  });

  test("should drop STX, ETX and other framing bytes", () => {
    expect(parseScaleReading("\x02ST,GS,+0001.234kg\x03\r")).toMatchObject({
      grams: 1234,
    });
  });

  test("should read an overload wherever its status comes", () => {
    expect(parseScaleReading("OL,GS,+------kg")).toEqual({ kind: "overload" });
    expect(parseScaleReading("GS,ol,1")).toEqual({ kind: "overload" });
  });

  test("should give null for a line with no readable weight", () => {
    for (const line of [
      "",
      "   ",
      "ST,GS",
      "+------kg",
      "ST,GS,12 ton",
      "1.2.3",
      "XX,1",
      "OL",
      "toString,1",
      "__proto__,1",
    ])
      expect(parseScaleReading(line)).toBe(null);
  });
});
