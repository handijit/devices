/**
 * Reading a weighing scale's line. Scales on a serial port send their weight continuously or
 * on request, in a handful of shapes:
 *
 * - `ST,GS,+0001.234kg` (status, mode, weight; CAS, many Chinese indicators)
 * - `US,NT,-   0.150 kg` (unstable, net)
 * - `+001.234kg`, `   1.234 kg`, `1,234 kg` (the weight alone; a decimal comma in Turkey)
 * - `OL,GS,+------kg` (overload)
 *
 * framed or not by STX/ETX. The parser takes what is common to them; a scale whose protocol
 * differs gets its own parser in the program.
 */

type WeightUnit = "kg" | "g" | "lb" | "oz";

/** A weight read from a scale. */
type ScaleWeight = {
  kind: "weight";
  /** As the scale wrote it, signed. */
  value: number;
  unit: WeightUnit;
  /** The weight in grams, to three decimals. */
  grams: number;
  /** `stable` (ST), `unstable` (US, the pan still moves), or `unknown` (not said). */
  stability: "stable" | "unstable" | "unknown";
  /** Gross (GS), net (NT) or tare (TR), when the scale says. */
  mode: "gross" | "net" | "tare" | null;
};

/** What a scale's line says: a weight, an overload, or nothing readable (null). */
type ScaleReading = ScaleWeight | { kind: "overload" };

/** Options of `parseScaleReading`. */
type ScaleParseOptions = {
  /** The unit of a line that names none. Default `kg`. */
  defaultUnit?: WeightUnit;
};

const GRAMS_PER: Record<WeightUnit, number> = {
  kg: 1000,
  g: 1,
  lb: 453.59237,
  oz: 28.349523125,
};

const STABILITY: Readonly<Record<string, ScaleWeight["stability"]>> = {
  ST: "stable",
  US: "unstable",
};
const MODES: Readonly<Record<string, NonNullable<ScaleWeight["mode"]>>> = {
  GS: "gross",
  GW: "gross",
  NT: "net",
  NW: "net",
  TR: "tare",
};

/** STX, ETX and the other framing bytes a scale wraps its line in. */
// eslint-disable-next-line no-control-regex -- matching control characters is the point.
const FRAMING = /[\x00-\x1f\x7f]/g;

const TOKEN_SEPARATOR = /\s*,\s*/;

const WEIGHT = /^([+-]?)\s*(\d+(?:[.,]\d+)?)\s*,?\s*(kg|g|lb|oz)?$/i;

/** A scale's line as a weight, an overload, or null when nothing in it is readable. */
const parseScaleReading = (
  line: string,
  { defaultUnit = "kg" }: ScaleParseOptions = {}
): ScaleReading | null => {
  const tokens = line.replace(FRAMING, "").trim().split(TOKEN_SEPARATOR);
  let stability: ScaleWeight["stability"] = "unknown";
  let mode: ScaleWeight["mode"] = null;
  while (tokens.length > 1) {
    const head = (tokens[0] as string).toUpperCase();
    if (head === "OL") return { kind: "overload" };
    // Own keys only: an inherited name is not a status a scale sends.
    if (Object.hasOwn(STABILITY, head))
      stability = STABILITY[head] as ScaleWeight["stability"];
    else if (Object.hasOwn(MODES, head))
      mode = MODES[head] as ScaleWeight["mode"];
    else break;
    tokens.shift();
  }
  const match = WEIGHT.exec(tokens.join(","));
  if (match === null) return null;
  const [, sign, digits, unitText] = match as unknown as [
    string,
    string,
    string,
    string | undefined,
  ];
  const unit =
    (unitText?.toLowerCase() as WeightUnit | undefined) ?? defaultUnit;
  const value = Number(`${sign}${digits.replace(",", ".")}`);
  return {
    kind: "weight",
    value: value === 0 ? 0 : value,
    unit,
    grams: Math.round(value * GRAMS_PER[unit] * 1000) / 1000 || 0,
    stability,
    mode,
  };
};

export type { ScaleParseOptions, ScaleReading, ScaleWeight, WeightUnit };
export default parseScaleReading;
