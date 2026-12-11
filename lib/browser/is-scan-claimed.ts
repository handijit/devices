import { heldClaims } from "./claims.helper";

/** Whether any screen holds the scanner. */
const isScanClaimed = (): boolean => heldClaims() > 0;

export default isScanClaimed;
