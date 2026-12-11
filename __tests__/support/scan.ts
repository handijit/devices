import type { KeyInput, ScanResult } from "../../lib/index";

/** Key presses typing `code` from `start`, one every `gap` ms, then `suffix` (if any) after `suffixGap`. */
const burst = (
  code: string,
  {
    start = 0,
    gap = 5,
    suffix = "Enter",
    suffixGap = gap,
  }: {
    start?: number;
    gap?: number;
    suffix?: string | null;
    suffixGap?: number;
  } = {}
): KeyInput[] => {
  const keys: KeyInput[] = [...code].map((key, index) => ({
    key,
    timeStamp: start + index * gap,
  }));
  if (suffix !== null) {
    const last = start + ([...code].length - 1) * gap;
    keys.push({ key: suffix, timeStamp: last + suffixGap });
  }
  return keys;
};

/** A finished scan with the given fields over neutral defaults. */
const scanResult = (fields: Partial<ScanResult> = {}): ScanResult => ({
  code: "KRT-001",
  suffix: "enter",
  durationMs: 30,
  averageGapMs: 5,
  maxGapMs: 5,
  length: 7,
  ...fields,
});

export { burst, scanResult };
