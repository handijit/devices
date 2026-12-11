import type {
  SerialOpenOptions,
  SerialPortLike,
} from "../../lib/browser/serial.type";

/** A readable stream the test feeds: `send` a chunk, `fail` with an error, `end` it. */
const controlledStream = () => {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const stream = new ReadableStream<Uint8Array>({
    start: (handle) => {
      controller = handle;
    },
  });
  return {
    stream,
    send: (text: string): void => {
      controller.enqueue(new TextEncoder().encode(text));
    },
    fail: (error: unknown): void => {
      controller.error(error);
    },
    end: (): void => {
      controller.close();
    },
  };
};

type FakePortOptions = {
  /** `open` rejects with this. */
  openError?: unknown;
  /** No writable stream (a port opened read-only, or closed). */
  isWriteOnly?: boolean;
  /** Each write rejects with this. */
  writeError?: unknown;
};

/**
 * A `SerialPortLike` whose readable side the test drives, as Web Serial does: after a read error
 * the port hands out a new stream (`replaceReadable`), and a device gone leaves it null.
 */
const fakePort = ({ openError, writeError }: FakePortOptions = {}) => {
  let current: ReturnType<typeof controlledStream> | null = controlledStream();
  let readable: ReadableStream<Uint8Array> | null = current.stream;
  const written: string[] = [];
  const writtenBytes: number[][] = [];
  const opened: SerialOpenOptions[] = [];
  let closes = 0;
  const writable = new WritableStream<Uint8Array>({
    write: (chunk) => {
      if (writeError !== undefined) throw writeError;
      written.push(new TextDecoder().decode(chunk));
      writtenBytes.push([...chunk]);
    },
  });
  const port: SerialPortLike = {
    get readable() {
      return readable;
    },
    writable,
    open: async (options) => {
      opened.push(options);
      if (openError !== undefined) throw openError;
      // An opened port hands out a fresh stream, as Web Serial does after a close.
      if (readable !== null && opened.length > 1) {
        current = controlledStream();
        readable = current.stream;
      }
    },
    close: async () => {
      closes += 1;
    },
    getInfo: () => ({ usbVendorId: 0x1a86 }),
  };
  return {
    port,
    written,
    writtenBytes,
    opened,
    closes: () => closes,
    stream: () => current as ReturnType<typeof controlledStream>,
    /** The port's next stream, as after a framing error. */
    replaceReadable: (): void => {
      current = controlledStream();
      readable = current.stream;
    },
    /** The device is gone: no readable side any more. */
    unplug: (): void => {
      current = null;
      readable = null;
    },
    /** Keeps the same stream object as the port's readable after it failed. */
    keepReadable: (stream: ReadableStream<Uint8Array>): void => {
      readable = stream;
    },
  };
};

/** Lets every pending promise callback run. */
const settle = async (): Promise<void> => {
  for (let round = 0; round < 10; round += 1) await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
};

export { controlledStream, fakePort, settle };
