import { describe, expect, test } from "vitest";

import claimScanner from "../../lib/browser/claim-scanner";
import isScanClaimed from "../../lib/browser/is-scan-claimed";

describe("claimScanner and isScanClaimed", () => {
  test("should hold the scanner while any claim is held", () => {
    expect(isScanClaimed()).toBe(false);
    const first = claimScanner();
    const second = claimScanner();
    expect(isScanClaimed()).toBe(true);
    first();
    expect(isScanClaimed()).toBe(true);
    second();
    expect(isScanClaimed()).toBe(false);
  });

  test("should let a claim go once, however often its release is called", () => {
    const other = claimScanner();
    const release = claimScanner();
    release();
    release();
    expect(isScanClaimed()).toBe(true);
    other();
    expect(isScanClaimed()).toBe(false);
  });
});
