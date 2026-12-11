import MESSAGE_KEYS from "../constants/message-keys.constants";
import DEVICES_TEXTS from "../modules/devices-texts";
import type { DeviceErrorCode } from "../types/device-error";

/**
 * A device failure a user can act on. `message` is the user's sentence (Turkish unless the
 * program's texts say otherwise); `code` is for the program; `cause` keeps the platform's
 * error (a `DOMException` of Web Serial) for the log.
 */
class DeviceError extends Error {
  readonly code: DeviceErrorCode;

  constructor(
    code: DeviceErrorCode,
    message: string = DEVICES_TEXTS.serial[MESSAGE_KEYS[code]],
    options?: { cause?: unknown }
  ) {
    super(message, options);
    this.name = "DeviceError";
    this.code = code;
  }
}

export default DeviceError;
