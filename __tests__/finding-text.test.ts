import { describe, expect, test } from "vitest";

import DEVICES_TEXTS from "../lib/modules/devices-texts";
import findingText from "../lib/modules/finding-text";
import type { ScanFinding } from "../lib/index";

const words = DEVICES_TEXTS.findings;

const TEXTS: [ScanFinding, string][] = [
  [{ kind: "match" }, words.match],
  [{ kind: "mismatch", expected: "E" }, words.mismatch("E")],
  [{ kind: "layout-turkish-q", repaired: "R" }, words.layoutTurkishQ("R")],
  [{ kind: "layout-us", repaired: "R" }, words.layoutUs("R")],
  [{ kind: "layout-other" }, words.layoutOther],
  [{ kind: "caps-lock" }, words.capsLock],
  [{ kind: "extra-prefix", extra: "P" }, words.extraPrefix("P")],
  [{ kind: "extra-suffix", extra: "S" }, words.extraSuffix("S")],
  [{ kind: "missing-characters", missing: 3 }, words.missing(3)],
  [{ kind: "no-suffix" }, words.noSuffix],
  [{ kind: "tab-suffix" }, words.tabSuffix],
  [{ kind: "slow", maxGapMs: 30.5 }, words.slow(30.5)],
  [{ kind: "unknown-characters", characters: "\x02" }, words.unknown("\x02")],
];

describe("findingText", () => {
  test.each(TEXTS)("should word %j", (finding, text) => {
    expect(findingText(finding)).toBe(text);
  });

  test("should use the program's words where given", () => {
    expect(
      findingText(
        { kind: "missing-characters", missing: 2 },
        { findings: { missing: (count) => `${String(count)} missing` } }
      )
    ).toBe("2 missing");
    expect(findingText({ kind: "match" }, { findings: {} })).toBe(words.match);
  });
});
