import type { KeyInput } from "../types/scanner";

/** AltGr arrives as Ctrl+Alt on Windows and types a printable character (@ on Turkish Q). */
const isAltGr = (input: Pick<KeyInput, "ctrlKey" | "altKey">): boolean =>
  input.ctrlKey === true && input.altKey === true;

/** A press that is a shortcut or a composition, never a scanner's character. */
const isShortcut = (input: KeyInput): boolean =>
  input.isComposing === true ||
  input.metaKey === true ||
  (input.ctrlKey === true && !isAltGr(input));

/** A press that types one character (AltGr included, a bare Alt combination not). */
const isCharacterKey = (input: KeyInput): boolean =>
  typeof input.key === "string" &&
  input.key.length === 1 &&
  (input.altKey !== true || isAltGr(input));

export { isCharacterKey, isShortcut };
