# @handijitcom/devices

[![npm](https://img.shields.io/npm/v/@handijitcom/devices)](https://www.npmjs.com/package/@handijitcom/devices)
[![downloads](https://img.shields.io/npm/dm/@handijitcom/devices)](https://www.npmjs.com/package/@handijitcom/devices)
[![license](https://img.shields.io/npm/l/@handijitcom/devices)](./LICENSE)

> Formerly `@handijit/devices` 0.2.2 (never published to npm). See
> [Migrating from @handijit/devices](#migrating-from-handijitdevices).

Devices for Han Dijit's desktop programs, without a native module: a barcode scanner told from
a person by the rhythm of its key presses, a scanner claim so that one screen at a time reads
it, scanned-or-typed entry for a field, keyboard layout repair (a US scanner on a Turkish Q
computer types `KRT*001` for `KRT-001`), a scanner test that says in plain words what is wrong
with the set-up, and serial devices (scales) through Web Serial, with a line decoder and a scale
weight parser. Beyond those it adds a caller ID modem (ITU-T V.253), a memory scanner's dump
told from live scanning and its USB file, an instrument's reading (a paint thickness gauge)
routed to the selected field, relay cards, the turnstile driver interface with its keyboard
reader and relay fallback, and the plate in a camera's file name.

- **No native module, no dependency.** Scanners are keyboards; serial ports go through the Web
  Serial API that Electron's Chromium provides. The installer is the same on every computer.
- **Three entries by environment**: `@handijitcom/devices` (pure: a page, a worker, Node or
  Electron's main), `@handijitcom/devices/browser` (a page: keyboard events, the claim, Web
  Serial), `@handijitcom/devices/react` (hooks; optional peer `react`).
- **Program-independent**: nothing names a program, a screen or a channel. The user-facing
  texts are Turkish defaults that a program overrides (`texts`).
- **Extracted from Stok Takip Programı's device core** (`platform/devices`), and fixed where
  the extraction and the move to `@handijitcom` found bugs (see the CHANGELOG).
- **339 tests, 100 % coverage** of statements, branches, functions and lines.
- **Size**: 13.85 kB gzip for the pure entry (unminified ESM, comments and Turkish texts
  included), 5.17 kB for `browser`, 2.76 kB for `react`; a program's bundler keeps only what it
  imports.

## Table of contents

- [Requirements](#requirements)
- [Installation](#installation)
- [Quick start](#quick-start)
- [When to use it](#when-to-use-it)
- [Entries](#entries)
- [API reference](#api-reference)
- [Guides](#guides)
- [Semantics](#semantics)
- [Bundle size](#bundle-size)
- [TypeScript](#typescript)
- [FAQ and troubleshooting](#faq-and-troubleshooting)
- [Migrating from @handijit/devices](#migrating-from-handijitdevices)
- [Contributing](#contributing)
- [Releasing](#releasing)
- [License](#license)

## Requirements

- Node.js 24 or later (the `engines` floor), or any evergreen browser.
- `@handijitcom/devices/react` needs React 19 (an optional peer: the other entries need no
  React).
- Web Serial needs Chromium (Electron, Chrome, Edge); in Electron the main process grants the
  port (see [Serial ports in Electron](#serial-ports-in-electron)).

## Installation

```sh
npm install @handijitcom/devices
# or
yarn add @handijitcom/devices
# or
pnpm add @handijitcom/devices
```

## Quick start

A barcode scanned while no field has focus opens the product, a layout mix-up included; a scan
bar records whether each line was scanned or typed:

```tsx
import { normalizeScannerSettings } from "@handijitcom/devices";
import { useEntryMethod, useGlobalScan } from "@handijitcom/devices/react";

type Product = { id: number };

// Settings › Devices, as the program stores them (unknown fields are ignored).
const settings = normalizeScannerSettings(storedSettings.scanner);

export const ScanToOpen = (): null => {
  useGlobalScan<Product>({
    settings,
    lookup: (code) => findProductByCode(code), // Promise<Product | null>
    onFound: (product, { code, isRepaired }) => {
      if (isRepaired) notify(`Klavye düzeni düzeltilerek okundu: ${code}`);
      openProduct(product.id);
    },
    onNotFound: (scan) => notify(`${scan.code} barkodlu ürün yok`),
    // Behind an open dialog nothing happens; a screen with its own scan field takes its
    // scans itself.
    isBlocked: () => isDialogOpen() || currentScreenScansItself(),
  });
  return null;
};

export const ScanBar = ({
  onCode,
}: {
  onCode: (code: string, method: "scanned" | "typed") => void;
}) => {
  const timeline = useEntryMethod({ maxInterKeyMs: settings.maxInterKeyMs });
  return (
    <input
      data-scan-field
      onKeyDown={(event) => {
        timeline.key(event);
        if (event.key !== "Enter") return;
        const text = event.currentTarget.value;
        onCode(text.trim(), timeline.finish(text, event.timeStamp));
        event.currentTarget.value = "";
      }}
      onChange={(event) => {
        if (event.currentTarget.value === "") timeline.reset();
      }}
    />
  );
};
```

`storedSettings`, `findProductByCode`, `notify`, `openProduct`, `isDialogOpen` and
`currentScreenScansItself` are the program's own. `__tests__/readme.dom.test.tsx` runs this
example and the guides' examples below.

## When to use it

Use it when a program reads barcodes from a USB or Bluetooth scanner in keyboard mode (HID
keyboard wedge), wants to know whether a line was scanned or typed by hand, has to survive a
scanner set to another keyboard layout, or reads a scale or another device that sends text
lines over a serial port: a caller ID modem, a relay card; or a memory scanner, a measuring
instrument or a turnstile's card reader that types like a keyboard.

Not for: camera scanning on a phone, drawing barcodes or printing receipts, watching a folder,
importing a turnstile's pass file or a barrier's plate file, deciding who may pass (the
program's decision chain), or devices that need a vendor driver or SDK whose official
documentation the package does not have (a brand's turnstile protocol, a fingerprint SDK, a
USB HID caller ID box).

## Entries

| Entry                          | Runs in                              | Peer        |
| ------------------------------ | ------------------------------------ | ----------- |
| `@handijitcom/devices`         | anywhere (no DOM, no Node)           | none        |
| `@handijitcom/devices/browser` | a page (keyboard events, Web Serial) | none        |
| `@handijitcom/devices/react`   | a React page                         | `react` ^19 |

The browser entry reaches the pure one, and the React entry both, by their published names: a
page holds one scanner claim count and one `DeviceError` class whichever entries it imports.

## API reference

### `@handijitcom/devices` (pure)

| Export                                                                         | What it does                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ScanDetector`                                                                 | Feeds on key presses (`key(input)`), reports a scan when a burst of `minLength` characters, each within `maxInterKeyMs`, ends with the expected suffix or, with suffix `any`, a pause (`flush(now)`). `pending`, `reset()`, `configure(options)`. |
| `fromTurkishQ(text)` / `fromUsLayout(text)`                                    | A code typed under the wrong layout, read back key by key.                                                                                                                                                                                        |
| `repairScannedCode(code)`                                                      | `certain` (a Turkish letter proves the mix-up), `candidate` (a `*` suggests it) or `none`.                                                                                                                                                        |
| `hasTurkishOnlyCharacter(text)`                                                | Whether a code holds a character only a mix-up produces.                                                                                                                                                                                          |
| `scanCandidates(code, { repairLayout })`                                       | The codes to look up, in order: as scanned, then repaired.                                                                                                                                                                                        |
| `diagnoseScan(scan, expected, maxInterKeyMs)`                                  | The scanner test's findings (`ScanFinding[]`): match, layout (Turkish Q, US, other), Caps Lock, prefix, suffix, missing characters, no or Tab suffix, slow, unknown characters.                                                                   |
| `findingText(finding, texts?)` / `findingTone(finding)`                        | A finding in words that say what to do, and its tone (`success`, `info`, `warning`, `danger`).                                                                                                                                                    |
| `describeScan(scan, texts?)` / `visibleCode(code)`                             | A scan's facts in words; invisible characters made visible (`⇥`, `·`, `\x02`).                                                                                                                                                                    |
| `entryMethodOf(keyTimes, text, enterAt, options?)`                             | `scanned` or `typed`, by the detector's rules (`maxInterKeyMs`, default 35; `minLength`, default 3).                                                                                                                                              |
| `createKeyTimeline(options?)`                                                  | A field's key times: `key(input)`, `reset()`, `times`, `finish(text, enterAt)`. `options` may be a function, read at each `finish`.                                                                                                               |
| `SCANNER_DEFAULTS` / `SCANNER_LIMITS` / `normalizeScannerSettings(value)`      | The stored scanner settings: defaults (4, 35 ms, `any`, repair on), ranges (2–32, 10–150 ms), and an unknown value read field by field.                                                                                                           |
| `createLineDecoder(options?)`                                                  | Chunks of bytes to lines (CR, LF, CR LF; split characters joined): `push(chunk)`, `flush()`.                                                                                                                                                      |
| `parseScaleReading(line, options?)`                                            | A scale's line as a weight (value, unit, grams, stability, gross/net/tare), an overload, or null.                                                                                                                                                 |
| `createDumpDetector({ maxGapMs?, minScans? })` / `DUMP_DEFAULTS`               | A memory scanner's dump told from live scans: `push({ code, at, durationMs? })` and `flush(now)` give `live` scans and `dump` runs (gap ≤ 250 ms, at least 3 scans by default).                                                                   |
| `parseScannerDumpFile(text, options?)`                                         | A memory scanner's USB file: `rows`, `totals` per code, `skipped` lines; separator, code and quantity columns, header from the device profile.                                                                                                    |
| `createCallerIdReader()` / `CALLER_ID_INIT`                                    | A caller ID modem's lines (V.253 formatted form) to calls: number or why withheld (`P`, `O`), name, date and time, `MESG` items; `ERRM` as `error`. `AT+VCID=1\r`.                                                                                |
| `parseMeasurement(text, { defaultUnit? })` / `toMicrometres(measurement)`      | An instrument's typed reading (`125 µm`, `0,125mm`, `4.9 mil`) as value and unit; a length in µm.                                                                                                                                                 |
| `parseRelayCommand(text)` / `createRelay({ send, on, off?, pulseMs?, wait? })` | A relay board's command from its manual's hex; a relay (`pulse`, `on`, `off`, one call at a time) over the program's transport.                                                                                                                   |
| `readPlateFromText(text, { isPlate, maxPieces? })`                             | The plate in a camera's file name or line, by the program's plate check.                                                                                                                                                                          |
| `DeviceError` / `deviceMessage(code, texts?)`                                  | A device failure with a `code` and the user's sentence.                                                                                                                                                                                           |
| `DEVICES_TEXTS` / `mergeDevicesTexts(overrides)`                               | The Turkish defaults and a program's words laid over them, group by group.                                                                                                                                                                        |

### `@handijitcom/devices/browser`

| Export                                                                                                      | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listenForScans(options)`                                                                                   | Listens on `window` (capture phase) and reports each scan with its `target` (`outside` or `scan-field`); returns the stop function. Outside text fields the burst's keys are kept from the page and its Enter from the focused button. `scope: "scan-fields"` also reports scans into `[data-scan-field]` fields, which keep their characters. `scope: "screen"` also takes a code read into a typed-in choice (`role="combobox"`): the choice gets back what it held, except a search box or one inside `[data-takes-codes]`, which keeps the code. |
| `claimScanner()` / `isScanClaimed()`                                                                        | The claim: a screen that reads the scanner itself takes it; the release is idempotent.                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `isEditableTarget(target)` / `isScanFieldTarget(target)` / `SCAN_FIELD_ATTRIBUTE` / `TAKES_CODES_ATTRIBUTE` | The DOM checks the listener uses.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `getSerial(host?)` / `isWebSerialSupported(host?)`                                                          | `navigator.serial`, or null.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `requestSerialPort({ filters?, serial?, texts? })`                                                          | Asks the user for a port; null when cancelled; `DeviceError` `NOT_SUPPORTED` or `NOT_ALLOWED`.                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `listSerialPorts(serial?)`                                                                                  | The ports already granted.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `openSerialLines(port, { open, onLine, onError?, decoder?, texts? })`                                       | Opens and reads line by line; resumes after a framing, parity or overrun error; reports `READ_FAILED` and `DISCONNECTED`; `close()` and `closed`. Rejects with `OPEN_FAILED`.                                                                                                                                                                                                                                                                                                                                                                        |
| `writeSerial(port, data, { texts? })`                                                                       | Sends bytes or UTF-8 text; `WRITE_FAILED`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `openCallerId(port, { open, onCall, onError?, init?, idleMs?, decoder?, texts? })`                          | Opens a caller ID modem, sends `AT+VCID=1`, reports each call (`createCallerIdReader`); a call completes at the next line or `idleMs` (500) after the last.                                                                                                                                                                                                                                                                                                                                                                                          |
| `routeMeasurements({ select, onMeasurement, onUnrouted?, onUnreadable?, defaultUnit?, … })`                 | An instrument's bursts, outside text fields, parsed and sent to the field `select()` names; returns the function that stops.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `createKeyboardRelayTurnstile({ relay, outRelay?, kind?, direction?, holdMs?, … })`                         | The fallback `TurnstileDriver`: a keyboard reader (card, fingerprint id) and a relay; a read nobody waited for is kept `holdMs` (2 s).                                                                                                                                                                                                                                                                                                                                                                                                               |

### `@handijitcom/devices/react`

| Export                                                                                                    | What it does                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useBarcodeScanner({ onScan, minLength?, maxInterKeyMs?, suffix?, scope?, isEnabled? })`                  | `listenForScans` for the component's life.                                                                                                                      |
| `useScanClaim(isActive = true)`                                                                           | Holds the scanner while active.                                                                                                                                 |
| `useGlobalScan({ lookup, onFound, onNotFound?, onError?, settings?, isBlocked?, isEnabled? })`            | The global scan: looks a scan outside fields up as scanned, then repaired; respects claims and `isBlocked` (default: never blocked); one lookup at a time.      |
| `useScannerTest({ isArmed, expected?, maxInterKeyMs? })`                                                  | The scanner test: holds the scanner, captures with generous limits while armed; `last`, `findings`, `reset()`.                                                  |
| `useEntryMethod(options?)`                                                                                | A `createKeyTimeline` for the component's life; the options of the latest render apply at `finish`.                                                             |
| `useSerialLines({ port, baudRate, …, onLine, onError?, isEnabled?, texts? })`                             | Reads a port line by line; `status` (`idle`, `opening`, `open`, `closed`, `failed`) and `error`. Reopens on a change, after the previous connection has closed. |
| `useMeasurementInput({ select, onMeasurement, onUnrouted?, onUnreadable?, defaultUnit?, isEnabled?, … })` | `routeMeasurements` for the component's life, holding the scanner claim.                                                                                        |

## Guides

### Dialogs: the app's `isBlocked`

The package has no open-dialog check of its own: what counts as an open dialog (a modal, a
drawer, a command palette, an open popover, a `<dialog open>`) is the program's to say, with
the same check its other keyboard shortcuts use. The app passes it, alone or with reasons of its
own; `useGlobalScan` calls `isBlocked()` with no argument for every scan and does nothing while
it is true:

```tsx
useGlobalScan({ lookup, onFound, isBlocked: isDialogOpen });
// or with the program's own reasons:
useGlobalScan({
  lookup,
  onFound,
  isBlocked: () => isDialogOpen() || OWN_SCAN_VIEWS.has(view.current),
});
```

Without `isBlocked` a scan is never blocked (claims through `useScanClaim` still are).

### A scanner test screen

```tsx
import { describeScan, findingText, findingTone } from "@handijitcom/devices";
import { useScannerTest } from "@handijitcom/devices/react";

const ScannerTest = ({ maxInterKeyMs }: { maxInterKeyMs: number }) => {
  const [isArmed, setArmed] = useState(false);
  const [expected, setExpected] = useState("");
  const { last, findings } = useScannerTest({
    isArmed,
    expected,
    maxInterKeyMs,
  });
  const facts = last === null ? null : describeScan(last);
  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onFocus={() => setArmed(true)}
        onBlur={() => setArmed(false)}
      >
        {isArmed ? "Okutun…" : "Okutmak için önce buraya tıklayın"}
      </div>
      <input
        value={expected}
        onChange={(event) => setExpected(event.target.value)}
      />
      {facts && (
        <p>
          {facts.code} · {facts.speed} · {facts.suffix}
        </p>
      )}
      {findings.map((finding) => (
        <Alert key={finding.kind} tone={findingTone(finding)}>
          {findingText(finding)}
        </Alert>
      ))}
    </>
  );
};
```

The capture area is not a text field, so the test listens outside fields; while it is on
screen the global scan stays away.

### A scale on a serial port

```ts
import { parseScaleReading } from "@handijitcom/devices";
import {
  openSerialLines,
  requestSerialPort,
} from "@handijitcom/devices/browser";

const port = await requestSerialPort();
if (port !== null) {
  const connection = await openSerialLines(port, {
    open: { baudRate: 9600, dataBits: 8, parity: "none", stopBits: 1 },
    onLine: (line) => {
      const reading = parseScaleReading(line);
      if (reading?.kind === "weight" && reading.stability === "stable")
        showWeight(reading.grams);
    },
    onError: (error) =>
      showProblem(error instanceof Error ? error.message : String(error)),
  });
  // later: await connection.close();
}
```

In React, `useSerialLines({ port, baudRate: 9600, onLine })` does the same for a component's
life. A scale whose protocol differs from the shapes `parseScaleReading` reads gets its own
parser in the program; the line decoder still applies.

### Serial ports in Electron

Electron shows no port chooser: the main process answers `select-serial-port` and grants the
`serial` permission. This part lives in the program's main process; the package does not
import `electron`, and the snippet below follows Electron's `Session` API (Electron 45) but is
not smoke-tested by this package.

```ts
const session = mainWindow.webContents.session;
session.on("select-serial-port", (event, portList, _webContents, callback) => {
  event.preventDefault();
  // The program's own choice: a remembered port, a vendor, or the first one; "" cancels.
  const port = portList.find((each) => each.vendorId === "1659") ?? portList[0];
  callback(port?.portId ?? "");
});
session.setPermissionCheckHandler(
  (_webContents, permission) => permission === "serial"
);
session.setDevicePermissionHandler(
  (details) => details.deviceType === "serial"
);
```

Narrow both handlers to the program's own origin (`app://` or `file://`) when the window can
load anything else.

### A caller ID modem

A voice modem reports the caller after `AT+VCID=1` in the formatted form of ITU-T V.253 (02/98)
§9.2.3.1.3 ([freely available](https://www.itu.int/rec/T-REC-V.253-199802-I/en)): `DATE`,
`TIME`, `NMBR` (or `P` private, `O` out of area), `NAME`, `MESG`, and `ERRM = ICLID_202` for a
damaged packet. The program looks the number up in its phone book (here normalised with
`normalizePhone` of `@handijitcom/tr`) and opens the caller's card:

```ts
import { normalizePhone } from "@handijitcom/tr";
import { openCallerId, requestSerialPort } from "@handijitcom/devices/browser";

const port = await requestSerialPort();
if (port !== null) {
  const connection = await openCallerId(port, {
    open: { baudRate: 9600 },
    onCall: (event) => {
      if (event.kind === "error") return showProblem("Arayan numara okunamadı");
      if (event.number === null) return openNumberSearch(); // withheld or not sent
      openCallerCard(normalizePhone(event.number));
    },
    onError: (error) => logDeviceProblem(error),
  });
  // later: await connection.close();
}
```

`createCallerIdReader` is the same parsing without the port, for lines that arrive another way
(the device bridge window). A unit that reports without a command takes `init: null`. A model
that does not follow V.253, and a USB HID caller ID box, are not read: the number search stays
the user's way.

### A memory scanner's dump and file

A memory scanner typing its stored codes sends them faster than a person can aim at labels.
Feed the detector each scan with the time it ended, and flush it from a timer:

```ts
import { createDumpDetector } from "@handijitcom/devices";
import { listenForScans } from "@handijitcom/devices/browser";

const dump = createDumpDetector(); // gap ≤ 250 ms, at least 3 scans
let timer: ReturnType<typeof setTimeout> | undefined;
const handle = (events: ReturnType<typeof dump.flush>): void => {
  for (const event of events) {
    if (event.kind === "live") addLine(event.code);
    else openDumpReview(event.scans.map((scan) => scan.code));
  }
};
listenForScans({
  suffix: "enter", // the scan's time is when its Enter came
  onScan: (scan) => {
    handle(
      dump.push({
        code: scan.code,
        at: performance.now(),
        durationMs: scan.durationMs,
      })
    );
    clearTimeout(timer);
    timer = setTimeout(() => handle(dump.flush(performance.now())), 260);
  },
});
```

A live scan is reported once `maxGapMs` has passed without another, so it waits that long. A
scanner that saves a file instead: `parseScannerDumpFile(text, { delimiter, codeColumn,
quantityColumn, hasHeader })` from the device profile gives every row, the totals per code and
the skipped lines. The defaults are starting points; each model is confirmed in the model test
and its values kept in its profile.

### An instrument into the selected field

A paint thickness gauge in keyboard mode types `95` and Enter. With the panel picked on the car
diagram, the reading goes to it wherever the focus is (outside a text field):

```tsx
import { useMeasurementInput } from "@handijitcom/devices/react";
import { toMicrometres } from "@handijitcom/devices";

useMeasurementInput<PanelId>({
  select: () => selectedPanel, // null: nothing picked
  defaultUnit: "um",
  onMeasurement: (panel, reading) =>
    saveThickness(panel, toMicrometres(reading)),
  onUnrouted: () => notify("Önce ölçülecek parçayı seçin"),
});
```

The hook holds the scanner claim, so the global scan does not take a reading for a barcode.
`routeMeasurements` is the same without React.

### A relay and the fallback turnstile

A relay board's commands come from its own manual; the installer types them in hex, and the
program passes the transport. The keyboard reader and relay make the fallback turnstile, with
the same three calls as a brand's driver:

```ts
import { createRelay, parseRelayCommand } from "@handijitcom/devices";
import {
  createKeyboardRelayTurnstile,
  writeSerial,
} from "@handijitcom/devices/browser";

// The profile's commands were checked with parseRelayCommand when the installer saved them.
const relay = createRelay({
  send: (bytes) => writeSerial(relayPort, bytes),
  on: parseRelayCommand(profile.onHex) as Uint8Array,
  off: parseRelayCommand(profile.offHex), // null: the board releases by itself
  pulseMs: profile.pulseMs,
});
const gate = createKeyboardRelayTurnstile({ relay, kind: "card" });
const controller = new AbortController();
for (;;) {
  const read = await gate.waitForRead({ signal: controller.signal }); // okuma_bekle
  // The program's decision chain: who may pass, and which way.
  const decision = decide({ kind: read.kind, code: read.code });
  if (decision.open) await gate.openGate({ direction: decision.direction }); // kapi_ac
}
```

`readPasses` (gecisleri_oku) answers none: the reader keeps nothing. A fingerprint reader that
types the person's id is the same driver with `kind: "fingerprint"`. A network relay board
takes the program's own sender as `send`, so the request goes through its egress rules. A
read nobody waited for is dropped after `holdMs`, so an old card never opens the gate.

### A plate camera's file

The camera saves its picture named after the plate into a folder the program watches; the
plate check stays with its owner (here a pattern of the program's; `isLicensePlate` of
`@handijitcom/tr` is another):

```ts
import { readPlateFromText } from "@handijitcom/devices";

const TURKISH_PLATE = /^(0[1-9]|[1-7]\d|8[01])[A-Z]{1,3}\d{2,5}$/;
const plate = readPlateFromText("20261114_083015_34ABC123_lane1.jpg", {
  isPlate: (key) => TURKISH_PLATE.test(key),
}); // "34ABC123"
```

### Texts

Every user-facing default is Turkish and lives in `DEVICES_TEXTS`. Pass `texts` to
`findingText`, `describeScan` and the serial functions, or build a full set once with
`mergeDevicesTexts({ findings: { … }, serial: { … } })`.

## Semantics

- **A scan** is a burst of at least `minLength` characters, each within `maxInterKeyMs` of the
  one before, ended by Enter or Tab within twice that gap, or (suffix `any`) by a pause longer
  than `maxInterKeyMs`. Shift, Caps Lock and dead keys between characters are ignored; AltGr
  (Ctrl+Alt) types a character, and Ctrl+] within a burst is the group separator (`\u001D`) of a
  GS1 data matrix; any other shortcut (Ctrl, Cmd), a composition or any other key ends the
  burst, and a burst that had already paused is reported as a scan.
- **The listener** reports a pause-ended scan from a timer `3 × maxInterKeyMs + 10` ms after the
  last key, or earlier when the next key arrives, in a text field or not. The first character of a burst cannot be told
  from a key press and reaches the page; the rest of the burst, and its Enter, do not (outside
  fields).
- **Scanned or typed** uses the same rules: every gap at most `maxInterKeyMs`, the Enter within
  twice that, one key time per character; a pasted, edited or short code is typed.
- **Layout repair** maps the whole code only when a character only Turkish Q produces from a US
  scanner (`ı İ ğ Ğ ü Ü ş Ş ö Ö ç Ç é`) proves the mix-up; a `*` alone only adds a second
  candidate (`*` → `-`) tried after the code as scanned.
- **Blocking**: `useGlobalScan` leaves a scan alone while the scanner is claimed
  (`useScanClaim`) or the app's `isBlocked()` is true; it does not look for dialogs itself.
- **A caller ID call** is complete at a line that is not one of its tags (`RING`, `OK`), at a
  tag it already has (the next report), or `idleMs` after the last line; voice mode's
  `<DLE>X` framing is dropped; `DATE` and `TIME` out of range read as null.
- **A line** from a serial device is ended by CR, LF or CR LF; a line longer than
  `maxLineLength` (4096 by default) is dropped whole, its tail included.
- **A dump** is a run of at least `minScans` scans, each starting within `maxGapMs` of the
  previous one's end; a shorter quick run is live scans.
- **A relay** runs its calls one after another; a failed send rejects that call only.
- **Stored settings** are read field by field: a missing or out-of-range field takes its
  default and the rest are kept; the stored value is never written.
- **Texts** a program passes are laid over the defaults; a text left `undefined` keeps the
  default.

## Bundle size

Measured by `npm run size` on the unminified ESM output (a program's bundler minifies it):

| File                | Raw      | Gzip     | Brotli   |
| ------------------- | -------- | -------- | -------- |
| `build/index.mjs`   | 41.02 kB | 13.85 kB | 12.08 kB |
| `build/browser.mjs` | 15.80 kB | 5.17 kB  | 4.42 kB  |
| `build/react.mjs`   | 9.12 kB  | 2.76 kB  | 2.37 kB  |

The budgets in `scripts/report-size.mjs` fail the build at about 20 % over these.

## TypeScript

Types ship with the package (`.d.ts` for CommonJS, `.d.mts` for ES modules) and resolve with
`moduleResolution` `bundler`, `node16` and `nodenext`. Web Serial is not in TypeScript's DOM
library; the browser entry carries the part it uses (`SerialLike`, `SerialPortLike`), which the
real `navigator.serial` satisfies.

## FAQ and troubleshooting

- **Scans are missed.** Raise `maxInterKeyMs` (the scanner test's "slow" finding says by how
  much), or set the scanner's inter-character delay lower.
- **`KRT-001` arrives as `KRT*001`.** The scanner is a US keyboard on a Turkish Q computer.
  Scan the scanner manual's "Turkish Q" set-up barcode; until then `scanCandidates` tries the
  repaired code.
- **A scan opened a product behind a dialog.** `isBlocked` is missing: pass the program's
  open-dialog check (see [Dialogs](#dialogs-the-apps-isblocked)).
- **A scan pressed a button.** The scan landed in no field and the listener was not running,
  or the scanner pauses longer than twice `maxInterKeyMs` before its Enter.
- **The caller ID modem reports nothing.** It may not speak V.253 (`AT+VCID=1` answers
  `ERROR`, reported through `onError`), or the line's network sends no caller ID; the number
  search remains.
- **Readings from a gauge open products.** The measuring screen is not holding the claim:
  use `useMeasurementInput`, or `useScanClaim` with `routeMeasurements`.
- **`requestSerialPort` rejects with `NOT_ALLOWED` in Electron.** The main process does not
  answer `select-serial-port` or does not grant `serial`.

## Migrating from @handijit/devices

`@handijit/devices` 0.2.2 was never published to npm; this is the same API under the
`@handijitcom` scope, with the same three entries, exports and types. Change the imports and the
dependency:

| `@handijit/devices` 0.2.2                                                                                                                                       | `@handijitcom/devices` 1.0.0                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `import … from "@handijit/devices"` (`/browser`, `/react`)                                                                                                      | `import … from "@handijitcom/devices"` (`/browser`, `/react`)            |
| `listenForScans`: a scan that had ended on a pause was lost when the next key went to a text field before the pause timer                                       | the scan is reported before the field takes the key                      |
| `createLineDecoder`: a line longer than `maxLineLength` came out whole when it arrived in one chunk, and its tail came out as a line of its own when it did not | the line is dropped whole                                                |
| `mergeDevicesTexts` and every `texts` option: a text given as `undefined` erased the default (an `undefined` finding text, an empty error message)              | the default stays                                                        |
| `writeSerial` on a port another write still held: a raw `TypeError`                                                                                             | a `DeviceError` with code `WRITE_FAILED`, the `TypeError` as its `cause` |
| `openSerialLines` whose `onError` threw: the port stayed open                                                                                                   | the port is closed; the error still comes out of `closed`                |

Every other input gives the same result, value for value and error for error. The program's
stored `devices` setting is read as it is; nothing is migrated.

## Contributing

```sh
npm install
npm run verify       # lint + Prettier, typecheck, tests with coverage, build, build checks, size, publint + attw, tarball smoke test
npm run test:smoke   # the smoke test alone: installs the packed tarball with React in a temporary project (needs the network)
```

The ESLint, Prettier, TypeScript and Vitest settings come from
[`@handijitcom/config`](https://github.com/handijit/config)'s library presets; `eslint.config.mjs`
adds the entry layering (the pure entry imports no DOM, Node or React and neither other entry;
the browser entry reaches the pure one only through `@handijitcom/devices` and carries no React;
the react entry reaches both only through their published names). CI runs the gate on Node 24
(the engines floor) and 26 (the Active LTS).

The 339 tests run in Node and, for the keyboard listener, the DOM checks and the hooks, in
jsdom with Testing Library; coverage must stay at 100 %. Each module has its own test file,
`index.test.ts` pins each entry's exports, `types.test.ts` the type surface,
`regression.test.ts` and `regression.dom.test.ts` the fixed bugs and `readme.dom.test.tsx` the
examples of this README. `scripts/verify-build.mjs` checks that each built entry imports only
what its consumers have, that ES modules and CommonJS export the same names, and that every path
`package.json` promises exists.

- Library code style: Prettier from `@handijitcom/config`, double quotes, 80 columns.
- Code, comments and messages are in English; the user-facing default texts are Turkish.

## Releasing

The package is published from CI only, with the npm token in the repository's
`NPM_ACCESS_TOKEN` secret and `--provenance`; the owner's npm account has no 2FA, so trusted
publishing cannot be set up.

1. Add the version's section to `CHANGELOG.md`.
2. Bump `version` in `package.json`.
3. Push to `master`. The publish workflow runs every gate and the tarball smoke test, publishes,
   tags `v<version>` and creates the GitHub Release from the changelog section. A push without a
   version bump publishes nothing.
4. Watch the run until it is green.

## License

[MIT](./LICENSE)
