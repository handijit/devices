import { describe, expect, test } from "vitest";

import fromUsLayout from "../lib/modules/from-us-layout";
import { TURKISH_Q, US } from "./support/layouts";

describe("fromUsLayout", () => {
  test("should read every differing key forward to the Turkish Q character", () => {
    expect(fromUsLayout(US)).toBe(TURKISH_Q);
    expect(fromUsLayout("ABC-12")).toBe("ABC*12");
  });
});
