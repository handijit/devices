import fromTurkishQ from "./from-turkish-q";
import fromUsLayout from "./from-us-layout";
import hasTurkishOnlyCharacter from "./has-turkish-only-character";
import repairScannedCode from "./repair-scanned-code";
import type { ScanFinding } from "../types/diagnosis";
import type { ScanResult } from "../types/scanner";

/** A gap this share of the limit or more means the scanner is close to being missed. */
const SLOW_SHARE = 0.7;

const PRINTABLE_ASCII = /[\x20-\x7e]/;
const DIGIT = /\d/;
const NON_DIGIT = /\D/;
const NON_DIGITS = /\D/g;

const swapCase = (text: string): string =>
  [...text]
    .map((character) =>
      character === character.toLocaleUpperCase("en-US")
        ? character.toLocaleLowerCase("en-US")
        : character.toLocaleUpperCase("en-US")
    )
    .join("");

const isSubsequence = (short: string, long: string): boolean => {
  let index = 0;
  for (const character of long) if (character === short[index]) index += 1;
  return index === short.length;
};

const compare = (code: string, target: string): ScanFinding => {
  if (code === target) return { kind: "match" };
  if (fromTurkishQ(code) === target)
    return { kind: "layout-turkish-q", repaired: target };
  if (fromUsLayout(code) === target)
    return { kind: "layout-us", repaired: target };
  if (swapCase(code) === target) return { kind: "caps-lock" };
  if (code.length > target.length && code.endsWith(target))
    return {
      kind: "extra-prefix",
      extra: code.slice(0, code.length - target.length),
    };
  if (code.length > target.length && code.startsWith(target))
    return { kind: "extra-suffix", extra: code.slice(target.length) };
  if (code.length < target.length && isSubsequence(code, target))
    return { kind: "missing-characters", missing: target.length - code.length };
  if (
    code.length === target.length &&
    DIGIT.test(target) &&
    NON_DIGIT.test(target) &&
    code.replace(NON_DIGITS, "") === target.replace(NON_DIGITS, "")
  ) {
    // Digits right, everything else wrong: another layout (Turkish F, German…). Without a
    // digit in the label nothing was right, and the scan is a plain mismatch.
    return { kind: "layout-other" };
  }
  return { kind: "mismatch", expected: target };
};

/**
 * What a test scan tells about the scanner's set-up. With `expected` (the text printed under
 * the test bar code) the comparison is exact; without it, only what the scan itself proves.
 * `maxInterKeyMs` is the limit in effect, for the speed warning.
 */
const diagnoseScan = (
  scan: ScanResult,
  expected: string | null,
  maxInterKeyMs: number
): ScanFinding[] => {
  const findings: ScanFinding[] = [];
  const code = scan.code;
  const target = expected?.trim() ?? "";

  if (target !== "") {
    findings.push(compare(code, target));
  } else {
    const repair = repairScannedCode(code);
    if (repair.kind === "certain")
      findings.push({ kind: "layout-turkish-q", repaired: repair.code });
  }

  const unexplained = [
    ...new Set(
      [...code].filter(
        (character) =>
          !PRINTABLE_ASCII.test(character) &&
          !hasTurkishOnlyCharacter(character)
      )
    ),
  ].join("");
  if (unexplained !== "")
    findings.push({ kind: "unknown-characters", characters: unexplained });
  if (scan.suffix === "none") findings.push({ kind: "no-suffix" });
  if (scan.suffix === "tab") findings.push({ kind: "tab-suffix" });
  if (scan.maxGapMs > maxInterKeyMs * SLOW_SHARE)
    findings.push({ kind: "slow", maxGapMs: scan.maxGapMs });
  return findings;
};

export default diagnoseScan;
