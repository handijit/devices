import { fail, serialTexts } from "./serial.helper";
import type { SerialPortLike, SerialTexts } from "./serial.type";

/** Options of `writeSerial`. */
type WriteSerialOptions = { texts?: Partial<SerialTexts> };

/** Sends bytes (or text, as UTF-8) to an open port; rejects with `WRITE_FAILED`. */
const writeSerial = async (
  port: SerialPortLike,
  data: Uint8Array | string,
  { texts }: WriteSerialOptions = {}
): Promise<void> => {
  const words = serialTexts(texts);
  if (port.writable === null) throw fail("WRITE_FAILED", words);
  let writer: WritableStreamDefaultWriter<Uint8Array>;
  try {
    // A stream another write still holds is locked: that write's failure is this one's too.
    writer = port.writable.getWriter();
  } catch (error) {
    throw fail("WRITE_FAILED", words, error);
  }
  try {
    await writer.write(
      typeof data === "string" ? new TextEncoder().encode(data) : data
    );
  } catch (error) {
    throw fail("WRITE_FAILED", words, error);
  } finally {
    writer.releaseLock();
  }
};

export type { WriteSerialOptions };
export default writeSerial;
