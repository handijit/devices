import { describe, expect, test } from "vitest";

import overlay from "../lib/helpers/texts.helper";
import textsOf from "../lib/helpers/texts-of.helper";
import DEVICES_TEXTS from "../lib/modules/devices-texts";

describe("texts.helper", () => {
  test("overlay should take the defaults alone for no overrides", () => {
    expect(overlay({ a: "1", b: "2" }, undefined)).toEqual({ a: "1", b: "2" });
  });

  test("overlay should take each defined override", () => {
    expect(overlay({ a: "1", b: "2" }, { b: "3", a: undefined })).toEqual({
      a: "1",
      b: "3",
    });
  });
});

describe("texts-of.helper", () => {
  test("should hand out the defaults themselves without overrides", () => {
    expect(textsOf(undefined)).toBe(DEVICES_TEXTS);
    expect(textsOf({ serial: { notAllowed: "x" } }).serial.notAllowed).toBe(
      "x"
    );
  });
});
