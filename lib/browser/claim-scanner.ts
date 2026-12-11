import { changeClaims } from "./claims.helper";

/** Takes the scanner; the returned function lets it go (calling it again does nothing). */
const claimScanner = (): (() => void) => {
  changeClaims(1);
  let isHeld = true;
  return () => {
    if (!isHeld) return;
    isHeld = false;
    changeClaims(-1);
  };
};

export default claimScanner;
