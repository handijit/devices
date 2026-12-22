import { ScanDetector, SCANNER_DEFAULTS } from "@handijitcom/devices";
import type { ScanResult, ScanSuffixSetting } from "@handijitcom/devices";

import isEditableTarget from "./is-editable-target";
import isScanFieldTarget from "./is-scan-field-target";

/** Where the scan landed: outside any field, or in a field marked `data-scan-field`. */
type ScanTarget = "outside" | "scan-field";

/** A scan and where it landed. */
type ScanEvent = ScanResult & { target: ScanTarget };

/** Options of `listenForScans`. */
type ScanListenerOptions = {
  onScan: (scan: ScanEvent) => void;
  /** Default 4. */
  minLength?: number;
  /** Default 35 ms. */
  maxInterKeyMs?: number;
  /** Default `any`. */
  suffix?: ScanSuffixSetting;
  /**
   * `outside` (default): only key presses outside text fields (the global scan).
   * `scan-fields`: also those into a field marked `data-scan-field`, which still receives
   * the characters.
   */
  scope?: "outside" | "scan-fields";
  /** Where to listen. Default `window`. */
  target?: Pick<EventTarget, "addEventListener" | "removeEventListener">;
};

/** How long after a burst's last key a pause-ended scan is reported. */
const pauseDelay = (maxInterKeyMs: number): number => maxInterKeyMs * 3 + 10;

/**
 * Listens for a scanner's bursts and reports each scan; returns the function that stops. Outside
 * text fields the burst's characters are kept from the page (a type-ahead list) and its Enter
 * or Tab from the focused button (a scan must never press "Delete"). Inside a scan field the
 * field keeps everything and the scan is only reported. The first character of a burst cannot
 * be told from a key press yet and reaches the page.
 */
const listenForScans = ({
  onScan,
  minLength = SCANNER_DEFAULTS.minLength,
  maxInterKeyMs = SCANNER_DEFAULTS.maxInterKeyMs,
  suffix = SCANNER_DEFAULTS.suffix,
  scope = "outside",
  target: listenTarget = window,
}: ScanListenerOptions): (() => void) => {
  const detector = new ScanDetector({ minLength, maxInterKeyMs, suffix });
  let timer: ReturnType<typeof setTimeout> | null = null;
  let target: ScanTarget = "outside";

  const emit = (scan: ScanResult | null): void => {
    if (scan !== null) onScan({ ...scan, target });
  };
  const clearTimer = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    const isEditable = isEditableTarget(event.target);
    const isScanField = isEditable && isScanFieldTarget(event.target);
    if (isEditable && !(scope === "scan-fields" && isScanField)) {
      // A burst that had already paused is a finished scan, even when the next key goes to a
      // text field before the pause timer fires; one still running is dropped.
      emit(detector.flush(event.timeStamp));
      detector.reset();
      clearTimer();
      return;
    }
    const at = event.timeStamp;
    const verdict = detector.key({
      key: event.key,
      code: event.code,
      timeStamp: at,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      altKey: event.altKey,
      isComposing: event.isComposing,
    });
    // A pause-ended scan belongs to the place the burst was typed into.
    emit(verdict.scan?.suffix === "none" ? verdict.scan : null);
    target = isScanField ? "scan-field" : "outside";
    if (verdict.isBurst && !isEditable) {
      event.preventDefault();
      if (verdict.scan !== null) event.stopPropagation();
    }
    if (verdict.scan !== null && verdict.scan.suffix !== "none")
      emit(verdict.scan);
    clearTimer();
    if (detector.pending > 0 && suffix === "any") {
      // A timer never fires early: by then the burst has paused for at least `delay`.
      const delay = pauseDelay(maxInterKeyMs);
      timer = setTimeout(() => {
        timer = null;
        emit(detector.flush(at + delay));
      }, delay);
    }
  };

  const listener = onKeyDown as EventListener;
  listenTarget.addEventListener("keydown", listener, true);
  return () => {
    listenTarget.removeEventListener("keydown", listener, true);
    clearTimer();
  };
};

export type { ScanEvent, ScanListenerOptions, ScanTarget };
export default listenForScans;
