/** A reading typed by an instrument. */
type Measurement = {
  value: number;
  /**
   * The unit as written, lower-cased, with the micro sign spelled `u` (`µm`, `μm` → `um`) and
   * `mils` read as `mil`; the default unit when none was written; null when neither.
   */
  unit: string | null;
};

export type { Measurement };
