import { describe, expect, test } from "vitest";

import DeviceError from "../lib/core/DeviceError";
import DEVICES_TEXTS from "../lib/modules/devices-texts";

describe("DeviceError", () => {
  test("should be an Error with its code and the default sentence", () => {
    const error = new DeviceError("NOT_ALLOWED");
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("DeviceError");
    expect(error.code).toBe("NOT_ALLOWED");
    expect(error.message).toBe(DEVICES_TEXTS.serial.notAllowed);
    expect(error.cause).toBeUndefined();
  });

  test("should take the program's sentence and keep the platform's error as its cause", () => {
    const cause = new Error("NetworkError");
    const error = new DeviceError("READ_FAILED", "Okunamadı", { cause });
    expect(error.message).toBe("Okunamadı");
    expect(error.cause).toBe(cause);
    expect(String(error)).toBe("DeviceError: Okunamadı");
  });
});
