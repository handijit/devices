/**
 * The turnstile driver interface (engine-membership-courses-and-dues G21): every way to run a
 * gate, from a brand's own protocol to the fallback of a keyboard reader and a relay card,
 * answers the same three calls, so the gate screen and the program's decision chain never
 * know which one is fitted.
 *
 * - `waitForRead` (okuma_bekle): the next credential presented;
 * - `openGate` (kapi_ac): opens for one pass, on the decision's `open`;
 * - `readPasses` (gecisleri_oku): the passes the device kept itself (while the program was
 *   closed); a driver without memory answers none.
 */

/** What was presented: the kinds of credential a gate reads. */
type IdentityKind = "card" | "qr" | "pin" | "fingerprint" | "plate";

/** The way through a two-way gate. */
type PassDirection = "in" | "out";

/** A credential presented at the gate. */
type IdentityRead = {
  kind: IdentityKind;
  /** The card number, the fingerprint reader's id, the plate … as the device gave it. */
  code: string;
  /** When it was read (`Date.now()`). */
  at: number;
  /** The way, when the device knows it (a reader on each side). */
  direction: PassDirection | null;
};

/** A pass a device kept in its own memory. */
type DevicePass = IdentityRead & {
  /** The device's own verdict, when it decided alone (offline mode). */
  result: "allowed" | "denied" | null;
};

/** The three calls of a turnstile driver. */
type TurnstileDriver = {
  /** The next credential presented; rejects with the signal's reason when aborted. */
  waitForRead: (options?: { signal?: AbortSignal }) => Promise<IdentityRead>;
  /** Opens for one pass, in a way when the gate has two. */
  openGate: (options?: { direction?: PassDirection | null }) => Promise<void>;
  /** The passes kept by the device since a time (`Date.now()` scale); none without memory. */
  readPasses: (options?: { since?: number }) => Promise<DevicePass[]>;
  /** Stops listening; pending waits reject with a `DISCONNECTED` device error. */
  close: () => void;
};

export type {
  DevicePass,
  IdentityKind,
  IdentityRead,
  PassDirection,
  TurnstileDriver,
};
