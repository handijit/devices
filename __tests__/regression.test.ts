import { describe, expect, test, vi } from "vitest";

import openSerialLines from "../lib/browser/open-serial-lines";
import writeSerial from "../lib/browser/write-serial";
import DeviceError from "../lib/core/DeviceError";
import createLineDecoder from "../lib/modules/create-line-decoder";
import DEVICES_TEXTS from "../lib/modules/devices-texts";
import findingText from "../lib/modules/finding-text";
import mergeDevicesTexts from "../lib/modules/merge-devices-texts";
import { fakePort, settle } from "./support/serial";

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

describe("1.0.0 (previously @handijit/devices 0.2.2)", () => {
  test("createLineDecoder gave the tail of a line longer than maxLineLength as a line of its own", () => {
    const decoder = createLineDecoder({ maxLineLength: 8 });
    // 0.2.2 dropped the first chunk, then gave "kg" as if it were a whole line.
    expect(decoder.push(bytes("NOISE#NOISE#1.2"))).toEqual([]);
    expect(decoder.push(bytes("kg\r\n"))).toEqual([]);
    expect(decoder.push(bytes("1.234 kg\r\n"))).toEqual(["1.234 kg"]);
  });

  test("createLineDecoder gave a line longer than maxLineLength whole when it came in one chunk", () => {
    const decoder = createLineDecoder({ maxLineLength: 8 });
    expect(decoder.push(bytes("NOISE#NOISE#1.234kg\r\nOK\r\n"))).toEqual([
      "OK",
    ]);
  });

  test("mergeDevicesTexts let an override left undefined erase the default", () => {
    const merged = mergeDevicesTexts({
      findings: { match: undefined },
      serial: { openFailed: undefined },
    });
    expect(merged.findings.match).toBe(DEVICES_TEXTS.findings.match);
    expect(merged.serial.openFailed).toBe(DEVICES_TEXTS.serial.openFailed);
    expect(
      findingText({ kind: "caps-lock" }, { findings: { capsLock: undefined } })
    ).toBe(DEVICES_TEXTS.findings.capsLock);
  });

  test("the serial functions gave an empty message for a texts override left undefined", async () => {
    const device = fakePort({ writeError: new Error("io") });
    await expect(
      writeSerial(device.port, "x", { texts: { writeFailed: undefined } })
    ).rejects.toMatchObject({ message: DEVICES_TEXTS.serial.writeFailed });
  });

  test("writeSerial rejected with the stream's TypeError, not WRITE_FAILED, while another write held the port", async () => {
    const device = fakePort();
    const held = device.port.writable?.getWriter();
    const error = await writeSerial(device.port, "x").catch(
      (caught: unknown) => caught
    );
    expect(error).toBeInstanceOf(DeviceError);
    expect(error).toMatchObject({ code: "WRITE_FAILED" });
    expect((error as DeviceError).cause).toBeInstanceOf(TypeError);
    held?.releaseLock();
  });

  test("openSerialLines left the port open when onError threw", async () => {
    const device = fakePort();
    const broken = new Error("onError broke");
    const onError = vi.fn(() => {
      throw broken;
    });
    const connection = await openSerialLines(device.port, {
      open: { baudRate: 9600 },
      onLine: () => {},
      onError,
    });
    device.stream().fail(new Error("framing"));
    // The consumer's error is not swallowed: reading stops with it, and the port is closed.
    await expect(connection.closed).rejects.toBe(broken);
    expect(device.closes()).toBe(1);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  test("openSerialLines left the port open, and reported the consumer's error as READ_FAILED, when onLine and onError both threw", async () => {
    const device = fakePort();
    const broken = new Error("onError broke");
    const onError = vi.fn(() => {
      throw broken;
    });
    const connection = await openSerialLines(device.port, {
      open: { baudRate: 9600 },
      onLine: () => {
        throw new Error("onLine broke");
      },
      onError,
    });
    const stopped = expect(connection.closed).rejects.toBe(broken);
    device.stream().send("1.234 kg\n");
    await settle();
    await stopped;
    await expect(connection.close()).rejects.toBe(broken);
    expect(device.closes()).toBe(1);
    expect(onError.mock.calls).toEqual([[new Error("onLine broke")]]);
  });
});
