// The browser entry (a page: keyboard events, the scanner claim, Web Serial). The lists below
// ARE its public contract; this file holds no logic.
import claimScanner from "./browser/claim-scanner";
import createKeyboardRelayTurnstile from "./browser/create-keyboard-relay-turnstile";
import type { KeyboardRelayTurnstileOptions } from "./browser/create-keyboard-relay-turnstile";
import getSerial from "./browser/get-serial";
import isEditableTarget from "./browser/is-editable-target";
import isScanClaimed from "./browser/is-scan-claimed";
import isScanFieldTarget from "./browser/is-scan-field-target";
import isWebSerialSupported from "./browser/is-web-serial-supported";
import listSerialPorts from "./browser/list-serial-ports";
import listenForScans from "./browser/listen-for-scans";
import type {
  ScanEvent,
  ScanListenerOptions,
  ScanTarget,
} from "./browser/listen-for-scans";
import openCallerId from "./browser/open-caller-id";
import type { CallerIdOptions } from "./browser/open-caller-id";
import openSerialLines from "./browser/open-serial-lines";
import type {
  SerialConnection,
  SerialLinesOptions,
} from "./browser/open-serial-lines";
import requestSerialPort from "./browser/request-serial-port";
import type { RequestPortOptions } from "./browser/request-serial-port";
import routeMeasurements from "./browser/route-measurements";
import type { MeasurementRouteOptions } from "./browser/route-measurements";
import { TAKES_CODES_ATTRIBUTE } from "./browser/choice-box";
import SCAN_FIELD_ATTRIBUTE from "./browser/scan-field-attribute";
import type {
  SerialHost,
  SerialLike,
  SerialOpenOptions,
  SerialPortFilter,
  SerialPortInfo,
  SerialPortLike,
  SerialTexts,
} from "./browser/serial.type";
import writeSerial from "./browser/write-serial";
import type { WriteSerialOptions } from "./browser/write-serial";

export {
  claimScanner,
  createKeyboardRelayTurnstile,
  getSerial,
  isEditableTarget,
  isScanClaimed,
  isScanFieldTarget,
  isWebSerialSupported,
  listenForScans,
  listSerialPorts,
  openCallerId,
  openSerialLines,
  requestSerialPort,
  routeMeasurements,
  SCAN_FIELD_ATTRIBUTE,
  TAKES_CODES_ATTRIBUTE,
  writeSerial,
};
export type {
  CallerIdOptions,
  KeyboardRelayTurnstileOptions,
  MeasurementRouteOptions,
  RequestPortOptions,
  ScanEvent,
  ScanListenerOptions,
  ScanTarget,
  SerialConnection,
  SerialHost,
  SerialLike,
  SerialLinesOptions,
  SerialOpenOptions,
  SerialPortFilter,
  SerialPortInfo,
  SerialPortLike,
  SerialTexts,
  WriteSerialOptions,
};
