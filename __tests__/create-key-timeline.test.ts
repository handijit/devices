import { describe, expect, test } from "vitest";

import createKeyTimeline from "../lib/modules/create-key-timeline";
import { burst } from "./support/scan";

describe("createKeyTimeline", () => {
  test("should keep the time of each character and classify on finish", () => {
    const timeline = createKeyTimeline();
    for (const key of burst("ABCD", { suffix: null })) timeline.key(key);
    expect(timeline.times).toEqual([0, 5, 10, 15]);
    expect(timeline.finish("ABCD", 20)).toBe("scanned");
    expect(timeline.times).toEqual([]);
  });

  test("should ignore shortcuts, compositions and other keys, but count AltGr", () => {
    const timeline = createKeyTimeline();
    timeline.key({ key: "A", timeStamp: 0 });
    timeline.key({ key: "v", timeStamp: 1, ctrlKey: true });
    timeline.key({ key: "v", timeStamp: 1, metaKey: true });
    timeline.key({ key: "a", timeStamp: 1, isComposing: true });
    timeline.key({ key: "Shift", timeStamp: 2 });
    timeline.key({ key: undefined, timeStamp: 2 });
    timeline.key({ key: "@", timeStamp: 3, ctrlKey: true, altKey: true });
    expect(timeline.times).toEqual([0, 3]);
  });

  test("should forget the times on reset", () => {
    const timeline = createKeyTimeline();
    timeline.key({ key: "A", timeStamp: 0 });
    timeline.reset();
    expect(timeline.times).toEqual([]);
    expect(timeline.finish("", 0)).toBe("typed");
  });

  test("should take options as an object", () => {
    const timeline = createKeyTimeline({ maxInterKeyMs: 50 });
    for (const key of burst("ABC", { gap: 50, suffix: null }))
      timeline.key(key);
    expect(timeline.finish("ABC", 150)).toBe("scanned");
  });

  test("should read options given as a function at each finish", () => {
    let limit = 35;
    const timeline = createKeyTimeline(() => ({ maxInterKeyMs: limit }));
    for (const key of burst("ABC", { gap: 50, suffix: null }))
      timeline.key(key);
    limit = 50;
    expect(timeline.finish("ABC", 150)).toBe("scanned");
    for (const key of burst("ABC", { gap: 50, suffix: null }))
      timeline.key(key);
    limit = 35;
    expect(timeline.finish("ABC", 150)).toBe("typed");
  });
});
