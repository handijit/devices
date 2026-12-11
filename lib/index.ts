// The list below IS the public contract of the pure entry (no DOM, no Node, no React); this
// file holds no logic.
import DeviceError from "./core/DeviceError";
import ScanDetector from "./core/ScanDetector";
import CALLER_ID_INIT from "./modules/caller-id-init";
import createCallerIdReader from "./modules/create-caller-id-reader";
import type {
  CallerIdCall,
  CallerIdError,
  CallerIdEvent,
  CallerIdReader,
} from "./modules/create-caller-id-reader";
import createDumpDetector from "./modules/create-dump-detector";
import type {
  DumpDetector,
  DumpDetectorOptions,
  DumpEvent,
  TimedScan,
} from "./modules/create-dump-detector";
import createKeyTimeline from "./modules/create-key-timeline";
import type { KeyTimeline } from "./modules/create-key-timeline";
import createLineDecoder from "./modules/create-line-decoder";
import type {
  LineDecoder,
  LineDecoderOptions,
} from "./modules/create-line-decoder";
import createRelay from "./modules/create-relay";
import type { Relay, RelayCommand, RelayOptions } from "./modules/create-relay";
import describeScan from "./modules/describe-scan";
import type { ScanFacts } from "./modules/describe-scan";
import deviceMessage from "./modules/device-message";
import DEVICES_TEXTS from "./modules/devices-texts";
import diagnoseScan from "./modules/diagnose-scan";
import DUMP_DEFAULTS from "./modules/dump-defaults";
import entryMethodOf from "./modules/entry-method-of";
import findingText from "./modules/finding-text";
import findingTone from "./modules/finding-tone";
import fromTurkishQ from "./modules/from-turkish-q";
import fromUsLayout from "./modules/from-us-layout";
import hasTurkishOnlyCharacter from "./modules/has-turkish-only-character";
import mergeDevicesTexts from "./modules/merge-devices-texts";
import normalizeScannerSettings from "./modules/normalize-scanner-settings";
import parseMeasurement from "./modules/parse-measurement";
import type { MeasurementOptions } from "./modules/parse-measurement";
import parseRelayCommand from "./modules/parse-relay-command";
import parseScaleReading from "./modules/parse-scale-reading";
import type {
  ScaleParseOptions,
  ScaleReading,
  ScaleWeight,
  WeightUnit,
} from "./modules/parse-scale-reading";
import parseScannerDumpFile from "./modules/parse-scanner-dump-file";
import type {
  DumpFile,
  DumpFileOptions,
  DumpFileRow,
  DumpFileSkip,
} from "./modules/parse-scanner-dump-file";
import readPlateFromText from "./modules/read-plate-from-text";
import type { PlateTextOptions } from "./modules/read-plate-from-text";
import repairScannedCode from "./modules/repair-scanned-code";
import type { LayoutRepair } from "./modules/repair-scanned-code";
import scanCandidates from "./modules/scan-candidates";
import SCANNER_DEFAULTS from "./modules/scanner-defaults";
import SCANNER_LIMITS from "./modules/scanner-limits";
import toMicrometres from "./modules/to-micrometres";
import visibleCode from "./modules/visible-code";
import type { DeviceErrorCode } from "./types/device-error";
import type { FindingTone, ScanFinding } from "./types/diagnosis";
import type { Measurement } from "./types/measurement";
import type {
  EntryMethod,
  EntryMethodOptions,
  KeyInput,
  KeyVerdict,
  ScanDetectorOptions,
  ScannerSettings,
  ScanResult,
  ScanSuffix,
  ScanSuffixSetting,
} from "./types/scanner";
import type { DevicesTexts, DevicesTextsOverrides } from "./types/texts";
import type {
  DevicePass,
  IdentityKind,
  IdentityRead,
  PassDirection,
  TurnstileDriver,
} from "./types/turnstile";

export {
  CALLER_ID_INIT,
  createCallerIdReader,
  createDumpDetector,
  createKeyTimeline,
  createLineDecoder,
  createRelay,
  describeScan,
  DeviceError,
  deviceMessage,
  DEVICES_TEXTS,
  diagnoseScan,
  DUMP_DEFAULTS,
  entryMethodOf,
  findingText,
  findingTone,
  fromTurkishQ,
  fromUsLayout,
  hasTurkishOnlyCharacter,
  mergeDevicesTexts,
  normalizeScannerSettings,
  parseMeasurement,
  parseRelayCommand,
  parseScaleReading,
  parseScannerDumpFile,
  readPlateFromText,
  repairScannedCode,
  scanCandidates,
  ScanDetector,
  SCANNER_DEFAULTS,
  SCANNER_LIMITS,
  toMicrometres,
  visibleCode,
};
export type {
  CallerIdCall,
  CallerIdError,
  CallerIdEvent,
  CallerIdReader,
  DeviceErrorCode,
  DevicePass,
  DevicesTexts,
  DevicesTextsOverrides,
  DumpDetector,
  DumpDetectorOptions,
  DumpEvent,
  DumpFile,
  DumpFileOptions,
  DumpFileRow,
  DumpFileSkip,
  EntryMethod,
  EntryMethodOptions,
  FindingTone,
  IdentityKind,
  IdentityRead,
  KeyInput,
  KeyTimeline,
  KeyVerdict,
  LayoutRepair,
  LineDecoder,
  LineDecoderOptions,
  Measurement,
  MeasurementOptions,
  PassDirection,
  PlateTextOptions,
  Relay,
  RelayCommand,
  RelayOptions,
  ScaleParseOptions,
  ScaleReading,
  ScaleWeight,
  ScanDetectorOptions,
  ScanFacts,
  ScanFinding,
  ScannerSettings,
  ScanResult,
  ScanSuffix,
  ScanSuffixSetting,
  TimedScan,
  TurnstileDriver,
  WeightUnit,
};
