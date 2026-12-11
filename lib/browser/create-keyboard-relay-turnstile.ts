import { DeviceError } from "@handijitcom/devices";
import type {
  DevicePass,
  IdentityKind,
  IdentityRead,
  PassDirection,
  Relay,
  TurnstileDriver,
} from "@handijitcom/devices";

import listenForScans from "./listen-for-scans";
import type { ScanListenerOptions } from "./listen-for-scans";

/** Options of `createKeyboardRelayTurnstile`. */
type KeyboardRelayTurnstileOptions = Omit<ScanListenerOptions, "onScan"> & {
  /** The relay that opens the gate (the way in, on a two-way gate with `outRelay`). */
  relay: Relay;
  /** The relay of the way out, when each way has its own; default `relay`. */
  outRelay?: Relay | null;
  /** What the reader reads: a card (default), a fingerprint reader's id, a QR code … */
  kind?: IdentityKind;
  /** The reader's side, when it serves one way only; default null. */
  direction?: PassDirection | null;
  /**
   * How long a read that came while nobody waited is kept for the next `waitForRead`; an older
   * one is dropped, so a card shown minutes ago never opens the gate. Default 2000 ms.
   */
  holdMs?: number;
  /** The clock; default `Date.now`. */
  now?: () => number;
};

type Waiter = {
  resolve: (read: IdentityRead) => void;
  reject: (reason: unknown) => void;
  signal: AbortSignal | undefined;
  onAbort: () => void;
};

/**
 * The fallback turnstile: a reader in keyboard mode (a card reader, or a fingerprint reader that
 * types the person's id) and a relay card on the turnstile's dry contact. It listens to the page
 * like `listenForScans`; `openGate` pulses the relay; `readPasses` answers none (the reader
 * keeps nothing). The gate screen holds the scanner claim while it runs, so the global scan
 * does not open a person's card at the same time.
 */
const createKeyboardRelayTurnstile = ({
  relay,
  outRelay = null,
  kind = "card",
  direction = null,
  holdMs = 2000,
  now = Date.now,
  ...listen
}: KeyboardRelayTurnstileOptions): TurnstileDriver => {
  const waiters: Waiter[] = [];
  let held: IdentityRead[] = [];
  let isClosed = false;

  const isFresh = (read: IdentityRead): boolean => now() - read.at <= holdMs;

  const settle = (waiter: Waiter): void => {
    waiters.splice(waiters.indexOf(waiter), 1);
    waiter.signal?.removeEventListener("abort", waiter.onAbort);
  };

  const stop = listenForScans({
    ...listen,
    onScan: (scan) => {
      const read: IdentityRead = {
        kind,
        code: scan.code,
        at: now(),
        direction,
      };
      const waiter = waiters[0];
      if (waiter === undefined) {
        // Reads nobody waits for are dropped once stale here too, not only at the next wait:
        // a gate left without a waiter must not pile up every card shown to it.
        held = [...held.filter(isFresh), read];
        return;
      }
      settle(waiter);
      waiter.resolve(read);
    },
  });

  return {
    waitForRead: ({ signal } = {}) => {
      if (isClosed) return Promise.reject(new DeviceError("DISCONNECTED"));
      if (signal?.aborted === true) return Promise.reject(signal.reason);
      held = held.filter(isFresh);
      const ready = held.shift();
      if (ready !== undefined) return Promise.resolve(ready);
      return new Promise<IdentityRead>((resolve, reject) => {
        const waiter: Waiter = {
          resolve,
          reject,
          signal,
          onAbort: () => {
            settle(waiter);
            reject(signal?.reason);
          },
        };
        waiters.push(waiter);
        signal?.addEventListener("abort", waiter.onAbort);
      });
    },
    openGate: ({ direction: way = null } = {}) =>
      way === "out" && outRelay !== null ? outRelay.pulse() : relay.pulse(),
    readPasses: () => Promise.resolve<DevicePass[]>([]),
    close: () => {
      if (isClosed) return;
      isClosed = true;
      stop();
      held = [];
      for (const waiter of [...waiters]) {
        settle(waiter);
        waiter.reject(new DeviceError("DISCONNECTED"));
      }
    },
  };
};

export type { KeyboardRelayTurnstileOptions };
export default createKeyboardRelayTurnstile;
