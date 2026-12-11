import { describe, expect, test } from "vitest";

import parseRelayCommand from "../lib/modules/parse-relay-command";

describe("parseRelayCommand", () => {
  test.each([
    "A0 01 01 A2",
    "A00101A2",
    "0xA0,0x01,0x01,0xA2",
    "a0:01-01 a2",
    " 0XA0 01\t01 A2 ",
  ])("should read %j as bytes", (text) => {
    expect([...(parseRelayCommand(text) ?? [])]).toEqual([
      0xa0, 0x01, 0x01, 0xa2,
    ]);
  });

  test.each(["", "0x", "A", "A0 1", "ZZ", "A0 01 G2"])(
    "should give null for %j",
    (text) => {
      expect(parseRelayCommand(text)).toBe(null);
    }
  );
});
