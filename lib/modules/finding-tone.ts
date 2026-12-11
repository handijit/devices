import type { FindingTone, ScanFinding } from "../types/diagnosis";

/** How serious a finding is, for its colour. */
const findingTone = (finding: ScanFinding): FindingTone => {
  switch (finding.kind) {
    case "match":
      return "success";
    case "tab-suffix":
    case "no-suffix":
    case "slow":
      return "info";
    case "layout-turkish-q":
    case "layout-us":
    case "caps-lock":
      return "warning";
    default:
      return "danger";
  }
};

export default findingTone;
