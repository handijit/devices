import { isCharacterKey, isShortcut } from "../helpers/key.helper";
import entryMethodOf from "./entry-method-of";
import type {
  EntryMethod,
  EntryMethodOptions,
  KeyInput,
} from "../types/scanner";

/** Records when each character of a field was typed, to classify the entry on Enter. */
type KeyTimeline = {
  /** Feeds a `keydown` of the field: a character's time is kept, other keys are ignored. */
  key: (input: KeyInput) => void;
  /** Forgets the times (the field was emptied, a pick was chosen). */
  reset: () => void;
  /** The times kept so far. */
  readonly times: readonly number[];
  /** Classifies `text`, sent by an Enter at `enterAt`, and forgets the times. */
  finish: (text: string, enterAt: number) => EntryMethod;
};

/**
 * A field's key timeline. A character typed with AltGr (Ctrl+Alt on Windows, "@" on Turkish
 * Q) counts like any other; a shortcut or a composition does not type into the times.
 * `options` may be a function: it is read at each `finish`, so a setting that arrives or
 * changes after the timeline was made (a settings query, Settings › Devices) is the one used.
 */
const createKeyTimeline = (
  options: EntryMethodOptions | (() => EntryMethodOptions) = {}
): KeyTimeline => {
  let times: number[] = [];
  return {
    key: (input) => {
      if (!isShortcut(input) && isCharacterKey(input))
        times.push(input.timeStamp);
    },
    reset: () => {
      times = [];
    },
    get times() {
      return times;
    },
    finish: (text, enterAt) => {
      const method = entryMethodOf(
        times,
        text,
        enterAt,
        typeof options === "function" ? options() : options
      );
      times = [];
      return method;
    },
  };
};

export type { KeyTimeline };
export default createKeyTimeline;
