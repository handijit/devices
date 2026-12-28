import { useLayoutEffect, useRef } from "react";

import { claimScanner, routeMeasurements } from "@handijitcom/devices/browser";
import type {
  MeasurementRouteOptions,
  ScanEvent,
} from "@handijitcom/devices/browser";
import type { Measurement } from "@handijitcom/devices";

/** Options of `useMeasurementInput`. */
type MeasurementInputOptions<Target> = Omit<
  MeasurementRouteOptions<Target>,
  "target"
> & {
  /** Default true. */
  isEnabled?: boolean;
};

/**
 * Routes an instrument's readings to the selected field while mounted and enabled
 * (`routeMeasurements`), and holds the scanner claim meanwhile so the global scan stays out.
 * Both start before the screen is painted. `select` and the handlers may change on every render;
 * the listener is set up again only when an option changes.
 */
const useMeasurementInput = <Target>({
  select,
  onMeasurement,
  onUnrouted,
  onUnreadable,
  defaultUnit,
  minLength,
  maxInterKeyMs,
  suffix,
  scope,
  isEnabled = true,
}: MeasurementInputOptions<Target>): void => {
  const handlers = useRef({ select, onMeasurement, onUnrouted, onUnreadable });
  useLayoutEffect(() => {
    handlers.current = { select, onMeasurement, onUnrouted, onUnreadable };
  });

  useLayoutEffect(() => {
    if (!isEnabled) return undefined;
    const release = claimScanner();
    const stop = routeMeasurements<Target>({
      select: () => handlers.current.select(),
      onMeasurement: (target, measurement, scan) =>
        handlers.current.onMeasurement(target, measurement, scan),
      onUnrouted: (measurement: Measurement, scan: ScanEvent) =>
        handlers.current.onUnrouted?.(measurement, scan),
      onUnreadable: (scan) => handlers.current.onUnreadable?.(scan),
      defaultUnit,
      minLength,
      maxInterKeyMs,
      suffix,
      scope,
    });
    return () => {
      stop();
      release();
    };
  }, [isEnabled, defaultUnit, minLength, maxInterKeyMs, suffix, scope]);
};

export type { MeasurementInputOptions };
export default useMeasurementInput;
