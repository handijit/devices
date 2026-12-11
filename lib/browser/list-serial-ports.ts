import getSerial from "./get-serial";
import type { SerialLike, SerialPortLike } from "./serial.type";

/** The ports the user has already granted (no prompt). */
const listSerialPorts = async (
  serial: SerialLike | null = getSerial()
): Promise<SerialPortLike[]> => (serial === null ? [] : serial.getPorts());

export default listSerialPorts;
