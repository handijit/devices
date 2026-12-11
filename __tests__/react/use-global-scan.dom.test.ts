import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import claimScanner from "../../lib/browser/claim-scanner";
import useGlobalScan from "../../lib/react/use-global-scan";
import type { GlobalScanOptions } from "../../lib/react/use-global-scan";
import { mount, type } from "../support/keyboard";

type Product = { id: number };
const PRODUCTS = new Map<string, Product>([
  ["KRT-001", { id: 1 }],
  ["KRT*999", { id: 9 }],
]);
const lookup = vi.fn(async (code: string) => PRODUCTS.get(code) ?? null);

beforeEach(() => {
  vi.useFakeTimers();
  lookup.mockClear();
});

afterEach(() => {
  document.body.replaceChildren();
});

const scan = async (code: string, start = 0): Promise<void> => {
  await act(async () => {
    type(mount("div"), code, { start });
    await vi.runAllTimersAsync();
  });
};

const render = (options: Partial<GlobalScanOptions<Product>> = {}) => {
  const onFound = vi.fn();
  const onNotFound = vi.fn();
  const onError = vi.fn();
  const hook = renderHook(() =>
    useGlobalScan<Product>({
      lookup,
      onFound,
      onNotFound,
      onError,
      ...options,
    })
  );
  return { ...hook, onFound, onNotFound, onError };
};

describe("useGlobalScan", () => {
  test("should look a scan up as scanned and hand over what it found", async () => {
    const { onFound, unmount } = render();
    await scan("KRT-001");
    expect(lookup.mock.calls).toEqual([["KRT-001"]]);
    expect(onFound).toHaveBeenCalledWith(
      { id: 1 },
      expect.objectContaining({ code: "KRT-001", isRepaired: false })
    );
    unmount();
  });

  test("should try the layout repair after the code as scanned", async () => {
    const { onFound, unmount } = render();
    await scan("KRT*001");
    expect(lookup.mock.calls).toEqual([["KRT*001"], ["KRT-001"]]);
    expect(onFound).toHaveBeenCalledWith(
      { id: 1 },
      expect.objectContaining({ code: "KRT-001", isRepaired: true })
    );
    unmount();
  });

  test("should not repair when the stored setting says so, and say nothing was found", async () => {
    const { onFound, onNotFound, unmount } = render({
      settings: { repairLayout: false },
    });
    await scan("KRT*001");
    expect(lookup.mock.calls).toEqual([["KRT*001"]]);
    expect(onFound).not.toHaveBeenCalled();
    expect(onNotFound).toHaveBeenCalledWith(
      expect.objectContaining({ code: "KRT*001" })
    );
    unmount();
  });

  test("should follow the stored limits, an invalid one taking its default", async () => {
    const { onFound, unmount } = render({
      settings: { minLength: 7, maxInterKeyMs: 999 as number },
    });
    await scan("KRT-01");
    expect(lookup).not.toHaveBeenCalled();
    await scan("KRT-001", 1000);
    expect(onFound).toHaveBeenCalledTimes(1);
    unmount();
  });

  test("should report a failed lookup with its scan", async () => {
    const failure = new Error("offline");
    const { onError, unmount } = render({
      lookup: async () => {
        throw failure;
      },
    });
    await scan("KRT-001");
    expect(onError).toHaveBeenCalledWith(
      failure,
      expect.objectContaining({ code: "KRT-001" })
    );
    unmount();
  });

  test("should swallow what has no handler", async () => {
    const hook = renderHook(() =>
      useGlobalScan<Product>({
        lookup: async (code) => {
          if (code === "FAIL") throw new Error("offline");
          return null;
        },
        onFound: () => {},
      })
    );
    await scan("NONE");
    await scan("FAIL", 1000);
    hook.unmount();
  });

  test("should leave scans alone while claimed or blocked", async () => {
    let isBlocked = true;
    const { onFound, unmount } = render({ isBlocked: () => isBlocked });
    await scan("KRT-001");
    isBlocked = false;
    const release = claimScanner();
    await scan("KRT-001", 1000);
    expect(lookup).not.toHaveBeenCalled();
    release();
    await scan("KRT-001", 2000);
    expect(onFound).toHaveBeenCalledTimes(1);
    unmount();
  });

  test("should drop a scan that arrives while a lookup runs", async () => {
    let finish: (found: Product | null) => void = () => {};
    const slow = vi.fn(
      () =>
        new Promise<Product | null>((resolve) => {
          finish = resolve;
        })
    );
    const { onFound, unmount } = render({ lookup: slow });
    await scan("KRT-001");
    await scan("KRT-002", 1000);
    expect(slow).toHaveBeenCalledTimes(1);
    await act(async () => {
      finish({ id: 1 });
      await Promise.resolve();
    });
    expect(onFound).toHaveBeenCalledTimes(1);
    // The next scan is handled again.
    await scan("KRT-003", 2000);
    expect(slow).toHaveBeenCalledTimes(2);
    unmount();
  });

  test("should listen only while enabled", async () => {
    const { unmount } = render({ isEnabled: false });
    await scan("KRT-001");
    expect(lookup).not.toHaveBeenCalled();
    unmount();
  });
});
