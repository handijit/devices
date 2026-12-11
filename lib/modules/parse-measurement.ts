import type { Measurement } from "../types/measurement";

/**
 * A measuring instrument in keyboard mode (a paint thickness gauge, a moisture meter, a
 * thermometer with a USB output) types its reading as a burst like a scanner: `125`, `125 µm`,
 * `0,125mm`, `4.9 mil`, `-3.5°C`, then Enter. The parser reads the number and the unit as they
 * came; `toMicrometres` converts the lengths a coating gauge reports.
 */

/** Options of `parseMeasurement`. */
type MeasurementOptions = {
  /** The unit of a reading that names none. Default none (null). */
  defaultUnit?: string | null;
};

const READING =
  /^([+-]?)\s*(\d+(?:[.,]\d+)?|[.,]\d+)\s*([a-zA-Zµμ°%][a-zA-Zµμ°%/0-9]*)?$/;

const MICRO_SIGNS = /[µμ]/g;

const unitOf = (text: string): string => {
  const unit = text.toLowerCase().replace(MICRO_SIGNS, "u");
  return unit === "mils" ? "mil" : unit;
};

/** An instrument's typed reading as a number and the unit written after it; null when unreadable. */
const parseMeasurement = (
  text: string,
  { defaultUnit = null }: MeasurementOptions = {}
): Measurement | null => {
  const match = READING.exec(text.trim());
  if (match === null) return null;
  const [, sign, digits, unitText] = match as unknown as [
    string,
    string,
    string,
    string | undefined,
  ];
  const value = Number(`${sign}${digits.replace(",", ".")}`);
  return {
    value: value === 0 ? 0 : value,
    unit: unitText === undefined ? defaultUnit : unitOf(unitText),
  };
};

export type { MeasurementOptions };
export default parseMeasurement;
