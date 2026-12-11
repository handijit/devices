import { afterEach, describe, expect, test } from "vitest";

import isEditableTarget from "../../lib/browser/is-editable-target";
import isScanFieldTarget from "../../lib/browser/is-scan-field-target";
import SCAN_FIELD_ATTRIBUTE from "../../lib/browser/scan-field-attribute";
import { mount } from "../support/keyboard";

afterEach(() => {
  document.body.replaceChildren();
});

describe("isEditableTarget", () => {
  test.each([
    "text",
    "search",
    "email",
    "number",
    "password",
    "tel",
    "url",
    "date",
    "datetime-local",
    "month",
    "time",
    "week",
  ])("should take an input of type %s", (type) => {
    expect(isEditableTarget(mount("input", { type }))).toBe(true);
  });

  test("should take an input without a type, a textarea, a select and editable content", () => {
    expect(isEditableTarget(mount("input"))).toBe(true);
    expect(isEditableTarget(mount("textarea"))).toBe(true);
    expect(isEditableTarget(mount("select"))).toBe(true);
    const editable = mount("div");
    // jsdom does not compute isContentEditable from the attribute.
    Object.defineProperty(editable, "isContentEditable", { value: true });
    expect(isEditableTarget(editable)).toBe(true);
  });

  test("should refuse buttons, checkboxes, plain elements, text nodes and nothing", () => {
    expect(isEditableTarget(mount("input", { type: "checkbox" }))).toBe(false);
    expect(isEditableTarget(mount("input", { type: "button" }))).toBe(false);
    expect(isEditableTarget(mount("button"))).toBe(false);
    expect(isEditableTarget(mount("div"))).toBe(false);
    expect(isEditableTarget(document.createTextNode("x"))).toBe(false);
    expect(isEditableTarget(window)).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });
});

describe("isScanFieldTarget", () => {
  test("should take a field marked data-scan-field, or anything inside one", () => {
    expect(SCAN_FIELD_ATTRIBUTE).toBe("data-scan-field");
    expect(
      isScanFieldTarget(mount("input", { [SCAN_FIELD_ATTRIBUTE]: "" }))
    ).toBe(true);
    const wrapper = mount("div", { [SCAN_FIELD_ATTRIBUTE]: "true" });
    const inner = document.createElement("input");
    wrapper.append(inner);
    expect(isScanFieldTarget(inner)).toBe(true);
  });

  test("should refuse unmarked elements, text nodes and nothing", () => {
    expect(isScanFieldTarget(mount("input"))).toBe(false);
    expect(isScanFieldTarget(document.createTextNode("x"))).toBe(false);
    expect(isScanFieldTarget(null)).toBe(false);
  });
});
