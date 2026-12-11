import getSerial from "./get-serial";
import { errorName, fail, serialTexts } from "./serial.helper";
import type {
  SerialLike,
  SerialPortFilter,
  SerialPortLike,
  SerialTexts,
} from "./serial.type";

/** Options of `requestSerialPort`. */
type RequestPortOptions = {
  filters?: SerialPortFilter[];
  /** Default `navigator.serial`. */
  serial?: SerialLike | null;
  texts?: Partial<SerialTexts>;
};

/**
 * Asks the user to pick a port (Electron: the main process's `select-serial-port` handler
 * picks). Resolves null when the user cancels; rejects with a `DeviceError` (`NOT_SUPPORTED`,
 * `NOT_ALLOWED`) otherwise.
 */
const requestSerialPort = async ({
  filters,
  serial = getSerial(),
  texts,
}: RequestPortOptions = {}): Promise<SerialPortLike | null> => {
  const words = serialTexts(texts);
  if (serial === null) throw fail("NOT_SUPPORTED", words);
  try {
    return await serial.requestPort(filters === undefined ? {} : { filters });
  } catch (error) {
    if (errorName(error) === "NotFoundError") return null;
    throw fail("NOT_ALLOWED", words, error);
  }
};

export type { RequestPortOptions };
export default requestSerialPort;
