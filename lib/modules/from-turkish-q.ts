import { FROM_TURKISH_Q, mapEach } from "../helpers/keyboard-layout.helper";

/** A scan typed under Turkish Q by a US scanner, as the scanner meant it. */
const fromTurkishQ = (text: string): string => mapEach(text, FROM_TURKISH_Q);

export default fromTurkishQ;
