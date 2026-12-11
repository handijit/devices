import { describe, expect, test, vi } from "vitest";

import getSerial from "../../lib/browser/get-serial";
import isWebSerialSupported from "../../lib/browser/is-web-serial-supported";
import type { SerialLike } from "../../lib/browser/serial.type";

const serial: SerialLike = {
  requestPort: async () => {
    throw new Error("unused");
  },
  getPorts: async () => [],
};

describe("getSerial", () => {
  test("should give the host's serial, or null", () => {
    expect(getSerial({ serial })).toBe(serial);
    expect(getSerial({})).toBe(null);
    expect(getSerial(undefined)).toBe(null);
  });

  test("should look at navigator by default", () => {
    vi.stubGlobal("navigator", { serial });
    expect(getSerial()).toBe(serial);
    vi.stubGlobal("navigator", undefined);
    expect(getSerial()).toBe(null);
  });
});

describe("isWebSerialSupported", () => {
  test("should say whether the host has serial", () => {
    expect(isWebSerialSupported({ serial })).toBe(true);
    expect(isWebSerialSupported({})).toBe(false);
    vi.stubGlobal("navigator", {});
    expect(isWebSerialSupported()).toBe(false);
  });
});
