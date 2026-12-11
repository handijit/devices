/**
 * Reading a caller ID modem. A voice modem on a serial port (or a USB one that shows up as a
 * serial port) reports the caller of a ringing line after `AT+VCID=1`, in the formatted
 * presentation of ITU-T V.253 (02/98) §9.2.3.1.3, Table 13:
 *
 * ```text
 * RING
 * DATE = 0321
 * TIME = 1405
 * NMBR = 5045551234
 * NAME = DOE JOE
 * ```
 *
 * `NMBR` is the number, or `P` (the caller asked for privacy) or `O` (out of area); `MESG`
 * carries, in hex, an item the modem did not recognise; `ERRM = ICLID_202` says a packet was
 * seen but none arrived intact. In voice mode (`+FCLASS=8`) the report is wrapped in
 * `<DLE>X` … `<DLE>.` (§7.1.2); those bytes are dropped. Source:
 * https://www.itu.int/rec/T-REC-V.253-199802-I/en (freely available).
 *
 * The reader turns lines into calls; it holds no timer. A report has no terminator, so a call is
 * complete at the next line that is not one of its tags (`RING`, `OK`, a blank line), at a tag
 * it already has (the next call's report), or when the consumer calls `flush()` a moment after
 * the last line.
 */

/** A caller as the modem reported it. */
type CallerIdCall = {
  kind: "call";
  /** The calling number as sent (digits, sometimes a leading `+` or `0`); null when withheld or absent. */
  number: string | null;
  /** Why there is no number: the caller's privacy (`P`) or out of area (`O`). */
  withheld: "private" | "out-of-area" | null;
  /** The subscription listing name, when the network sends one. */
  name: string | null;
  /** From `DATE = MMDD` and `TIME = HHMM`; the network's clock, without a year. */
  month: number | null;
  day: number | null;
  hour: number | null;
  minute: number | null;
  /** `MESG` items: data the modem could not interpret, in hex. */
  messages: string[];
};

/** A packet was detected but never arrived intact (`ERRM`); the code, e.g. `ICLID_202`. */
type CallerIdError = { kind: "error"; code: string };

/** What the reader made of the lines. */
type CallerIdEvent = CallerIdCall | CallerIdError;

/** Turns a caller ID modem's lines into calls. */
type CallerIdReader = {
  /** A line from the modem; the call it completed, if any. */
  push: (line: string) => CallerIdEvent | null;
  /** The call collected so far, if any (call a moment after the last line). */
  flush: () => CallerIdEvent | null;
  /** Forgets the call collected so far. */
  reset: () => void;
};

type Tag = "DATE" | "TIME" | "NMBR" | "NAME" | "MESG";

const TAGS: ReadonlySet<string> = new Set<string>([
  "DATE",
  "TIME",
  "NMBR",
  "NAME",
  "MESG",
]);
const TAG_LINE = /^([A-Z]{4})\s*=\s*(.*)$/;
const FOUR_DIGITS = /^(\d{2})(\d{2})$/;
// <DLE> followed by one character (X, ., R …), V.253 §7.1.
// eslint-disable-next-line no-control-regex -- matching control characters is the point.
const DLE_PAIR = /\x10[\s\S]?/g;
// eslint-disable-next-line no-control-regex -- matching control characters is the point.
const CONTROL = /[\x00-\x1f\x7f]/g;

const pair = (
  value: string | undefined,
  firstMax: number,
  secondMax: number
): [number, number] | null => {
  const match = value === undefined ? null : FOUR_DIGITS.exec(value);
  if (match === null) return null;
  const first = Number(match[1]);
  const second = Number(match[2]);
  return first <= firstMax && second <= secondMax ? [first, second] : null;
};

const toCall = (
  tags: Map<Tag, string>,
  messages: string[]
): CallerIdCall | null => {
  if (tags.size === 0 && messages.length === 0) return null;
  const raw = tags.get("NMBR") ?? "";
  const withheld = raw === "P" ? "private" : raw === "O" ? "out-of-area" : null;
  const date = pair(tags.get("DATE"), 12, 31);
  const time = pair(tags.get("TIME"), 23, 59);
  const name = tags.get("NAME") ?? "";
  return {
    kind: "call",
    number: withheld !== null || raw === "" ? null : raw,
    withheld,
    name: name === "" ? null : name,
    month: date === null || date[0] === 0 ? null : date[0],
    day: date === null || date[1] === 0 ? null : date[1],
    hour: time?.[0] ?? null,
    minute: time?.[1] ?? null,
    messages,
  };
};

/** A reader that turns a caller ID modem's lines into calls. */
const createCallerIdReader = (): CallerIdReader => {
  let tags = new Map<Tag, string>();
  let messages: string[] = [];

  const flush = (): CallerIdEvent | null => {
    const call = toCall(tags, messages);
    tags = new Map();
    messages = [];
    return call;
  };

  const push = (line: string): CallerIdEvent | null => {
    const text = line.replace(DLE_PAIR, "").replace(CONTROL, "").trim();
    const match = TAG_LINE.exec(text);
    if (match === null) return flush();
    const [, tag, value] = match as unknown as [string, string, string];
    if (tag === "ERRM") {
      flush();
      return { kind: "error", code: value.trim() };
    }
    if (!TAGS.has(tag)) return null;
    const known = tag as Tag;
    const done = known !== "MESG" && tags.has(known) ? flush() : null;
    if (known === "MESG") messages.push(value.trim());
    else tags.set(known, value.trim());
    return done;
  };

  return {
    push,
    flush,
    reset: () => {
      tags = new Map();
      messages = [];
    },
  };
};

export type { CallerIdCall, CallerIdError, CallerIdEvent, CallerIdReader };
export default createCallerIdReader;
