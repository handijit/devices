import { describe, expect, test } from "vitest";

import DEVICES_TEXTS from "../lib/modules/devices-texts";
import deviceMessage from "../lib/modules/device-message";
import type { DeviceErrorCode } from "../lib/index";

const CODES: DeviceErrorCode[] = [
  "NOT_SUPPORTED",
  "NOT_ALLOWED",
  "OPEN_FAILED",
  "READ_FAILED",
  "WRITE_FAILED",
  "DISCONNECTED",
];

describe("deviceMessage", () => {
  test("should give each code its own default sentence", () => {
    const sentences = CODES.map((code) => deviceMessage(code));
    expect(new Set(sentences).size).toBe(CODES.length);
    expect(deviceMessage("OPEN_FAILED")).toBe(DEVICES_TEXTS.serial.openFailed);
  });

  test("should read the given texts", () => {
    expect(
      deviceMessage("DISCONNECTED", {
        ...DEVICES_TEXTS.serial,
        disconnected: "Gone",
      })
    ).toBe("Gone");
  });
});
