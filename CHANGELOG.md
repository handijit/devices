# Changelog

All notable changes to this package are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the package follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.0] - 2026-12-29

### Added

- `scope: "screen"` for `listenForScans`, `useBarcodeScanner` and `useMeasurementInput`: a screen that
  reads codes also gets the one read while the keyboard is in a typed-in choice (`role="combobox"`).
  The code used to replace the choice's text and was lost. The choice gets back what it held, its
  option included, and the scan's `target` is `choice`. A search box and a choice inside
  `data-takes-codes` (`TAKES_CODES_ATTRIBUTE`) keep the code. `outside` and `scan-fields` are as before.

## [1.1.1] - 2026-12-28

### Fixed

- A scan made the moment a screen shows is no longer lost: `useBarcodeScanner` (and so
  `useGlobalScan` and `useScannerTest`) and `useMeasurementInput` start listening before the
  screen is painted, not a moment after it. `useScanClaim` takes the scanner at the same point, so
  a global scan cannot act on a scan meant for the screen that just opened.

## [1.1.0] - 2026-12-22

### Added

- A GS1 data matrix read by a keyboard scanner keeps its group separators: the Ctrl+] a scanner
  types for one is part of the burst (`\u001D` in the code), also under a layout that names the key
  otherwise (`KeyInput.code`). It used to end the burst, and the first part of the code was lost.

## [1.0.0] - 2026-12-12

First release under the `@handijitcom` scope: previously `@handijit/devices` 0.2.2, unpublished;
API unchanged. The entries are `@handijitcom/devices`, `@handijitcom/devices/browser` and
`@handijitcom/devices/react`, with the same exports, signatures and results as 0.2.2 apart from
the fixes below; [the README's migration table](./README.md#migrating-from-handijitdevices)
lists them.

### Changed

- **Renamed** to `@handijitcom/devices`. The browser entry imports the pure one, and the react
  entry both, by the new names, so their declarations read the shared types from
  `@handijitcom/devices` and `@handijitcom/devices/browser`.
- The source follows the house layout (one public unit per module, internal helpers apart, one
  folder per entry); the build, its exports and its declarations are the same.
- The react entry's files start with `"use client"`, so a React Server Components bundler takes
  the hooks as client modules.
- The fallback turnstile drops the reads nobody waited for once they are older than `holdMs` as
  new ones arrive, not only at the next `waitForRead`: a gate left without a waiter no longer
  keeps every card shown to it. What a wait receives is unchanged.
- The development tooling comes from `@handijitcom/config`; the entry layering that the
  dependency-cruiser gate checked is now checked by ESLint, on the source.

### Fixed

- `listenForScans` (and so `useBarcodeScanner`, `useGlobalScan`, `useScannerTest`,
  `routeMeasurements`, `useMeasurementInput` and the fallback turnstile) lost a scan that had
  ended on a pause when the next key went to a text field before the pause timer
  (`3 × maxInterKeyMs + 10` ms): the field's key reset the detector without reporting the
  finished burst. It is now reported first; a burst still running is dropped as before.
- `createLineDecoder` kept its `maxLineLength` only for the unfinished line: a longer line that
  arrived in one chunk came out whole, and one that spanned chunks lost its head but came out
  with its tail as a line of its own (noise ending in `1.2kg` read as a weight). A line longer
  than `maxLineLength` is now dropped whole; a CR waiting for its LF does not count.
- `mergeDevicesTexts`, `findingText`, `describeScan` and the serial functions' `texts` let an
  override given as `undefined` erase the default: a finding's text came out `undefined` and a
  `DeviceError` had an empty message. An `undefined` override now keeps the default.
- `writeSerial` rejected with the stream's own `TypeError` when another write still held the
  port's writer; it now rejects with a `DeviceError` `WRITE_FAILED` that keeps the `TypeError`
  as its `cause`, as its contract says.

- `openSerialLines` (and so `openCallerId` and `useSerialLines`) left the port open when the
  program's `onError` threw: the reading stopped half way, `closed` rejected and the port was
  never closed, so it could not be opened again. The port is now closed whatever stopped the
  reading, and the callback's error still comes out of `closed` (and `close()`), not swallowed.
  A throwing `onLine` whose `onError` also threw was reported to `onError` a second time as
  `READ_FAILED`; only a failure of the device is `READ_FAILED` now.

- `useSerialLines` stayed `open` when the program's `onError` threw, and the rejected `closed`
  went unhandled (an unhandled promise rejection, again on unmount). The hook now says `closed`
  with that error in `error`, and nothing is left unhandled.

### Removed

- `scanCandidates`' check for a repair equal to the scanned code: a repair always differs from
  what it repairs (every Turkish-only letter has its US key, and a candidate replaces at least
  one `*`), so the branch could never run.
- `docs/PROGRAM_MIGRATION.md`, the one-off guide for switching Stok Takip Programı to 0.1.0
  from a vendored tarball; it never shipped in the package.

## [0.2.2] - 2026-11-14

The first wave engines' device requests (bookkeeping K1 and §7.3, service E12 and §7.5,
membership G21 and §7.4). Only backward-compatible additions, marked as a patch for the
workspace run (K4); the version's meaning is set at publishing.

### Added

- **Caller ID**: `createCallerIdReader` and `CALLER_ID_INIT` (pure) read a voice modem's
  formatted caller ID report of ITU-T V.253 (02/98) §9.2.3.1.3: number, or why it is withheld
  (`P` private, `O` out of area), name, date, time, `MESG` items, and `ERRM` as an error; voice
  mode's `<DLE>` framing is dropped. `openCallerId` (browser) opens the port, sends
  `AT+VCID=1` and reports each call.
- **Memory scanners**: `createDumpDetector` and `DUMP_DEFAULTS` tell a stored-code dump from
  live scanning by the gap between scans; `parseScannerDumpFile` reads the scanner's USB file
  (separator, code and quantity columns, header) into rows, totals and skipped lines.
- **Instruments in keyboard mode**: `parseMeasurement` and `toMicrometres` (pure);
  `routeMeasurements` (browser) and `useMeasurementInput` (react, holding the scanner claim)
  send a reading to the field the user selected.
- **Relay cards**: `parseRelayCommand` reads a board manual's hex command; `createRelay`
  pulses, switches on and off, one call at a time, over the program's transport (serial or
  network).
- **Turnstiles**: the `TurnstileDriver` interface (`waitForRead`, `openGate`, `readPasses`,
  `close`) with `IdentityRead`, `DevicePass`, `IdentityKind`, `PassDirection`; the fallback
  driver `createKeyboardRelayTurnstile` (browser): a keyboard reader (card, fingerprint id) and
  a relay.
- **Plate cameras**: `readPlateFromText` finds the plate in a camera's file name with the
  program's plate check.

### Changed

- The size budgets follow the new output (13.4, 4.8 and 2.8 kB gzip; budgets 16.1, 5.8 and
  3.3 kB).

## [0.2.1] - 2026-11-11

### Fixed

- `useEntryMethod` read its options once, when the component mounted: a scanner setting that
  loaded afterwards (a settings query) or changed (Settings › Devices) never reached the
  field, which kept 35 ms. The options are now read at each `finish`, and the keys typed so
  far are kept when they change.

### Added

- `createKeyTimeline` takes its options as an object or as a function read at each `finish`.

## [0.2.0] - 2026-11-11

### Removed

- **Breaking:** `hasOpenModal` of `@handijit/devices/browser`. The open-dialog check has one
  implementation, `hasOpenDialog` of `@handijit/app-kit/react` (built on `@handijit/ui`'s
  `hasOpenSurface`); a second, narrower copy here disagreed with it (it missed drawers, the
  command palette, popovers and a `role="dialog"` without `aria-modal`).

### Changed

- **Breaking:** `useGlobalScan` no longer looks for dialogs itself. Its `isBlocked` predicate
  (default: never blocked) is the app's whole say; pass app-kit's check:
  `isBlocked: hasOpenDialog`, or `() => hasOpenDialog() || <own reasons>`. Claims
  (`useScanClaim`) are still always respected. The README's new "Dialogs" guide shows it.

## [0.1.0] - 2026-11-11

The first release, extracted from Stok Takip Programı's device core at commit `9b305ed`:
`src/renderer/src/platform/devices` (scan detection, the scanner claim, keyboard layout repair
and the scanner test's diagnosis), the generic parts of `src/renderer/src/helpers/devices.helper.ts`
(finding words and tones, visible codes, scan candidates), `entryMethodOf` from
`src/renderer/src/helpers/document.helper.ts`, the global scan pattern of
`src/renderer/src/hooks/useGlobalScan.ts` and the scanner test's Turkish texts. The ESC/POS
receipt encoder of `src/main/platform/devices` lives in `@handijit/print`. The program's stored
`devices` setting is read as it is.

### Added

- `@handijit/devices` (pure):
  - `ScanDetector`, keyboard-wedge scan detection by the rhythm of key presses.
  - Keyboard layout repair: `fromTurkishQ`, `fromUsLayout`, `repairScannedCode`,
    `hasTurkishOnlyCharacter`, `scanCandidates`.
  - The scanner test's diagnosis: `diagnoseScan`, `findingText`, `findingTone`, `describeScan`,
    `visibleCode`.
  - Scanned-or-typed entry: `entryMethodOf` (now with `maxInterKeyMs` and `minLength` options)
    and `createKeyTimeline`.
  - Scanner settings: `SCANNER_DEFAULTS`, `SCANNER_LIMITS`, `normalizeScannerSettings`.
  - Serial devices: `createLineDecoder` and `parseScaleReading` (new; the program had no
    serial device).
  - `DeviceError`, `deviceMessage`, and the Turkish texts `DEVICES_TEXTS` with
    `mergeDevicesTexts`.
- `@handijit/devices/browser`: `listenForScans` (the program's `useBarcodeScanner` without
  React), `claimScanner` and `isScanClaimed`, `isEditableTarget`, `isScanFieldTarget`,
  `hasOpenModal`, and Web Serial: `getSerial`, `isWebSerialSupported`, `requestSerialPort`,
  `listSerialPorts`, `openSerialLines`, `writeSerial` (new).
- `@handijit/devices/react`: `useBarcodeScanner`, `useScanClaim`, `useGlobalScan` (the
  program's global scan with the lookup, the result and the program's own blocking reasons
  injected), `useScannerTest`, `useEntryMethod`, `useSerialLines` (new).

### Fixed

Bugs of the program's device core, each with a test in `__tests__/regression.test.ts`:

- A scan that ended on a pause was lost when the next key came after the pause but before the
  listener's pause timer (`3 × maxInterKeyMs + 10` ms): an Enter or Tab later than twice the
  gap, an arrow key, Shift, a shortcut or a composition reset the detector without reporting the
  finished burst. The detector now reports it whatever key follows.
- `entryMethodOf` required every gap and the Enter strictly under a fixed 35 ms, while the
  detector accepts gaps up to `maxInterKeyMs` and the Enter within twice that: a scan the global
  scan accepted was recorded as typed, and with a scanner configured slower than 35 ms every
  scan-bar line was. It now follows the detector's rules and takes the configured limit.
- The program's scan bar skipped key presses with Ctrl held, so a character typed with AltGr
  (Ctrl+Alt on Windows, `@` on Turkish Q) left its timeline one short and the scan counted as
  typed. `createKeyTimeline` counts AltGr characters as the detector does.
- The scanner test said "digits right, letters wrong: another keyboard layout" for any two codes
  of one length without a digit; such a scan is now a plain mismatch.
- A `keydown` without `key` (Chromium fires one when an autofill suggestion is picked) threw in
  the detector; it now ends the burst like any other non-character key.
- `visibleCode` showed DEL (U+007F) as it is; it is now shown as `\x7f` like the other control
  characters.

[Unreleased]: https://github.com/handijit/devices/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/handijit/devices/releases/tag/v1.0.0
[0.2.2]: https://github.com/handijit/devices/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/handijit/devices/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/handijit/devices/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/handijit/devices/releases/tag/v0.1.0
