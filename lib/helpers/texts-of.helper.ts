import DEVICES_TEXTS from "../modules/devices-texts";
import mergeDevicesTexts from "../modules/merge-devices-texts";
import type { DevicesTexts, DevicesTextsOverrides } from "../types/texts";

/** The texts in effect: the defaults, or the program's overrides laid over them. */
const textsOf = (texts: DevicesTextsOverrides | undefined): DevicesTexts =>
  texts === undefined ? DEVICES_TEXTS : mergeDevicesTexts(texts);

export default textsOf;
