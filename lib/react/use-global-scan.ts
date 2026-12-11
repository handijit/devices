import { useRef } from "react";

import { normalizeScannerSettings, scanCandidates } from "@handijitcom/devices";
import type { ScannerSettings } from "@handijitcom/devices";
import { isScanClaimed } from "@handijitcom/devices/browser";
import type { ScanEvent } from "@handijitcom/devices/browser";

import useBarcodeScanner from "./use-barcode-scanner";

/** What a found code came with. */
type GlobalScanMatch = {
  /** The code that found it: as scanned, or read back from a layout mix-up. */
  code: string;
  /** Whether `code` is the layout repair rather than the scan itself. */
  isRepaired: boolean;
  scan: ScanEvent;
};

/** Options of `useGlobalScan`. */
type GlobalScanOptions<Found> = {
  /** Default true. */
  isEnabled?: boolean;
  /** The stored scanner settings (any missing or invalid field takes its default). */
  settings?: Partial<ScannerSettings>;
  /** Finds what a code names; null when nothing. */
  lookup: (code: string) => Promise<Found | null>;
  onFound: (found: Found, match: GlobalScanMatch) => void;
  /** No candidate found anything. */
  onNotFound?: (scan: ScanEvent) => void;
  /** `lookup` rejected. */
  onError?: (error: unknown, scan: ScanEvent) => void;
  /**
   * Whether a scan must be left alone now: an open dialog (pass the program's own open-dialog
   * check), a screen that scans itself. Default: never blocked. Claims (`useScanClaim`) are
   * always respected.
   */
  isBlocked?: () => boolean;
};

/**
 * The global scan: a barcode scanned while no field has focus is looked up (as scanned, then
 * read back from a keyboard layout mix-up when `repairLayout` allows) and handed to the
 * program. One scan is handled at a time; a scan that arrives while a lookup runs is dropped.
 */
const useGlobalScan = <Found>({
  isEnabled = true,
  settings,
  lookup,
  onFound,
  onNotFound,
  onError,
  isBlocked = () => false,
}: GlobalScanOptions<Found>): void => {
  const scanner = normalizeScannerSettings(settings);
  const busy = useRef(false);

  const handle = async (scan: ScanEvent): Promise<void> => {
    if (busy.current || isScanClaimed() || isBlocked()) return;
    busy.current = true;
    try {
      const candidates = scanCandidates(scan.code, scanner);
      for (const code of candidates) {
        const found = await lookup(code);
        if (found === null) continue;
        onFound(found, { code, isRepaired: code !== candidates[0], scan });
        return;
      }
      onNotFound?.(scan);
    } catch (error) {
      onError?.(error, scan);
    } finally {
      busy.current = false;
    }
  };

  useBarcodeScanner({
    isEnabled,
    minLength: scanner.minLength,
    maxInterKeyMs: scanner.maxInterKeyMs,
    suffix: scanner.suffix,
    scope: "outside",
    onScan: (scan) => void handle(scan),
  });
};

export type { GlobalScanMatch, GlobalScanOptions };
export default useGlobalScan;
