import textsOf from "../helpers/texts-of.helper";
import visibleCode from "./visible-code";
import type { ScanResult } from "../types/scanner";
import type { DevicesTextsOverrides } from "../types/texts";

/** A test scan's facts in words, for the tester's list. */
type ScanFacts = {
  code: string;
  speed: string;
  duration: string;
  suffix: string;
};

/** What arrived, how fast and with which suffix, in words. */
const describeScan = (
  scan: ScanResult,
  texts?: DevicesTextsOverrides
): ScanFacts => {
  const words = textsOf(texts).test;
  return {
    code: words.visible(visibleCode(scan.code)),
    speed: words.speedValue(scan.averageGapMs, scan.maxGapMs),
    duration: words.durationValue(scan.durationMs, scan.length),
    suffix: words.suffixes[scan.suffix],
  };
};

export type { ScanFacts };
export default describeScan;
