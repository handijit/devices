import {
  GROUP_SEPARATOR,
  PASSIVE_KEYS,
  SUFFIX_GAP_FACTOR,
} from "../constants/scanner.constants";
import {
  isBareControl,
  isCharacterKey,
  isGroupSeparator,
  isShortcut,
} from "../helpers/key.helper";
import type {
  KeyInput,
  KeyVerdict,
  ScanDetectorOptions,
  ScanResult,
  ScanSuffix,
} from "../types/scanner";

/**
 * Telling a barcode scanner from a person. A scanner in keyboard mode ("HID keyboard wedge")
 * types the code as a burst of key presses a few milliseconds apart, usually followed by Enter
 * or Tab; a person rarely types two keys within 35 ms. The detector watches key presses and
 * reports a scan when a burst of at least `minLength` characters, each within `maxInterKeyMs`
 * of the one before, ends with the expected suffix (or, with suffix `any`, with a pause). It
 * is pure: a listener feeds it keyboard events and a timer.
 */
class ScanDetector {
  private characters: string[] = [];
  private times: number[] = [];

  constructor(private options: ScanDetectorOptions) {}

  /** Takes new options and starts over. */
  configure(options: ScanDetectorOptions): void {
    this.options = options;
    this.reset();
  }

  /** Forgets the current burst. */
  reset(): void {
    this.characters = [];
    this.times = [];
  }

  /** How many characters the current burst holds. */
  get pending(): number {
    return this.characters.length;
  }

  /** The scan the burst makes; only called with at least one character. */
  private result(suffix: ScanSuffix, endAt: number): ScanResult {
    const gaps = this.times
      .slice(1)
      .map((time, index) => time - (this.times[index] as number));
    const first = this.times[0] as number;
    const last = this.times[this.times.length - 1] as number;
    return {
      code: this.characters.join(""),
      suffix,
      durationMs: Math.max(0, Math.round(endAt - first)),
      averageGapMs:
        gaps.length === 0
          ? 0
          : Math.round(((last - first) / gaps.length) * 10) / 10,
      maxGapMs: gaps.length === 0 ? 0 : Math.round(Math.max(...gaps) * 10) / 10,
      length: this.characters.length,
    };
  }

  /**
   * A burst that stopped without a suffix, if it is long enough and the suffix setting takes
   * a pause; `now` must be past the burst's last character by more than `maxInterKeyMs`.
   */
  flush(now: number): ScanResult | null {
    const last = this.times[this.times.length - 1];
    if (last === undefined || now - last <= this.options.maxInterKeyMs)
      return null;
    const scan =
      this.options.suffix === "any" &&
      this.characters.length >= this.options.minLength
        ? this.result("none", last)
        : null;
    this.reset();
    return scan;
  }

  /** Whether a key pressed now still belongs to the burst. */
  private isRunning(now: number): boolean {
    const last = this.times[this.times.length - 1];
    return (
      last !== undefined &&
      now >= last &&
      now - last <= this.options.maxInterKeyMs
    );
  }

  /** Reads one key press. */
  key(input: KeyInput): KeyVerdict {
    // Only inside a burst: pressed by a person, Ctrl and Ctrl+] are no part of a code.
    if (this.isRunning(input.timeStamp)) {
      if (isBareControl(input)) return { scan: null, isBurst: true };
      if (isGroupSeparator(input)) {
        this.characters.push(GROUP_SEPARATOR);
        this.times.push(input.timeStamp);
        return { scan: null, isBurst: true };
      }
    }
    if (isShortcut(input)) {
      // A burst that had already paused is a finished scan, whatever key follows it.
      const scan = this.flush(input.timeStamp);
      this.reset();
      return { scan, isBurst: false };
    }
    if (PASSIVE_KEYS.has(input.key ?? "")) {
      const scan = this.flush(input.timeStamp);
      return { scan, isBurst: this.characters.length > 0 };
    }
    const last = this.times[this.times.length - 1];
    const gap =
      last === undefined ? Number.POSITIVE_INFINITY : input.timeStamp - last;

    if (input.key === "Enter" || input.key === "Tab") {
      const suffix: ScanSuffix = input.key === "Enter" ? "enter" : "tab";
      const isExpected =
        this.options.suffix === "any" || this.options.suffix === suffix;
      const isScan =
        isExpected &&
        this.characters.length >= this.options.minLength &&
        gap >= 0 &&
        gap <= this.options.maxInterKeyMs * SUFFIX_GAP_FACTOR;
      const scan = isScan
        ? this.result(suffix, input.timeStamp)
        : this.flush(input.timeStamp);
      this.reset();
      return { scan, isBurst: isScan };
    }

    if (!isCharacterKey(input)) {
      const scan = this.flush(input.timeStamp);
      this.reset();
      return { scan, isBurst: false };
    }

    let scan: ScanResult | null = null;
    if (gap > this.options.maxInterKeyMs || gap < 0) {
      scan = this.flush(input.timeStamp);
      this.reset();
    }
    this.characters.push(input.key as string);
    this.times.push(input.timeStamp);
    return { scan, isBurst: this.characters.length >= 2 };
  }
}

export default ScanDetector;
