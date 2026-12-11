/**
 * A plate recognition camera hands its reading over as a file in a folder (the image named
 * after the plate, e.g. `20261114_083015_34ABC123_lane1.jpg`) or a line of text. The program
 * watches the folder; this finds the plate in the name. What a valid plate is stays with its
 * owner: the program passes the check (a Turkish licence plate validator, for instance), and
 * the package only tries the name's pieces against it.
 */

/** Options of `readPlateFromText`. */
type PlateTextOptions = {
  /** Whether a key (no spaces or hyphens, upper case) is a plate. */
  isPlate: (key: string) => boolean;
  /** The most adjacent pieces joined into one candidate (`34_ABC_123`). Default 3. */
  maxPieces?: number;
};

/** A file's extension, and what splits a name into pieces. */
const EXTENSION = /\.[a-z0-9]{1,5}$/i;
const SEPARATORS = /[^\p{L}\p{N}]+/u;

/**
 * The first plate in a camera's file name or line: each piece, then two and three adjacent
 * pieces joined, tried in order from the left; the key (`34ABC123`) or null. Letters are
 * upper-cased by the locale-independent rule (a plate's `i` is the Latin I).
 */
const readPlateFromText = (
  text: string,
  { isPlate, maxPieces = 3 }: PlateTextOptions
): string | null => {
  const pieces = text
    .trim()
    .replace(EXTENSION, "")
    .split(SEPARATORS)
    .filter((piece) => piece !== "")
    .map((piece) => piece.toUpperCase());
  for (let start = 0; start < pieces.length; start += 1) {
    for (let count = 1; count <= maxPieces; count += 1) {
      if (start + count > pieces.length) break;
      const key = pieces.slice(start, start + count).join("");
      if (isPlate(key)) return key;
    }
  }
  return null;
};

export type { PlateTextOptions };
export default readPlateFromText;
