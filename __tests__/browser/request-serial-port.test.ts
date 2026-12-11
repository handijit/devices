import { describe, expect, test, vi } from "vitest";

import listSerialPorts from "../../lib/browser/list-serial-ports";
import requestSerialPort from "../../lib/browser/request-serial-port";
import type { SerialLike } from "../../lib/browser/serial.type";
import DeviceError from "../../lib/core/DeviceError";
import DEVICES_TEXTS from "../../lib/modules/devices-texts";
import { fakePort } from "../support/serial";

const serialWith = (
  requestPort: SerialLike["requestPort"],
  ports: SerialLike["getPorts"] = async () => []
): SerialLike => ({ requestPort, getPorts: ports });

describe("requestSerialPort", () => {
  test("should give the port the user picked, with the filters asked for", async () => {
    const { port } = fakePort();
    const requestPort = vi.fn(async () => port);
    const serial = serialWith(requestPort);
    expect(
      await requestSerialPort({ serial, filters: [{ usbVendorId: 0x1a86 }] })
    ).toBe(port);
    expect(await requestSerialPort({ serial })).toBe(port);
    expect(requestPort.mock.calls).toEqual([
      [{ filters: [{ usbVendorId: 0x1a86 }] }],
      [{}],
    ]);
  });

  test("should resolve null when the user cancels", async () => {
    const cancelled = Object.assign(new Error("No port selected"), {
      name: "NotFoundError",
    });
    const serial = serialWith(async () => {
      throw cancelled;
    });
    expect(await requestSerialPort({ serial })).toBe(null);
  });

  test("should reject with NOT_ALLOWED, the platform's error kept, when the port is refused", async () => {
    for (const refusal of [
      Object.assign(new Error("denied"), { name: "SecurityError" }),
      "a string",
      null,
      { name: 404 },
    ]) {
      const serial = serialWith(async () => {
        throw refusal;
      });
      const error = await requestSerialPort({ serial }).catch(
        (caught: unknown) => caught
      );
      expect(error).toBeInstanceOf(DeviceError);
      expect(error).toMatchObject({
        code: "NOT_ALLOWED",
        message: DEVICES_TEXTS.serial.notAllowed,
        cause: refusal,
      });
    }
  });

  test("should reject with NOT_SUPPORTED where there is no Web Serial, in the program's words", async () => {
    await expect(
      requestSerialPort({ serial: null, texts: { notSupported: "No serial" } })
    ).rejects.toMatchObject({ code: "NOT_SUPPORTED", message: "No serial" });
    vi.stubGlobal("navigator", {});
    await expect(requestSerialPort()).rejects.toMatchObject({
      code: "NOT_SUPPORTED",
    });
  });
});

describe("listSerialPorts", () => {
  test("should give the granted ports, or none without Web Serial", async () => {
    const { port } = fakePort();
    const serial = serialWith(
      async () => port,
      async () => [port]
    );
    expect(await listSerialPorts(serial)).toEqual([port]);
    expect(await listSerialPorts(null)).toEqual([]);
    vi.stubGlobal("navigator", { serial });
    expect(await listSerialPorts()).toEqual([port]);
  });
});
