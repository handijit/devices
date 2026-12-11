/**
 * Keyboard layout mix-ups between a scanner and the computer. A scanner in keyboard mode sends
 * key positions, not characters: the computer turns them into characters with its own layout.
 * Most scanners leave the factory as a US keyboard, while Turkish computers use the Turkish Q
 * layout, so a code that holds "i", "-", "." or "/" arrives as "ı", "*", "ç" or "." — and the
 * product is not found. Digits and capital letters are the same on both layouts.
 *
 * Each pair is one key: what the US layout types there, and what Turkish Q types there.
 */
const US_TO_TURKISH_Q: readonly (readonly [string, string])[] = [
  ["`", '"'],
  ["~", "é"],
  ["@", "'"],
  ["#", "^"],
  ["$", "+"],
  ["^", "&"],
  ["&", "/"],
  ["*", "("],
  ["(", ")"],
  [")", "="],
  ["-", "*"],
  ["_", "?"],
  ["=", "-"],
  ["+", "_"],
  ["i", "ı"],
  ["[", "ğ"],
  ["{", "Ğ"],
  ["]", "ü"],
  ["}", "Ü"],
  ["\\", ","],
  ["|", ";"],
  [";", "ş"],
  [":", "Ş"],
  ["'", "i"],
  ['"', "İ"],
  [",", "ö"],
  ["<", "Ö"],
  [".", "ç"],
  [">", "Ç"],
  ["/", "."],
  ["?", ":"],
];

/** Turkish Q's character → the US character the scanner meant. */
const FROM_TURKISH_Q: ReadonlyMap<string, string> = new Map(
  US_TO_TURKISH_Q.map(([us, turkish]) => [turkish, us])
);

/** US character → the Turkish Q character a scanner set to Turkish meant. */
const FROM_US: ReadonlyMap<string, string> = new Map(
  US_TO_TURKISH_Q.map(([us, turkish]) => [us, turkish])
);

/**
 * Characters only Turkish Q produces from a US scanner: a bar code (CODE128, EAN, ITF) holds
 * ASCII only, so one of these in a scan proves the layouts differ.
 */
const TURKISH_ONLY = /[ıİğĞüÜşŞöÖçÇé]/;

/** Each character of `text` through `table`; one not in it stays. */
const mapEach = (text: string, table: ReadonlyMap<string, string>): string =>
  [...text].map((character) => table.get(character) ?? character).join("");

export { FROM_TURKISH_Q, FROM_US, mapEach, TURKISH_ONLY };
