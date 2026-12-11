/**
 * The scanner claim's count. A screen that reads the scanner itself (a scanner test, a screen
 * with its own scan bar) takes it while it is shown; a global scan listener stays out of the way
 * while any claim is held. The count lives in this entry, which the React entry reaches by the
 * package's published name, so a page holds one count whichever entries it imports.
 */
let claims = 0;

/** How many claims are held. */
const heldClaims = (): number => claims;

/** One more claim (`+1`) or one fewer (`-1`). */
const changeClaims = (step: 1 | -1): void => {
  claims += step;
};

export { changeClaims, heldClaims };
