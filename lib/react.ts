// The react entry (optional peer: react). The lists below ARE its public contract; this file
// holds no logic.
import useBarcodeScanner from "./react/use-barcode-scanner";
import type { BarcodeScannerOptions } from "./react/use-barcode-scanner";
import useEntryMethod from "./react/use-entry-method";
import useGlobalScan from "./react/use-global-scan";
import type {
  GlobalScanMatch,
  GlobalScanOptions,
} from "./react/use-global-scan";
import useMeasurementInput from "./react/use-measurement-input";
import type { MeasurementInputOptions } from "./react/use-measurement-input";
import useScanClaim from "./react/use-scan-claim";
import useScannerTest from "./react/use-scanner-test";
import type {
  ScannerTestOptions,
  ScannerTestState,
} from "./react/use-scanner-test";
import useSerialLines from "./react/use-serial-lines";
import type {
  SerialLinesHookOptions,
  SerialLinesState,
  SerialLinesStatus,
} from "./react/use-serial-lines";

export {
  useBarcodeScanner,
  useEntryMethod,
  useGlobalScan,
  useMeasurementInput,
  useScanClaim,
  useScannerTest,
  useSerialLines,
};
export type {
  BarcodeScannerOptions,
  GlobalScanMatch,
  GlobalScanOptions,
  MeasurementInputOptions,
  ScannerTestOptions,
  ScannerTestState,
  SerialLinesHookOptions,
  SerialLinesState,
  SerialLinesStatus,
};
