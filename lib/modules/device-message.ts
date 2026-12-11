import MESSAGE_KEYS from "../constants/message-keys.constants";
import DEVICES_TEXTS from "./devices-texts";
import type { DeviceErrorCode } from "../types/device-error";
import type { DevicesTexts } from "../types/texts";

/** The sentence for a code in the given texts. */
const deviceMessage = (
  code: DeviceErrorCode,
  texts: DevicesTexts["serial"] = DEVICES_TEXTS.serial
): string => texts[MESSAGE_KEYS[code]];

export default deviceMessage;
