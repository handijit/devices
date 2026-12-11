import { TURKISH_ONLY } from "../helpers/keyboard-layout.helper";
import fromTurkishQ from "./from-turkish-q";

/** What `repairScannedCode` found. */
type LayoutRepair =
  /** Proven mix-up: the code read back with certainty. */
  | { kind: "certain"; code: string; layout: "turkish-q" }
  /** Maybe: a code to try only after the code as scanned found nothing. */
  | { kind: "candidate"; code: string; layout: "turkish-q" }
  | { kind: "none" };

const ASTERISKS = /\*/g;

/**
 * Reads a scanned code back when the layouts were mixed up. A Turkish letter proves the
 * mix-up and the whole code is mapped key by key. Without one, a "*" (where a US "-" lands on
 * Turkish Q) only suggests it: the caller tries the original first.
 */
const repairScannedCode = (code: string): LayoutRepair => {
  if (TURKISH_ONLY.test(code))
    return { kind: "certain", code: fromTurkishQ(code), layout: "turkish-q" };
  if (code.includes("*"))
    return {
      kind: "candidate",
      code: code.replace(ASTERISKS, "-"),
      layout: "turkish-q",
    };
  return { kind: "none" };
};

export type { LayoutRepair };
export default repairScannedCode;
