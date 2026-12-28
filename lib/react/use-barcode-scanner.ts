import { useLayoutEffect, useRef } from "react";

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
 * each scan (`listenForScans`). It listens before the screen is painted, so a scan made the
 * moment the screen shows is not lost. `onScan` may change on every render; the listener is set
 * up again only when an option changes.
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
  useLayoutEffect(() => {
    handler.current = onScan;
  });

  useLayoutEffect(() => {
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
