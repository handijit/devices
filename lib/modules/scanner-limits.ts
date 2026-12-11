/** The ranges a settings screen offers; values outside them fall back to the default. */
const SCANNER_LIMITS = Object.freeze({
  minLength: Object.freeze({ min: 2, max: 32 }),
  maxInterKeyMs: Object.freeze({ min: 10, max: 150 }),
});

export default SCANNER_LIMITS;
