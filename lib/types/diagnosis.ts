/** One thing a test scan tells about the scanner's set-up. */
type ScanFinding =
  | { kind: "match" }
  | { kind: "mismatch"; expected: string }
  | { kind: "layout-turkish-q"; repaired: string }
  | { kind: "layout-us"; repaired: string }
  | { kind: "layout-other" }
  | { kind: "caps-lock" }
  | { kind: "extra-prefix"; extra: string }
  | { kind: "extra-suffix"; extra: string }
  | { kind: "missing-characters"; missing: number }
  | { kind: "no-suffix" }
  | { kind: "tab-suffix" }
  | { kind: "slow"; maxGapMs: number }
  | { kind: "unknown-characters"; characters: string };

/** How serious a finding is, for its colour. */
type FindingTone = "success" | "warning" | "danger" | "info";

export type { FindingTone, ScanFinding };
