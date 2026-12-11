import type { DevicesTexts } from "@handijitcom/devices";

/**
 * Serial devices through the Web Serial API (WICG), which Chromium and so Electron provide: no
 * native module, the same installer on every computer. The types below are the part of the
 * API this entry uses; TypeScript's DOM library does not carry them. In Electron the main
 * process must answer `select-serial-port` and grant the `serial` permission (README).
 */

/** A USB vendor and product, to offer only matching ports. */
type SerialPortFilter = { usbVendorId?: number; usbProductId?: number };

/** `SerialPort.getInfo()`. */
type SerialPortInfo = { usbVendorId?: number; usbProductId?: number };

/** `SerialOptions` of `SerialPort.open()`. */
type SerialOpenOptions = {
  baudRate: number;
  dataBits?: 7 | 8;
  stopBits?: 1 | 2;
  parity?: "none" | "even" | "odd";
  bufferSize?: number;
  flowControl?: "none" | "hardware";
};

/** The part of a `SerialPort` used here. */
type SerialPortLike = {
  readonly readable: ReadableStream<Uint8Array> | null;
  readonly writable: WritableStream<Uint8Array> | null;
  open: (options: SerialOpenOptions) => Promise<void>;
  close: () => Promise<void>;
  getInfo: () => SerialPortInfo;
};

/** The part of `navigator.serial` used here. */
type SerialLike = {
  requestPort: (options?: {
    filters?: SerialPortFilter[];
  }) => Promise<SerialPortLike>;
  getPorts: () => Promise<SerialPortLike[]>;
};

/** Where `navigator.serial` is looked up. */
type SerialHost = { serial?: SerialLike };

/** The serial texts in effect: Turkish unless the program passes its own. */
type SerialTexts = DevicesTexts["serial"];

export type {
  SerialHost,
  SerialLike,
  SerialOpenOptions,
  SerialPortFilter,
  SerialPortInfo,
  SerialPortLike,
  SerialTexts,
};
