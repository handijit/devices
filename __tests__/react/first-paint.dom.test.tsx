import { render } from "@testing-library/react";
import { useLayoutEffect } from "react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

import isScanClaimed from "../../lib/browser/is-scan-claimed";
import useBarcodeScanner from "../../lib/react/use-barcode-scanner";
import useGlobalScan from "../../lib/react/use-global-scan";
import useMeasurementInput from "../../lib/react/use-measurement-input";
import useScanClaim from "../../lib/react/use-scan-claim";
import useScannerTest from "../../lib/react/use-scanner-test";
import { mount, type } from "../support/keyboard";

afterEach(() => {
  document.body.replaceChildren();
});

/**
 * Runs `onDrawn` when the screen inside is drawn but no passive effect has run yet: the moment
 * from which a person can see the screen and scan.
 */
const Drawn = ({
  onDrawn,
  children,
}: {
  onDrawn: () => void;
  children: ReactNode;
}): ReactNode => {
  useLayoutEffect(onDrawn, [onDrawn]);
  return children;
};

const scanWhenDrawn =
  (code: string): (() => void) =>
  () => {
    type(mount("div"), code);
  };

describe("a scan made the moment the screen is drawn", () => {
  test("should reach useBarcodeScanner", () => {
    const onScan = vi.fn();
    const Screen = (): null => {
      useBarcodeScanner({ onScan });
      return null;
    };
    render(
      <Drawn onDrawn={scanWhenDrawn("KRT-001")}>
        <Screen />
      </Drawn>
    );
    expect(onScan).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ code: "KRT-001" })
    );
  });

  test("should reach the onScan of the render just drawn", () => {
    const first = vi.fn();
    const second = vi.fn();
    const Screen = ({ onScan }: { onScan: () => void }): null => {
      useBarcodeScanner({ onScan });
      return null;
    };
    const { rerender } = render(
      <Drawn onDrawn={vi.fn()}>
        <Screen onScan={first} />
      </Drawn>
    );
    rerender(
      <Drawn onDrawn={scanWhenDrawn("KRT-001")}>
        <Screen onScan={second} />
      </Drawn>
    );
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  test("should reach useGlobalScan", () => {
    const lookup = vi.fn(() => Promise.resolve(null));
    const Screen = (): null => {
      useGlobalScan({ lookup, onFound: vi.fn() });
      return null;
    };
    render(
      <Drawn onDrawn={scanWhenDrawn("KRT-001")}>
        <Screen />
      </Drawn>
    );
    expect(lookup).toHaveBeenCalledWith("KRT-001");
  });

  test("should reach useScannerTest", () => {
    const Screen = (): ReactNode =>
      useScannerTest({ isArmed: true }).last?.code;
    const { container } = render(
      <Drawn onDrawn={scanWhenDrawn("KRT-001")}>
        <Screen />
      </Drawn>
    );
    expect(container.textContent).toBe("KRT-001");
  });

  test("should reach useMeasurementInput, which holds the scanner by then", () => {
    const onMeasurement = vi.fn();
    const claimed: boolean[] = [];
    const Screen = (): null => {
      useMeasurementInput({
        select: () => "hood",
        onMeasurement,
        defaultUnit: "um",
      });
      return null;
    };
    const onDrawn = (): void => {
      claimed.push(isScanClaimed());
      scanWhenDrawn("95")();
    };
    render(
      <Drawn onDrawn={onDrawn}>
        <Screen />
      </Drawn>
    );
    expect(claimed).toEqual([true]);
    expect(onMeasurement).toHaveBeenCalledWith(
      "hood",
      { value: 95, unit: "um" },
      expect.objectContaining({ code: "95" })
    );
  });

  test("should be left alone by the global scan when the screen claims the scanner", () => {
    const lookup = vi.fn(() => Promise.resolve(null));
    const claimed: boolean[] = [];
    const Screen = (): null => {
      useGlobalScan({ lookup, onFound: vi.fn() });
      useScanClaim();
      return null;
    };
    const onDrawn = (): void => {
      claimed.push(isScanClaimed());
      scanWhenDrawn("KRT-001")();
    };
    render(
      <Drawn onDrawn={onDrawn}>
        <Screen />
      </Drawn>
    );
    expect(claimed).toEqual([true]);
    expect(lookup).not.toHaveBeenCalled();
  });
});
