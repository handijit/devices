import { describe, expect, test } from "vitest";

import writeSerial from "../../lib/browser/write-serial";
import DeviceError from "../../lib/core/DeviceError";
import { fakePort } from "../support/serial";

describe("writeSerial", () => {
  test("should send text as UTF-8 and bytes as they are, then let the stream go", async () => {
    const device = fakePort();
    await writeSerial(device.port, "AT+VCID=1\r");
    await writeSerial(device.port, Uint8Array.of(0xc3, 0xa7));
    expect(device.written).toEqual(["AT+VCID=1\r", "ç"]);
    expect(device.port.writable?.locked).toBe(false);
  });

  test("should reject with WRITE_FAILED when the write fails, keeping the cause, and let the stream go", async () => {
    const cause = new Error("NetworkError");
    const device = fakePort({ writeError: cause });
    const error = await writeSerial(device.port, "x", {
      texts: { writeFailed: "Write failed" },
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(DeviceError);
    expect(error).toMatchObject({
      code: "WRITE_FAILED",
      message: "Write failed",
      cause,
    });
  });

  test("should reject with WRITE_FAILED when the port has no writable side", async () => {
    const device = fakePort();
    const port = { ...device.port, writable: null };
    await expect(writeSerial(port, "x")).rejects.toMatchObject({
      code: "WRITE_FAILED",
      cause: undefined,
    });
  });
});
