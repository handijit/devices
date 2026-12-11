import { TURKISH_ONLY } from "../helpers/keyboard-layout.helper";

/** Whether a scan holds a character only a layout mix-up produces. */
const hasTurkishOnlyCharacter = (text: string): boolean =>
  TURKISH_ONLY.test(text);

export default hasTurkishOnlyCharacter;
