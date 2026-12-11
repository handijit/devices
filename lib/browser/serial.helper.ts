import {
  DeviceError,
  deviceMessage,
  mergeDevicesTexts,
} from "@handijitcom/devices";
import type { DeviceErrorCode } from "@handijitcom/devices";

import type { SerialTexts } from "./serial.type";

/** The serial texts with the program's overrides; an override left `undefined` keeps the default. */
const serialTexts = (texts: Partial<SerialTexts> | undefined): SerialTexts =>
  mergeDevicesTexts({ serial: texts }).serial;

/** The `name` of a thrown value (`NotFoundError` of a cancelled port chooser), if it has one. */
const errorName = (error: unknown): string | undefined =>
  typeof error === "object" && error !== null && "name" in error
    ? String((error as { name: unknown }).name)
    : undefined;

/** A `DeviceError` in the texts in effect, keeping the platform's error as its cause. */
const fail = (
  code: DeviceErrorCode,
  texts: SerialTexts,
  cause?: unknown
): DeviceError => new DeviceError(code, deviceMessage(code, texts), { cause });

export { errorName, fail, serialTexts };
