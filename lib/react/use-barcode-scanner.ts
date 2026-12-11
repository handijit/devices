import { useEffect, useRef } from "react";

import { listenForScans } from "@handijitcom/devices/browser";
import type {
  ScanEvent,
  ScanListenerOptions,
} from "@handijitcom/devices/browser";

/** Options of `useBarcodeScanner`. */
type BarcodeScannerOptions = Omit<ScanListenerOptions, "target" | "onScan"> & {
  onScan: (scan: ScanEvent) => void;
  /** Default true. */
  isEnabled?: boolean;
};

/**
 * Listens to the whole window for a scanner's bursts while mounted and enabled, and reports
 * each scan (`listenForScans`). `onScan` may change on every render; the listener is set up
 * again only when an option changes.
 */
const useBarcodeScanner = ({
  onScan,
  minLength,
  maxInterKeyMs,
  suffix,
  scope,
  isEnabled = true,
}: BarcodeScannerOptions): void => {
  const handler = useRef(onScan);
  useEffect(() => {
    handler.current = onScan;
  });

  useEffect(() => {
    if (!isEnabled) return undefined;
    return listenForScans({
      onScan: (scan) => handler.current(scan),
      minLength,
      maxInterKeyMs,
      suffix,
      scope,
    });
  }, [isEnabled, minLength, maxInterKeyMs, suffix, scope]);
};

export type { BarcodeScannerOptions };
export default useBarcodeScanner;
