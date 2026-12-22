import { describe, expect, test } from "vitest";

import {
  isBareControl,
  isCharacterKey,
  isGroupSeparator,
  isShortcut,
} from "../lib/helpers/key.helper";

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

  test("isGroupSeparator should take Ctrl+] by its name or its place, no other shortcut", () => {
    const ctrl = { timeStamp: 0, ctrlKey: true };
    expect(isGroupSeparator({ ...ctrl, key: "]" })).toBe(true);
    expect(isGroupSeparator({ ...ctrl, key: "\u001D" })).toBe(true);
    expect(isGroupSeparator({ ...ctrl, key: "ü", code: "BracketRight" })).toBe(
      true
    );
    expect(isGroupSeparator({ ...ctrl, key: "c", code: "KeyC" })).toBe(false);
    expect(isGroupSeparator({ key: "]", timeStamp: 0 })).toBe(false);
    for (const held of ["altKey", "metaKey", "isComposing"])
      expect(isGroupSeparator({ ...ctrl, key: "]", [held]: true })).toBe(false);
  });

  test("isBareControl should take Ctrl held on its own", () => {
    const control = { key: "Control", timeStamp: 0, ctrlKey: true };
    expect(isBareControl(control)).toBe(true);
    expect(isBareControl({ ...control, key: "]" })).toBe(false);
    for (const held of ["altKey", "metaKey", "isComposing"])
      expect(isBareControl({ ...control, [held]: true })).toBe(false);
  });
});
