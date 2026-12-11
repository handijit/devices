import { describe, expect, test } from "vitest";

import DEVICES_TEXTS from "../lib/modules/devices-texts";
import mergeDevicesTexts from "../lib/modules/merge-devices-texts";

describe("mergeDevicesTexts", () => {
  test("should lay a program's texts over the defaults, group by group", () => {
    const merged = mergeDevicesTexts({
      findings: { match: "OK" },
      serial: { notAllowed: "Denied" },
    });
    expect(merged.findings.match).toBe("OK");
    expect(merged.findings.capsLock).toBe(DEVICES_TEXTS.findings.capsLock);
    expect(merged.serial).toEqual({
      ...DEVICES_TEXTS.serial,
      notAllowed: "Denied",
    });
    expect(merged.test).toEqual(DEVICES_TEXTS.test);
  });

  test("should give fresh groups and leave the defaults untouched", () => {
    const merged = mergeDevicesTexts({});
    expect(merged.serial).not.toBe(DEVICES_TEXTS.serial);
    merged.serial.notAllowed = "changed";
    expect(DEVICES_TEXTS.serial.notAllowed).not.toBe("changed");
  });

  test("should keep a default whose override is undefined", () => {
    const merged = mergeDevicesTexts({
      findings: { match: undefined, capsLock: "" },
    });
    expect(merged.findings.match).toBe(DEVICES_TEXTS.findings.match);
    // An empty text is a text: the program asked for it.
    expect(merged.findings.capsLock).toBe("");
  });

  test("should keep a __proto__ key an own property, never the prototype", () => {
    const overrides = JSON.parse('{"serial":{"__proto__":{"polluted":"yes"}}}');
    const merged = mergeDevicesTexts(overrides);
    expect(Object.getPrototypeOf(merged.serial)).toBe(Object.prototype);
    expect(({} as { polluted?: string }).polluted).toBeUndefined();
    expect(Object.hasOwn(merged.serial, "__proto__")).toBe(true);
  });
});
