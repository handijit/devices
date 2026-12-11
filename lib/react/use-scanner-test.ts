import { useCallback, useState } from "react";

import { diagnoseScan, SCANNER_DEFAULTS } from "@handijitcom/devices";
import type { ScanFinding } from "@handijitcom/devices";
import type { ScanEvent } from "@handijitcom/devices/browser";

import useBarcodeScanner from "./use-barcode-scanner";
import useScanClaim from "./use-scan-claim";

/** Options of `useScannerTest`. */
type ScannerTestOptions = {
  /** Listen only while the capture area has focus. */
  isArmed: boolean;
  /** The text printed under the test bar code, when the user typed it. */
  expected?: string | null;
  /** The limit the program uses, for the speed warning. Default 35 ms. */
  maxInterKeyMs?: number;
};

/** What the test has seen. */
type ScannerTestState = {
  last: ScanEvent | null;
  findings: ScanFinding[];
  /** Forgets the last scan. */
  reset: () => void;
};

/**
 * The scanner test: while it is shown it holds the scanner (`useScanClaim`), and while armed it
 * captures with generous limits (2 characters, 150 ms, any suffix), so that a slow or
 * misconfigured scanner is still caught, measured and diagnosed.
 */
const useScannerTest = ({
  isArmed,
  expected = null,
  maxInterKeyMs = SCANNER_DEFAULTS.maxInterKeyMs,
}: ScannerTestOptions): ScannerTestState => {
  const [last, setLast] = useState<ScanEvent | null>(null);
  useScanClaim(true);
  useBarcodeScanner({
    onScan: setLast,
    minLength: 2,
    maxInterKeyMs: 150,
    suffix: "any",
    isEnabled: isArmed,
  });
  const reset = useCallback(() => setLast(null), []);
  return {
    last,
    findings: last === null ? [] : diagnoseScan(last, expected, maxInterKeyMs),
    reset,
  };
};

export type { ScannerTestOptions, ScannerTestState };
export default useScannerTest;
