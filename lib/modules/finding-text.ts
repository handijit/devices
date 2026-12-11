import textsOf from "../helpers/texts-of.helper";
import type { ScanFinding } from "../types/diagnosis";
import type { DevicesTextsOverrides } from "../types/texts";

/** A finding in words that say what to do (Turkish unless `texts` say otherwise). */
const findingText = (
  finding: ScanFinding,
  texts?: DevicesTextsOverrides
): string => {
  const words = textsOf(texts).findings;
  switch (finding.kind) {
    case "match":
      return words.match;
    case "mismatch":
      return words.mismatch(finding.expected);
    case "layout-turkish-q":
      return words.layoutTurkishQ(finding.repaired);
    case "layout-us":
      return words.layoutUs(finding.repaired);
    case "layout-other":
      return words.layoutOther;
    case "caps-lock":
      return words.capsLock;
    case "extra-prefix":
      return words.extraPrefix(finding.extra);
    case "extra-suffix":
      return words.extraSuffix(finding.extra);
    case "missing-characters":
      return words.missing(finding.missing);
    case "no-suffix":
      return words.noSuffix;
    case "tab-suffix":
      return words.tabSuffix;
    case "slow":
      return words.slow(finding.maxGapMs);
    case "unknown-characters":
      return words.unknown(finding.characters);
  }
};

export default findingText;
