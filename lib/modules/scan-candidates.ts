import repairScannedCode from "./repair-scanned-code";
import type { ScannerSettings } from "../types/scanner";

/**
 * The codes a scan is looked up by, in order: as scanned (trimmed), then read back from a
 * layout mix-up when the setting allows it. A repair always differs from the code it repairs
 * (every Turkish-only letter has its US key, and a candidate replaces at least one `*`).
 */
const scanCandidates = (
  code: string,
  settings: Pick<ScannerSettings, "repairLayout"> = { repairLayout: true }
): string[] => {
  const trimmed = code.trim();
  if (!settings.repairLayout) return [trimmed];
  const repair = repairScannedCode(trimmed);
  return repair.kind === "none" ? [trimmed] : [trimmed, repair.code];
};

export default scanCandidates;
