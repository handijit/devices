/** Why a device could not be used. */
type DeviceErrorCode =
  | "NOT_SUPPORTED"
  | "NOT_ALLOWED"
  | "OPEN_FAILED"
  | "READ_FAILED"
  | "WRITE_FAILED"
  | "DISCONNECTED";

export type { DeviceErrorCode };
