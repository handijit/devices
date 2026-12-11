/**
 * A relay card (a door lock, a turnstile's dry contact, a barrier) switched by commands over a
 * serial port or the network. Boards differ in their bytes, so the package carries none: the
 * installer enters the "on" and "off" commands from the board's own manual (hex, as manuals
 * print them, or text), and the program passes the transport (`writeSerial` to a port, or its
 * own sender for a network board, so that egress stays the program's). `pulse()` switches on,
 * waits and switches off: one opening.
 */

/** A command as stored: bytes, or text sent as UTF-8. */
type RelayCommand = Uint8Array | string;

/** Options of `createRelay`. */
type RelayOptions = {
  /** Sends a command to the board (`(bytes) => writeSerial(port, bytes)`). */
  send: (command: Uint8Array) => Promise<void>;
  /** The command that closes the contact. */
  on: RelayCommand;
  /** The command that opens it again; none for a board that releases by itself. */
  off?: RelayCommand | null;
  /** How long a pulse holds the contact. Default 1000 ms. */
  pulseMs?: number;
  /** Waits; default `setTimeout`. */
  wait?: (ms: number) => Promise<void>;
};

/** A relay output. Calls run one after another in the order made. */
type Relay = {
  /** On, `pulseMs`, off: one opening of a door or turnstile arm. */
  pulse: () => Promise<void>;
  /** Closes the contact and leaves it closed. */
  on: () => Promise<void>;
  /** Opens the contact (nothing without an `off` command). */
  off: () => Promise<void>;
};

const bytesOf = (command: RelayCommand): Uint8Array =>
  typeof command === "string" ? new TextEncoder().encode(command) : command;

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/** A relay output over the program's transport; its calls run one after another. */
const createRelay = ({
  send,
  on,
  off = null,
  pulseMs = 1000,
  wait = sleep,
}: RelayOptions): Relay => {
  const onBytes = bytesOf(on);
  const offBytes = off === null ? null : bytesOf(off);
  let queue: Promise<unknown> = Promise.resolve();
  // Each call waits for the one before, whether it worked or failed.
  const serial = (task: () => Promise<void>): Promise<void> => {
    const next = queue.then(task, task);
    queue = next.catch(() => undefined);
    return next;
  };
  const switchOff = async (): Promise<void> => {
    if (offBytes !== null) await send(offBytes);
  };
  return {
    on: () => serial(() => send(onBytes)),
    off: () => serial(switchOff),
    pulse: () =>
      serial(async () => {
        await send(onBytes);
        await wait(pulseMs);
        await switchOff();
      }),
  };
};

export type { Relay, RelayCommand, RelayOptions };
export default createRelay;
