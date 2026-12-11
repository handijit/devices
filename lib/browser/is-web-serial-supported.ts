import getSerial from "./get-serial";
import type { SerialHost } from "./serial.type";

/** Whether serial devices can be used here. */
const isWebSerialSupported = (host?: SerialHost): boolean =>
  getSerial(host) !== null;

export default isWebSerialSupported;
