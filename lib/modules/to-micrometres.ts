import type { Measurement } from "../types/measurement";

/** Micrometres per unit, for the lengths a coating thickness gauge reports. */
const MICROMETRES: ReadonlyMap<string, number> = new Map<string, number>([
  ["um", 1],
  ["mm", 1000],
  // 1 mil = 0.001 inch = 25.4 µm (the inch is exactly 25.4 mm).
  ["mil", 25.4],
]);

/** A length reading in micrometres (µm, mm, mil), rounded to 0.001; null for other units. */
const toMicrometres = (measurement: Measurement): number | null => {
  const factor =
    measurement.unit === null ? undefined : MICROMETRES.get(measurement.unit);
  if (factor === undefined) return null;
  return Math.round(measurement.value * factor * 1000) / 1000 || 0;
};

export default toMicrometres;
