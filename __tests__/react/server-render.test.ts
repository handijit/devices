import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { expect, test, vi } from "vitest";

import {
  useBarcodeScanner,
  useGlobalScan,
  useMeasurementInput,
  useScanClaim,
  useScannerTest,
} from "../../lib/react";

test("should draw on the server without a warning", () => {
  const error = vi.spyOn(console, "error").mockReturnValue(undefined);
  const Screen = (): ReactNode => {
    useBarcodeScanner({ onScan: vi.fn() });
    useGlobalScan({ lookup: () => Promise.resolve(null), onFound: vi.fn() });
    useScanClaim();
    useScannerTest({ isArmed: true });
    useMeasurementInput({ select: () => null, onMeasurement: vi.fn() });
    return "screen";
  };
  expect(renderToString(createElement(Screen))).toBe("screen");
  expect(error).not.toHaveBeenCalled();
});
