import { renderHook } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import useEntryMethod from "../../lib/react/use-entry-method";
import type { EntryMethodOptions } from "../../lib/index";
import { burst } from "../support/scan";

describe("useEntryMethod", () => {
  test("should keep one timeline for the component's life", () => {
    const { result, rerender } = renderHook(() => useEntryMethod());
    const timeline = result.current;
    rerender();
    expect(result.current).toBe(timeline);
    for (const key of burst("ABC", { suffix: null })) timeline.key(key);
    expect(timeline.finish("ABC", 15)).toBe("scanned");
  });

  test("should classify with the options of the latest render, keeping the keys typed", () => {
    const { result, rerender } = renderHook(
      (options: EntryMethodOptions) => useEntryMethod(options),
      { initialProps: {} }
    );
    for (const key of burst("ABC", { gap: 50, suffix: null }))
      result.current.key(key);
    rerender({ maxInterKeyMs: 50, minLength: 3 });
    expect(result.current.finish("ABC", 150)).toBe("scanned");
  });
});
