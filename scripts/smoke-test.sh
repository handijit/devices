#!/bin/sh
# The gate measures the source; this measures the tarball a consumer installs. It packs the built
# package, installs the tarball into an empty project with its optional peer, and loads every
# entry by its published name as an ES module and as CommonJS, then runs a parser, the detector
# and a hook's presence through each. Run it after `npm run build`. Network access is needed for
# React.
set -e

ROOT="$(pwd)"
TARBALL="$ROOT/$(npm pack --silent | tail -n 1)"

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"; rm -f "$TARBALL"' EXIT
cd "$WORK"
npm init -y >/dev/null
npm install --ignore-scripts --no-audit --no-fund --loglevel=error \
  "$TARBALL" react@^19.0.0

cat > esm.mjs <<'JS'
import { parseScaleReading, ScanDetector, scanCandidates } from "@handijitcom/devices";
import { claimScanner, isScanClaimed, writeSerial } from "@handijitcom/devices/browser";
import { useGlobalScan, useScanClaim } from "@handijitcom/devices/react";

if (parseScaleReading("ST,GS,+0001.234kg")?.grams !== 1234) {
  throw new Error("ESM: the pure entry is broken");
}
const detector = new ScanDetector({ minLength: 4, maxInterKeyMs: 35, suffix: "any" });
for (const [key, at] of [["K", 0], ["R", 5], ["T", 10], ["1", 15], ["Enter", 20]]) {
  const verdict = detector.key({ key, timeStamp: at });
  if (key === "Enter" && verdict.scan?.code !== "KRT1") throw new Error("ESM: ScanDetector is broken");
}
if (scanCandidates("KRT*001").join() !== "KRT*001,KRT-001") {
  throw new Error("ESM: layout repair is broken");
}
const release = claimScanner();
if (!isScanClaimed() || typeof writeSerial !== "function") {
  throw new Error("ESM: the browser entry is broken");
}
release();
if (typeof useGlobalScan !== "function" || typeof useScanClaim !== "function") {
  throw new Error("ESM: the react entry is broken");
}
console.log("@handijitcom/devices, /browser, /react: ESM OK");
JS

cat > cjs.cjs <<'JS'
const { createCallerIdReader, DeviceError } = require("@handijitcom/devices");
const { claimScanner, isScanClaimed } = require("@handijitcom/devices/browser");
const { useSerialLines } = require("@handijitcom/devices/react");

const reader = createCallerIdReader();
reader.push("NMBR = 5321234567");
if (reader.flush()?.number !== "5321234567") {
  throw new Error("CJS: the pure entry is broken");
}
if (new DeviceError("DISCONNECTED").code !== "DISCONNECTED") {
  throw new Error("CJS: DeviceError is broken");
}
// One claim count, whichever format takes it.
const release = claimScanner();
if (!isScanClaimed()) throw new Error("CJS: the browser entry is broken");
release();
if (typeof useSerialLines !== "function") {
  throw new Error("CJS: the react entry is broken");
}
console.log("@handijitcom/devices, /browser, /react: CJS OK");
JS

node esm.mjs
node cjs.cjs
