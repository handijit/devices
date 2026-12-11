import { describe, expect, test } from "vitest";

import findingTone from "../lib/modules/finding-tone";
import type { ScanFinding } from "../lib/index";

const TONES: [ScanFinding, string][] = [
  [{ kind: "match" }, "success"],
  [{ kind: "tab-suffix" }, "info"],
  [{ kind: "no-suffix" }, "info"],
  [{ kind: "slow", maxGapMs: 30 }, "info"],
  [{ kind: "layout-turkish-q", repaired: "A" }, "warning"],
  [{ kind: "layout-us", repaired: "A" }, "warning"],
  [{ kind: "caps-lock" }, "warning"],
  [{ kind: "mismatch", expected: "A" }, "danger"],
  [{ kind: "layout-other" }, "danger"],
  [{ kind: "extra-prefix", extra: "A" }, "danger"],
  [{ kind: "extra-suffix", extra: "A" }, "danger"],
  [{ kind: "missing-characters", missing: 1 }, "danger"],
  [{ kind: "unknown-characters", characters: "\x02" }, "danger"],
];

describe("findingTone", () => {
  test.each(TONES)("should colour %j as %s", (finding, tone) => {
    expect(findingTone(finding)).toBe(tone);
  });
});
