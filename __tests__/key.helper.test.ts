import { describe, expect, test } from "vitest";

import { isCharacterKey, isShortcut } from "../lib/helpers/key.helper";

describe("key.helper", () => {
  test("isShortcut should take Ctrl, Cmd and compositions, not AltGr", () => {
    expect(isShortcut({ key: "c", timeStamp: 0, ctrlKey: true })).toBe(true);
    expect(isShortcut({ key: "c", timeStamp: 0, metaKey: true })).toBe(true);
    expect(isShortcut({ key: "c", timeStamp: 0, isComposing: true })).toBe(
      true
    );
    expect(
      isShortcut({ key: "@", timeStamp: 0, ctrlKey: true, altKey: true })
    ).toBe(false);
    expect(isShortcut({ key: "c", timeStamp: 0 })).toBe(false);
    // Alt alone is no shortcut: the character test refuses it instead.
    expect(isShortcut({ key: "c", timeStamp: 0, altKey: true })).toBe(false);
  });

  test("isCharacterKey should take one character, typed bare or with AltGr", () => {
    expect(isCharacterKey({ key: "a", timeStamp: 0 })).toBe(true);
    expect(
      isCharacterKey({ key: "@", timeStamp: 0, ctrlKey: true, altKey: true })
    ).toBe(true);
    expect(isCharacterKey({ key: "a", timeStamp: 0, altKey: true })).toBe(
      false
    );
    expect(isCharacterKey({ key: "Enter", timeStamp: 0 })).toBe(false);
    expect(isCharacterKey({ key: "", timeStamp: 0 })).toBe(false);
    expect(isCharacterKey({ key: undefined, timeStamp: 0 })).toBe(false);
  });
});
