import { FROM_US, mapEach } from "../helpers/keyboard-layout.helper";

/** A scan typed under a US layout by a scanner set to Turkish Q, as the scanner meant it. */
const fromUsLayout = (text: string): string => mapEach(text, FROM_US);

export default fromUsLayout;
