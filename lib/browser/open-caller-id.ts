import { CALLER_ID_INIT, createCallerIdReader } from "@handijitcom/devices";
import type { CallerIdEvent } from "@handijitcom/devices";

import openSerialLines from "./open-serial-lines";
import type { SerialConnection, SerialLinesOptions } from "./open-serial-lines";
import type { SerialPortLike } from "./serial.type";
import writeSerial from "./write-serial";

/** Options of `openCallerId`. */
type CallerIdOptions = Pick<
  SerialLinesOptions,
  "open" | "onError" | "decoder" | "texts"
> & {
  /** A call (or a damaged packet, `kind: "error"`). */
  onCall: (event: CallerIdEvent) => void;
  /**
   * Sent once the port is open; default `AT+VCID=1\r` (V.253 formatted caller ID). Null for a
   * caller ID unit that reports without being asked.
   */
  init?: string | null;
  /** How long after the report's last line a call is taken as complete. Default 500 ms. */
  idleMs?: number;
};

/**
 * Reads a caller ID modem on a serial port: opens the port, turns caller ID on and reports each
 * call (`createCallerIdReader`). A modem that refuses the command is reported through `onError`
 * and still read. The program looks the number up in its phone book; a withheld number or an
 * unverified model leaves the user the number search.
 */
const openCallerId = async (
  port: SerialPortLike,
  {
    onCall,
    onError,
    init = CALLER_ID_INIT,
    idleMs = 500,
    ...options
  }: CallerIdOptions
): Promise<SerialConnection> => {
  const reader = createCallerIdReader();
  let timer: ReturnType<typeof setTimeout> | null = null;
  const clear = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  const deliver = (event: CallerIdEvent | null): void => {
    if (event !== null) onCall(event);
  };
  const connection = await openSerialLines(port, {
    ...options,
    onError,
    onLine: (line) => {
      clear();
      deliver(reader.push(line));
      timer = setTimeout(() => {
        timer = null;
        // As openSerialLines does for onLine: a throwing handler is reported, not uncaught.
        try {
          deliver(reader.flush());
        } catch (error) {
          onError?.(error);
        }
      }, idleMs);
    },
  });
  // However reading stopped (a throwing onError included), no idle timer outlives it.
  void connection.closed.then(clear, clear);
  if (init !== null) {
    await writeSerial(port, init, { texts: options.texts }).catch(
      (error: unknown) => onError?.(error)
    );
  }
  return connection;
};

export type { CallerIdOptions };
export default openCallerId;
