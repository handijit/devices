import { describe, expect, expectTypeOf, test } from "vitest";

import type {
  KeyboardRelayTurnstileOptions,
  SerialHost,
  MeasurementRouteOptions,
  ScanEvent,
  SerialConnection,
  SerialPortLike,
  SerialTexts,
} from "../lib/browser";
import {
  createKeyboardRelayTurnstile,
  getSerial,
  listenForScans,
  openSerialLines,
  requestSerialPort,
  routeMeasurements,
} from "../lib/browser";
import type {
  CallerIdEvent,
  DeviceErrorCode,
  DumpEvent,
  EntryMethod,
  FindingTone,
  KeyTimeline,
  LayoutRepair,
  Measurement,
  ScaleReading,
  ScanFinding,
  ScannerSettings,
  ScanResult,
  TurnstileDriver,
} from "../lib/index";
import {
  createCallerIdReader,
  createDumpDetector,
  createKeyTimeline,
  createRelay,
  DeviceError,
  diagnoseScan,
  entryMethodOf,
  findingTone,
  mergeDevicesTexts,
  normalizeScannerSettings,
  parseMeasurement,
  parseRelayCommand,
  parseScaleReading,
  repairScannedCode,
  ScanDetector,
  SCANNER_DEFAULTS,
  SCANNER_LIMITS,
} from "../lib/index";
import type {
  GlobalScanOptions,
  ScannerTestState,
  SerialLinesState,
} from "../lib/react";
import {
  useEntryMethod,
  useGlobalScan,
  useMeasurementInput,
  useScannerTest,
  useSerialLines,
} from "../lib/react";

describe("type surface", () => {
  test("should type the pure entry's results", () => {
    expectTypeOf(
      normalizeScannerSettings
    ).returns.toEqualTypeOf<ScannerSettings>();
    expectTypeOf(
      parseScaleReading
    ).returns.toEqualTypeOf<ScaleReading | null>();
    expectTypeOf(parseMeasurement).returns.toEqualTypeOf<Measurement | null>();
    expectTypeOf(parseRelayCommand).returns.toEqualTypeOf<Uint8Array | null>();
    expectTypeOf(repairScannedCode).returns.toEqualTypeOf<LayoutRepair>();
    expectTypeOf(diagnoseScan).returns.toEqualTypeOf<ScanFinding[]>();
    expectTypeOf(findingTone).returns.toEqualTypeOf<FindingTone>();
    expectTypeOf(entryMethodOf).returns.toEqualTypeOf<EntryMethod>();
    expectTypeOf(createKeyTimeline).returns.toEqualTypeOf<KeyTimeline>();
    expectTypeOf(
      createCallerIdReader().push
    ).returns.toEqualTypeOf<CallerIdEvent | null>();
    expectTypeOf(createDumpDetector().flush).returns.toEqualTypeOf<
      DumpEvent[]
    >();
    expectTypeOf(
      new ScanDetector(SCANNER_DEFAULTS).flush
    ).returns.toEqualTypeOf<ScanResult | null>();
    expectTypeOf(
      new DeviceError("NOT_ALLOWED").code
    ).toEqualTypeOf<DeviceErrorCode>();
    expectTypeOf(SCANNER_LIMITS.minLength.min).toEqualTypeOf<2>();
  });

  test("should narrow the unions by kind", () => {
    const reading = parseScaleReading("1 kg");
    if (reading?.kind === "weight") expectTypeOf(reading.grams).toBeNumber();
    const repair = repairScannedCode("KRT*001");
    if (repair.kind !== "none") expectTypeOf(repair.code).toBeString();
    const finding = diagnoseScan(
      {
        code: "A",
        suffix: "enter",
        durationMs: 0,
        averageGapMs: 0,
        maxGapMs: 0,
        length: 1,
      },
      "A",
      35
    )[0];
    if (finding?.kind === "missing-characters")
      expectTypeOf(finding.missing).toBeNumber();
    expect(reading?.kind).toBe("weight");
  });

  test("should refuse wrong uses", () => {
    // @ts-expect-error a relay needs its transport
    expect(() => createRelay({ on: "x" })).not.toThrow();
    // @ts-expect-error an error code is one of the listed ones
    expect(new DeviceError("BROKEN").code).toBe("BROKEN");
    // @ts-expect-error texts override known groups only
    expect(mergeDevicesTexts({ other: {} }).serial).toBeDefined();
    const options = { minLength: 1, maxInterKeyMs: 1, suffix: "none" };
    // @ts-expect-error the suffix setting is enter, tab or any
    expect(new ScanDetector(options).pending).toBe(0);
  });

  test("should type the browser entry", () => {
    expectTypeOf(listenForScans).returns.toEqualTypeOf<() => void>();
    expectTypeOf(routeMeasurements<number>)
      .parameter(0)
      .toEqualTypeOf<MeasurementRouteOptions<number>>();
    expectTypeOf(
      openSerialLines
    ).returns.resolves.toEqualTypeOf<SerialConnection>();
    expectTypeOf(
      requestSerialPort
    ).returns.resolves.toEqualTypeOf<SerialPortLike | null>();
    expectTypeOf(getSerial)
      .parameter(0)
      .toEqualTypeOf<SerialHost | undefined>();
    expectTypeOf(
      createKeyboardRelayTurnstile
    ).returns.toEqualTypeOf<TurnstileDriver>();
    expectTypeOf<KeyboardRelayTurnstileOptions>().toHaveProperty("holdMs");
    expectTypeOf<ScanEvent["target"]>().toEqualTypeOf<
      "outside" | "scan-field" | "choice"
    >();
    expectTypeOf<SerialTexts>().toHaveProperty("disconnected").toBeString();
  });

  test("should type the react entry", () => {
    expectTypeOf(useScannerTest).returns.toEqualTypeOf<ScannerTestState>();
    expectTypeOf(useSerialLines).returns.toEqualTypeOf<SerialLinesState>();
    expectTypeOf(useEntryMethod).returns.toEqualTypeOf<KeyTimeline>();
    expectTypeOf(useGlobalScan<{ id: number }>)
      .parameter(0)
      .toEqualTypeOf<GlobalScanOptions<{ id: number }>>();
    expectTypeOf(useGlobalScan).returns.toBeVoid();
    expectTypeOf(useMeasurementInput).returns.toBeVoid();
  });
});
