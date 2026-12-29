import { ScanDetector, SCANNER_DEFAULTS } from "@handijitcom/devices";
import type { ScanResult, ScanSuffixSetting } from "@handijitcom/devices";

import { choiceBoxOf, giveBackChoice } from "./choice-box";
import type { ChoiceText } from "./choice-box";
import isEditableTarget from "./is-editable-target";
import isScanFieldTarget from "./is-scan-field-target";

/**
 * Where the scan landed: outside any field, in a field marked `data-scan-field`, or in a typed-in
 * choice that takes no codes itself.
 */
type ScanTarget = "outside" | "scan-field" | "choice";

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
   * `screen`: also those into a typed-in choice (`role="combobox"`), for a screen that reads codes
   * itself: the code is the screen's, and the choice gets back what it held. A search box and a
   * choice inside `data-takes-codes` keep the code.
   */
  scope?: "outside" | "scan-fields" | "screen";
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
 * be told from a key press yet and reaches the page. A choice keeps its keys until the scanner's
 * Enter or Tab: a fast typist loses none, so a scan without a suffix stays in it.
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
  let choice: ChoiceText | null = null;
  let isGivingBack = false;

  const emit = (scan: ScanResult | null): void => {
    if (scan === null || (target === "choice" && scan.suffix === "none"))
      return;
    onScan({ ...scan, target });
  };
  const clearTimer = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (isGivingBack) return;
    const isEditable = isEditableTarget(event.target);
    const isScanField = isEditable && isScanFieldTarget(event.target);
    const box =
      scope === "screen" && !isScanField ? choiceBoxOf(event.target) : null;
    const isRead = box !== null || (scope !== "outside" && isScanField);
    if (isEditable && !isRead) {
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
    target = isScanField ? "scan-field" : box === null ? "outside" : "choice";
    // A burst's first key finds the box as it was; so does the key that follows the focus there.
    if (box === null) choice = null;
    else if (!verdict.isBurst || choice?.box !== box)
      choice = { box, text: box.value };
    if (verdict.isBurst && !isEditable) {
      event.preventDefault();
      if (verdict.scan !== null) event.stopPropagation();
    }
    if (verdict.scan !== null && verdict.scan.suffix !== "none") {
      if (choice !== null) {
        event.preventDefault();
        event.stopPropagation();
        isGivingBack = true;
        giveBackChoice(choice);
        isGivingBack = false;
      }
      emit(verdict.scan);
    }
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
