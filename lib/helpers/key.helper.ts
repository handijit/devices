import { GROUP_SEPARATOR } from "../constants/scanner.constants";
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

/**
 * The group separator (GS) of a GS1 code, which a keyboard has no key for: scanners type it as
 * Ctrl+]. Another layout names that key otherwise, so its place on the keyboard counts too.
 */
const isGroupSeparator = (input: KeyInput): boolean =>
  input.ctrlKey === true &&
  input.altKey !== true &&
  input.metaKey !== true &&
  input.isComposing !== true &&
  (input.key === "]" ||
    input.key === GROUP_SEPARATOR ||
    input.code === "BracketRight");

/** Ctrl on its own, held down before the key it changes. */
const isBareControl = (input: KeyInput): boolean =>
  input.key === "Control" &&
  input.altKey !== true &&
  input.metaKey !== true &&
  input.isComposing !== true;

export { isBareControl, isCharacterKey, isGroupSeparator, isShortcut };
