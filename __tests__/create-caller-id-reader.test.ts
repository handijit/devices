import { describe, expect, test } from "vitest";

import CALLER_ID_INIT from "../lib/modules/caller-id-init";
import createCallerIdReader from "../lib/modules/create-caller-id-reader";

const REPORT = [
  "RING",
  "DATE = 0321",
  "TIME = 1405",
  "NMBR = 5045551234",
  "NAME = DOE JOE",
];

describe("CALLER_ID_INIT", () => {
  test("should be the V.253 formatted caller ID command", () => {
    expect(CALLER_ID_INIT).toBe("AT+VCID=1\r");
  });
});

describe("createCallerIdReader", () => {
  test("should read a formatted report into a call, completed by the next line that is not a tag", () => {
    const reader = createCallerIdReader();
    expect(REPORT.map((line) => reader.push(line))).toEqual([
      null,
      null,
      null,
      null,
      null,
    ]);
    expect(reader.push("RING")).toEqual({
      kind: "call",
      number: "5045551234",
      withheld: null,
      name: "DOE JOE",
      month: 3,
      day: 21,
      hour: 14,
      minute: 5,
      messages: [],
    });
  });

  test("should complete a call at a tag it already has, and on flush", () => {
    const reader = createCallerIdReader();
    reader.push("NMBR = 1");
    expect(reader.push("NMBR = 2")).toMatchObject({ number: "1" });
    expect(reader.flush()).toMatchObject({ number: "2" });
    expect(reader.flush()).toBe(null);
  });

  test("should tell why the number is missing", () => {
    const reader = createCallerIdReader();
    reader.push("NMBR = P");
    expect(reader.flush()).toMatchObject({ number: null, withheld: "private" });
    reader.push("NMBR = O");
    expect(reader.flush()).toMatchObject({
      number: null,
      withheld: "out-of-area",
    });
    reader.push("NMBR =");
    reader.push("NAME =   ");
    expect(reader.flush()).toMatchObject({
      number: null,
      withheld: null,
      name: null,
    });
  });

  test("should read out-of-range or malformed dates and times as null", () => {
    const reader = createCallerIdReader();
    for (const [date, time, expected] of [
      ["1332", "2460", { month: null, day: null, hour: null, minute: null }],
      ["0000", "0000", { month: null, day: null, hour: 0, minute: 0 }],
      ["1231", "2359", { month: 12, day: 31, hour: 23, minute: 59 }],
      ["321", "14:05", { month: null, day: null, hour: null, minute: null }],
      ["0300", "0060", { month: 3, day: null, hour: null, minute: null }],
    ] as const) {
      reader.push(`DATE = ${date}`);
      reader.push(`TIME = ${time}`);
      expect(reader.flush()).toMatchObject(expected);
    }
    reader.push("NMBR = 1");
    expect(reader.flush()).toMatchObject({ month: null, hour: null });
  });

  test("should collect MESG items in order, without completing the call", () => {
    const reader = createCallerIdReader();
    reader.push("MESG = 0A1B");
    expect(reader.push("MESG = 0C")).toBe(null);
    expect(reader.flush()).toEqual({
      kind: "call",
      number: null,
      withheld: null,
      name: null,
      month: null,
      day: null,
      hour: null,
      minute: null,
      messages: ["0A1B", "0C"],
    });
  });

  test("should report ERRM as an error, dropping the call collected so far", () => {
    const reader = createCallerIdReader();
    reader.push("NMBR = 1");
    expect(reader.push("ERRM = ICLID_202 ")).toEqual({
      kind: "error",
      code: "ICLID_202",
    });
    expect(reader.flush()).toBe(null);
  });

  test("should drop voice mode's DLE framing and other control characters", () => {
    const reader = createCallerIdReader();
    expect(reader.push("\x10XNMBR = 5321234567\x10.")).toBe(null);
    expect(reader.push("\x00NAME\x01 = A\r")).toBe(null);
    expect(reader.flush()).toMatchObject({ number: "5321234567", name: "A" });
  });

  test("should ignore tags it does not know, and complete on a lower-case one", () => {
    const reader = createCallerIdReader();
    reader.push("NMBR = 1");
    expect(reader.push("ABCD = 9")).toBe(null);
    expect(reader.push("nmbr = 2")).toMatchObject({ number: "1" });
  });

  test("should forget the call on reset", () => {
    const reader = createCallerIdReader();
    reader.push("NMBR = 1");
    reader.push("MESG = 00");
    reader.reset();
    expect(reader.flush()).toBe(null);
  });
});
