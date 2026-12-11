import { describe, expect, test } from "vitest";

import createLineDecoder from "../lib/modules/create-line-decoder";

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

describe("createLineDecoder", () => {
  test("should give lines ended by CR, LF and CR LF", () => {
    const decoder = createLineDecoder();
    expect(decoder.push(bytes("A\rB\nC\r\nD"))).toEqual(["A", "B", "C"]);
    expect(decoder.flush()).toEqual(["D"]);
    expect(decoder.flush()).toEqual([]);
  });

  test("should join lines and characters split across chunks", () => {
    const decoder = createLineDecoder();
    const all = bytes("Ağırlık 1,5 kg\r\nİkinci\r\n");
    const lines = [...all].flatMap((byte) => decoder.push(Uint8Array.of(byte)));
    expect(lines).toEqual(["Ağırlık 1,5 kg", "İkinci"]);
    expect(decoder.flush()).toEqual([]);
  });

  test("should hold a CR at the end of a chunk until it knows whether LF follows", () => {
    const decoder = createLineDecoder({ skipEmpty: false });
    expect(decoder.push(bytes("A\r"))).toEqual([]);
    expect(decoder.push(bytes("\nB\r"))).toEqual(["A"]);
    expect(decoder.push(bytes("C"))).toEqual(["B"]);
    expect(decoder.push(bytes("\r"))).toEqual([]);
    expect(decoder.flush()).toEqual(["C"]);
  });

  test("should leave empty lines out unless asked to keep them", () => {
    expect(createLineDecoder().push(bytes("\n\nA\n\r\n"))).toEqual(["A"]);
    expect(
      createLineDecoder({ skipEmpty: false }).push(bytes("\n\nA\n"))
    ).toEqual(["", "", "A"]);
    expect(createLineDecoder({ skipEmpty: false }).flush()).toEqual([""]);
  });

  test("should decode another encoding", () => {
    const decoder = createLineDecoder({ encoding: "windows-1254" });
    // 0xFD is ı and 0xF0 is ğ in Windows-1254 (Turkish).
    expect(decoder.push(Uint8Array.of(0x61, 0xfd, 0xf0, 0x0a))).toEqual([
      "aığ",
    ]);
  });

  test("should refuse an encoding TextDecoder does not know", () => {
    expect(() => createLineDecoder({ encoding: "nope" })).toThrow(RangeError);
  });

  test("should replace bytes that are not UTF-8", () => {
    expect(createLineDecoder().push(Uint8Array.of(0x41, 0xff, 0x0a))).toEqual([
      "A�",
    ]);
  });

  test("should drop a line longer than maxLineLength, whole, and keep the next", () => {
    const decoder = createLineDecoder({ maxLineLength: 4 });
    expect(decoder.push(bytes("ABCDE\nOK\n"))).toEqual(["OK"]);
    // Over the limit across chunks: neither its head nor its tail comes out.
    expect(decoder.push(bytes("1234"))).toEqual([]);
    expect(decoder.push(bytes("56"))).toEqual([]);
    expect(decoder.push(bytes("78\nNEXT\n"))).toEqual(["NEXT"]);
    expect(decoder.push(bytes("ABCD\n"))).toEqual(["ABCD"]);
  });

  test("should keep a CR waiting at the limit, and drop an over-long last line on flush", () => {
    const decoder = createLineDecoder({ maxLineLength: 2 });
    expect(decoder.push(bytes("AB\r"))).toEqual([]);
    expect(decoder.push(bytes("\nCD"))).toEqual(["AB"]);
    expect(decoder.push(bytes("E\r"))).toEqual([]);
    expect(decoder.push(bytes("XY"))).toEqual([]);
    expect(decoder.flush()).toEqual(["XY"]);

    const last = createLineDecoder({ maxLineLength: 2 });
    expect(last.push(bytes("ABC"))).toEqual([]);
    expect(last.flush()).toEqual([]);
    expect(last.push(bytes("OK\n"))).toEqual(["OK"]);
  });

  test("should keep every line when the limit is not a number", () => {
    const decoder = createLineDecoder({ maxLineLength: NaN });
    expect(decoder.push(bytes("A".repeat(5000)))).toEqual([]);
    expect(decoder.flush()).toEqual(["A".repeat(5000)]);
  });

  test("should drop an unfinished line past the default 4096 characters", () => {
    const decoder = createLineDecoder();
    expect(decoder.push(bytes("A".repeat(4097)))).toEqual([]);
    expect(decoder.push(bytes("B\nC\n"))).toEqual(["C"]);
  });
});
