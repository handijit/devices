import { describe, expect, test } from "vitest";

import readPlateFromText from "../lib/modules/read-plate-from-text";

const TURKISH_PLATE = /^(0[1-9]|[1-7]\d|8[01])[A-Z]{1,3}\d{2,5}$/;
const isPlate = (key: string): boolean => TURKISH_PLATE.test(key);

describe("readPlateFromText", () => {
  test("should find the plate in a camera's file name", () => {
    expect(
      readPlateFromText("20261114_083015_34ABC123_lane1.jpg", { isPlate })
    ).toBe("34ABC123");
  });

  test("should join up to three adjacent pieces, upper-cased", () => {
    expect(readPlateFromText("34 abc 123", { isPlate })).toBe("34ABC123");
    expect(readPlateFromText("lane-06-dk-1234.png", { isPlate })).toBe(
      "06DK1234"
    );
    expect(readPlateFromText("34 abc 123", { isPlate, maxPieces: 2 })).toBe(
      null
    );
  });

  test("should upper-case by the locale-independent rule", () => {
    expect(readPlateFromText("34 ist 99", { isPlate })).toBe("34IST99");
  });

  test("should give null when no piece is a plate", () => {
    expect(readPlateFromText("", { isPlate })).toBe(null);
    expect(readPlateFromText("no plate here.txt", { isPlate })).toBe(null);
    expect(readPlateFromText("34ABC123", { isPlate, maxPieces: 0 })).toBe(null);
  });

  test("should ask the check about each candidate in order from the left", () => {
    const asked: string[] = [];
    readPlateFromText("a_b_c", {
      isPlate: (key) => {
        asked.push(key);
        return false;
      },
    });
    expect(asked).toEqual(["A", "AB", "ABC", "B", "BC", "C"]);
  });
});
