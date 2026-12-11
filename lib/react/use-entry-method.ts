import { useEffect, useState } from "react";

import { createKeyTimeline } from "@handijitcom/devices";
import type { EntryMethodOptions, KeyTimeline } from "@handijitcom/devices";

/**
 * A field's key timeline that lives as long as the component: feed it the field's `keydown`,
 * `reset()` it when the field is emptied, and `finish(text, event.timeStamp)` on Enter tells
 * whether the code was scanned or typed. The options are read on each `finish`: pass the
 * program's scanner setting as it is now (it may load after the component mounts) and the
 * classification follows it, without losing the keys typed so far.
 */
const useEntryMethod = (options: EntryMethodOptions = {}): KeyTimeline => {
  const { maxInterKeyMs, minLength } = options;
  const [field] = useState(() => {
    let current: EntryMethodOptions = { maxInterKeyMs, minLength };
    return {
      timeline: createKeyTimeline(() => current),
      configure: (next: EntryMethodOptions) => {
        current = next;
      },
    };
  });
  useEffect(() => {
    field.configure({ maxInterKeyMs, minLength });
  }, [field, maxInterKeyMs, minLength]);
  return field.timeline;
};

export default useEntryMethod;
