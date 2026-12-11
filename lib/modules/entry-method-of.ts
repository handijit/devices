import {
  DEFAULT_ENTRY_MIN_LENGTH,
  SUFFIX_GAP_FACTOR,
} from "../constants/scanner.constants";
import SCANNER_DEFAULTS from "./scanner-defaults";
import type { EntryMethod, EntryMethodOptions } from "../types/scanner";

/**
 * Whether the code in a field came from a scanner or a keyboard, from the times of the keys
 * that typed it (`keyTimes`, one per character of `text`) and of the Enter that sent it. A code
 * pasted, edited or typed slowly counts as typed; so does one shorter than `minLength`. The
 * rules are the detector's: each gap at most `maxInterKeyMs`, the Enter within twice that.
 */
const entryMethodOf = (
  keyTimes: readonly number[],
  text: string,
  enterAt: number,
  {
    maxInterKeyMs = SCANNER_DEFAULTS.maxInterKeyMs,
    minLength = DEFAULT_ENTRY_MIN_LENGTH,
  }: EntryMethodOptions = {}
): EntryMethod => {
  const characters = [...text];
  if (characters.length < minLength || keyTimes.length !== characters.length)
    return "typed";
  for (let index = 1; index < keyTimes.length; index += 1) {
    const gap = (keyTimes[index] as number) - (keyTimes[index - 1] as number);
    if (gap < 0 || gap > maxInterKeyMs) return "typed";
  }
  const suffixGap = enterAt - (keyTimes[keyTimes.length - 1] as number);
  return suffixGap >= 0 && suffixGap <= maxInterKeyMs * SUFFIX_GAP_FACTOR
    ? "scanned"
    : "typed";
};

export default entryMethodOf;
