import type { SerialHost, SerialLike } from "./serial.type";

/** `navigator.serial`, or null where the API is missing. */
const getSerial = (
  host: SerialHost | undefined = globalThis.navigator as SerialHost | undefined
): SerialLike | null => host?.serial ?? null;

export default getSerial;
