import overlay from "../helpers/texts.helper";
import DEVICES_TEXTS from "./devices-texts";
import type { DevicesTexts, DevicesTextsOverrides } from "../types/texts";

/**
 * The default texts with a program's overrides laid over them, group by group. An override
 * left `undefined` keeps the default.
 */
const mergeDevicesTexts = (overrides: DevicesTextsOverrides): DevicesTexts => ({
  findings: overlay(DEVICES_TEXTS.findings, overrides.findings),
  test: overlay(DEVICES_TEXTS.test, overrides.test),
  serial: overlay(DEVICES_TEXTS.serial, overrides.serial),
});

export default mergeDevicesTexts;
