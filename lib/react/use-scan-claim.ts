import { useLayoutEffect } from "react";

import { claimScanner } from "@handijitcom/devices/browser";

/**
 * Takes the scanner while `isActive`, from before the screen is painted; a global scan yields
 * until the screen lets go.
 */
const useScanClaim = (isActive = true): void => {
  useLayoutEffect(() => (isActive ? claimScanner() : undefined), [isActive]);
};

export default useScanClaim;
