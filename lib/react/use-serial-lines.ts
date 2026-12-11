import { useEffect, useRef, useState } from "react";

import { openSerialLines } from "@handijitcom/devices/browser";
import type {
  SerialOpenOptions,
  SerialPortLike,
  SerialTexts,
} from "@handijitcom/devices/browser";

/** Where the connection stands. */
type SerialLinesStatus = "idle" | "opening" | "open" | "closed" | "failed";

/** Options of `useSerialLines`. */
type SerialLinesHookOptions = {
  /** The port to read; null reads nothing. */
  port: SerialPortLike | null;
  /** How to open it. A change reopens the port. */
  baudRate: number;
  dataBits?: SerialOpenOptions["dataBits"];
  stopBits?: SerialOpenOptions["stopBits"];
  parity?: SerialOpenOptions["parity"];
  flowControl?: SerialOpenOptions["flowControl"];
  onLine: (line: string) => void;
  onError?: (error: unknown) => void;
  /** Default true. */
  isEnabled?: boolean;
  texts?: Partial<SerialTexts>;
};

/** The connection's state. */
type SerialLinesState = {
  status: SerialLinesStatus;
  /** Why it failed or stopped, when it did (the error of an `onError` that threw included). */
  error: unknown;
};

/**
 * Reads a serial port line by line while mounted and enabled (`openSerialLines`): opened when
 * the port or its options change, closed on unmount. `onLine` and `onError` may change on
 * every render.
 */
const useSerialLines = ({
  port,
  baudRate,
  dataBits,
  stopBits,
  parity,
  flowControl,
  onLine,
  onError,
  isEnabled = true,
  texts,
}: SerialLinesHookOptions): SerialLinesState => {
  const optionsKey = JSON.stringify([
    baudRate,
    dataBits,
    stopBits,
    parity,
    flowControl,
  ]);
  const [state, setState] = useState<
    SerialLinesState & { port: SerialPortLike | null; optionsKey: string }
  >({ port: null, optionsKey: "", status: "idle", error: null });
  const handlers = useRef({ onLine, onError, texts });
  useEffect(() => {
    handlers.current = { onLine, onError, texts };
  });

  // The port's previous connection must be closed before it opens again: Web Serial refuses
  // to open a port that is open.
  const closing = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    if (port === null || !isEnabled) return undefined;
    let isLive = true;
    const update = (status: SerialLinesStatus, error: unknown): void => {
      if (isLive) setState({ port, optionsKey, status, error });
    };
    const open: SerialOpenOptions = { baudRate };
    if (dataBits !== undefined) open.dataBits = dataBits;
    if (stopBits !== undefined) open.stopBits = stopBits;
    if (parity !== undefined) open.parity = parity;
    if (flowControl !== undefined) open.flowControl = flowControl;
    let lastError: unknown = null;
    const opened = closing.current.then(() =>
      isLive
        ? openSerialLines(port, {
            open,
            onLine: (line) => handlers.current.onLine(line),
            onError: (error) => {
              lastError = error;
              update("open", error);
              handlers.current.onError?.(error);
            },
            texts: handlers.current.texts,
          })
        : null
    );
    opened.then(
      (connection) => {
        if (connection === null || !isLive) return;
        update("open", lastError);
        // An onError that threw stopped the reading: the port is closed, and its error is the
        // state's, not an unhandled rejection.
        void connection.closed.then(
          () => update("closed", lastError),
          (error: unknown) => update("closed", error)
        );
      },
      (error: unknown) => {
        if (!isLive) return;
        update("failed", error);
        handlers.current.onError?.(error);
      }
    );
    return () => {
      isLive = false;
      closing.current = opened.then(
        // A close that rejects repeats the error `closed` already put in the state.
        (connection) => connection?.close().catch(() => undefined),
        () => undefined
      );
    };
    // optionsKey stands for the open options listed after it.
  }, [
    port,
    isEnabled,
    optionsKey,
    baudRate,
    dataBits,
    stopBits,
    parity,
    flowControl,
  ]);

  if (port === null || !isEnabled) return { status: "idle", error: null };
  if (state.port !== port || state.optionsKey !== optionsKey)
    return { status: "opening", error: null };
  return { status: state.status, error: state.error };
};

export type { SerialLinesHookOptions, SerialLinesState, SerialLinesStatus };
export default useSerialLines;
