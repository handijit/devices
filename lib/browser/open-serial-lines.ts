import { createLineDecoder } from "@handijitcom/devices";
import type { LineDecoderOptions } from "@handijitcom/devices";

import { fail, serialTexts } from "./serial.helper";
import type {
  SerialOpenOptions,
  SerialPortLike,
  SerialTexts,
} from "./serial.type";

/** Options of `openSerialLines`. */
type SerialLinesOptions = {
  /** How to open the port (baud rate, bits, parity, flow control). */
  open: SerialOpenOptions;
  /** Each complete line the device sends. */
  onLine: (line: string) => void;
  /**
   * A read that failed and was resumed (`READ_FAILED`: a framing, parity or overrun error),
   * the device gone (`DISCONNECTED`), or `onLine` throwing (its own error).
   */
  onError?: (error: unknown) => void;
  decoder?: LineDecoderOptions;
  texts?: Partial<SerialTexts>;
};

/** An open port that is being read. */
type SerialConnection = {
  /** Stops reading and closes the port; resolves once it is closed. */
  close: () => Promise<void>;
  /**
   * Resolves when reading has stopped (closed, device gone); rejects with the error of an
   * `onError` that threw, after the port was closed.
   */
  readonly closed: Promise<void>;
};

/**
 * Opens a port and reads it line by line until `close()` or the device goes. A non-fatal read
 * error (framing, parity, buffer overrun) is reported and reading resumes on the port's new
 * stream, as the Web Serial specification describes; the port is closed in the end whatever
 * stopped it. Rejects with `OPEN_FAILED` when the port does not open.
 */
const openSerialLines = async (
  port: SerialPortLike,
  { open, onLine, onError, decoder, texts }: SerialLinesOptions
): Promise<SerialConnection> => {
  const words = serialTexts(texts);
  try {
    await port.open(open);
  } catch (error) {
    throw fail("OPEN_FAILED", words, error);
  }
  const lines = createLineDecoder(decoder);
  let isStopping = false;
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  const report = (error: unknown): void => {
    onError?.(error);
  };
  const deliver = (text: string[]): void => {
    for (const line of text) {
      try {
        onLine(line);
      } catch (error) {
        report(error);
      }
    }
  };

  const read = async (): Promise<void> => {
    // A consumer's callback that throws (onError, or onLine and then onError) stops the reading
    // and its error comes out of `closed`, never swallowed; the port is closed all the same.
    try {
      let previous: ReadableStream<Uint8Array> | null = null;
      let isDone = false;
      while (!isStopping && !isDone && port.readable !== null) {
        const stream = port.readable;
        // The same stream after an error would fail again at once: stop instead of spinning.
        if (stream === previous) break;
        previous = stream;
        const current = stream.getReader();
        reader = current;
        try {
          for (;;) {
            let chunk: ReadableStreamReadResult<Uint8Array>;
            try {
              chunk = await current.read();
            } catch (error) {
              // Only the device's failure is READ_FAILED; a callback's error is not.
              if (!isStopping) report(fail("READ_FAILED", words, error));
              break;
            }
            if (chunk.done) {
              isDone = true;
              break;
            }
            deliver(lines.push(chunk.value));
          }
        } finally {
          current.releaseLock();
          reader = null;
        }
      }
      deliver(lines.flush());
    } finally {
      await port.close().catch(() => undefined);
    }
    if (!isStopping) report(fail("DISCONNECTED", words));
  };

  const closed = read();
  return {
    close: async () => {
      isStopping = true;
      await reader?.cancel().catch(() => undefined);
      await closed;
    },
    closed,
  };
};

export type { SerialConnection, SerialLinesOptions };
export default openSerialLines;
