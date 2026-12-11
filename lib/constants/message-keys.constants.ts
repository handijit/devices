import type { DeviceErrorCode } from "../types/device-error";
import type { DevicesTexts } from "../types/texts";

/** Each error code's sentence in the serial texts. */
const MESSAGE_KEYS: Readonly<
  Record<DeviceErrorCode, keyof DevicesTexts["serial"]>
> = {
  NOT_SUPPORTED: "notSupported",
  NOT_ALLOWED: "notAllowed",
  OPEN_FAILED: "openFailed",
  READ_FAILED: "readFailed",
  WRITE_FAILED: "writeFailed",
  DISCONNECTED: "disconnected",
};

export default MESSAGE_KEYS;
