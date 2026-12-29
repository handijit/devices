import { describe, expect, test } from "vitest";

import * as browser from "../lib/browser";
import * as pure from "../lib/index";
import * as react from "../lib/react";

// The archived @handijit/devices 0.2.2 surface, name for name.
const PURE_EXPORTS = [
  "CALLER_ID_INIT",
  "DEVICES_TEXTS",
  "DUMP_DEFAULTS",
  "DeviceError",
  "SCANNER_DEFAULTS",
  "SCANNER_LIMITS",
  "ScanDetector",
  "createCallerIdReader",
  "createDumpDetector",
  "createKeyTimeline",
  "createLineDecoder",
  "createRelay",
  "describeScan",
  "deviceMessage",
  "diagnoseScan",
  "entryMethodOf",
  "findingText",
  "findingTone",
  "fromTurkishQ",
  "fromUsLayout",
  "hasTurkishOnlyCharacter",
  "mergeDevicesTexts",
  "normalizeScannerSettings",
  "parseMeasurement",
  "parseRelayCommand",
  "parseScaleReading",
  "parseScannerDumpFile",
  "readPlateFromText",
  "repairScannedCode",
  "scanCandidates",
  "toMicrometres",
  "visibleCode",
] as const;

const BROWSER_EXPORTS = [
  "SCAN_FIELD_ATTRIBUTE",
  "TAKES_CODES_ATTRIBUTE",
  "claimScanner",
  "createKeyboardRelayTurnstile",
  "getSerial",
  "isEditableTarget",
  "isScanClaimed",
  "isScanFieldTarget",
  "isWebSerialSupported",
  "listSerialPorts",
  "listenForScans",
  "openCallerId",
  "openSerialLines",
  "requestSerialPort",
  "routeMeasurements",
  "writeSerial",
] as const;

const REACT_EXPORTS = [
  "useBarcodeScanner",
  "useEntryMethod",
  "useGlobalScan",
  "useMeasurementInput",
  "useScanClaim",
  "useScannerTest",
  "useSerialLines",
] as const;

describe("public entry points", () => {
  test("@handijitcom/devices should expose exactly the documented surface", () => {
    expect(Object.keys(pure).sort()).toEqual([...PURE_EXPORTS].sort());
  });

  test("@handijitcom/devices/browser should expose exactly the documented surface", () => {
    expect(Object.keys(browser).sort()).toEqual([...BROWSER_EXPORTS].sort());
  });

  test("@handijitcom/devices/react should expose exactly the documented surface", () => {
    expect(Object.keys(react).sort()).toEqual([...REACT_EXPORTS].sort());
  });

  test("should load in Node without a window, touching nothing at import", () => {
    expect(typeof globalThis.window).toBe("undefined");
    expect(browser.isScanClaimed()).toBe(false);
  });

  test("should work through the barrels", () => {
    expect(pure.scanCandidates("KRT*001")).toEqual(["KRT*001", "KRT-001"]);
    expect(pure.parseScaleReading("ST,GS,+0001.234kg")).toMatchObject({
      grams: 1234,
    });
    expect(new pure.DeviceError("DISCONNECTED")).toBeInstanceOf(Error);
    expect(browser.SCAN_FIELD_ATTRIBUTE).toBe("data-scan-field");
    expect(typeof react.useGlobalScan).toBe("function");
  });
});
