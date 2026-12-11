import { describe, expect, test } from "vitest";

import parseScannerDumpFile from "../lib/modules/parse-scanner-dump-file";

describe("parseScannerDumpFile", () => {
  test("should read codes with quantities, summing them per code in first-seen order", () => {
    expect(parseScannerDumpFile("A;2\nB;1,5\nA;3\n")).toEqual({
      rows: [
        { line: 1, code: "A", quantity: 2 },
        { line: 2, code: "B", quantity: 1.5 },
        { line: 3, code: "A", quantity: 3 },
      ],
      totals: [
        { code: "A", quantity: 5 },
        { code: "B", quantity: 1.5 },
      ],
      skipped: [],
    });
  });

  test("should round the sums to a millionth", () => {
    expect(parseScannerDumpFile("K\t0.1\nK\t0.2").totals).toEqual([
      { code: "K", quantity: 0.3 },
    ]);
  });

  test("should take the first of tab, semicolon and comma found, or the one given", () => {
    expect(parseScannerDumpFile("A,1;2\nB,3").rows[0]).toEqual({
      line: 1,
      code: "A,1",
      quantity: 2,
    });
    expect(
      parseScannerDumpFile("A,1;2", { delimiter: "," }).rows[0]
    ).toMatchObject({ code: "A", quantity: 1 });
    // No separator at all: one column per line.
    expect(parseScannerDumpFile("A\nB").rows).toEqual([
      { line: 1, code: "A", quantity: 1 },
      { line: 2, code: "B", quantity: 1 },
    ]);
  });

  test("should count 1 where the second column holds no positive number", () => {
    expect(
      parseScannerDumpFile("A;2026-11-14\nB;0\nC;-2\nD;").rows.map(
        (row) => row.quantity
      )
    ).toEqual([1, 1, 1, 1]);
  });

  test("should skip the header, blank lines, a byte order mark and lines without a code", () => {
    expect(
      parseScannerDumpFile("﻿Code;Qty\r\n\r\nA;2\r ;3\n  \n", {
        hasHeader: true,
      })
    ).toEqual({
      rows: [{ line: 3, code: "A", quantity: 2 }],
      totals: [{ code: "A", quantity: 2 }],
      skipped: [{ line: 4, text: " ;3", reason: "no-code" }],
    });
  });

  test("should read a fixed quantity column and skip a line whose quantity is bad", () => {
    expect(
      parseScannerDumpFile("x;A;2\nx;B;0\nx;C", {
        codeColumn: 1,
        quantityColumn: 2,
      })
    ).toEqual({
      rows: [{ line: 1, code: "A", quantity: 2 }],
      totals: [{ code: "A", quantity: 2 }],
      skipped: [
        { line: 2, text: "x;B;0", reason: "bad-quantity" },
        { line: 3, text: "x;C", reason: "bad-quantity" },
      ],
    });
  });

  test("should count each line 1 without a quantity column, and look for none beside a later code column", () => {
    expect(
      parseScannerDumpFile("A;5\nA;5", { quantityColumn: null }).totals
    ).toEqual([{ code: "A", quantity: 2 }]);
    expect(
      parseScannerDumpFile("5;A", { codeColumn: 1 }).rows[0]
    ).toMatchObject({ code: "A", quantity: 1 });
  });

  test("should skip a line too short to have the code column", () => {
    expect(parseScannerDumpFile("A;1", { codeColumn: 2 }).skipped).toEqual([
      { line: 1, text: "A;1", reason: "no-code" },
    ]);
  });

  test("should read an empty file as nothing", () => {
    expect(parseScannerDumpFile("")).toEqual({
      rows: [],
      totals: [],
      skipped: [],
    });
  });
});
