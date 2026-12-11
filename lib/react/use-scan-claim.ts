import { useEffect } from "react";

import { claimScanner } from "@handijitcom/devices/browser";

/** Takes the scanner while `isActive`; a global scan yields until the screen lets go. */
const useScanClaim = (isActive = true): void => {
  useEffect(() => (isActive ? claimScanner() : undefined), [isActive]);
};

export default useScanClaim;
