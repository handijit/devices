import { parseMeasurement } from "@handijitcom/devices";
import type { Measurement } from "@handijitcom/devices";

import listenForScans from "./listen-for-scans";
import type { ScanEvent, ScanListenerOptions } from "./listen-for-scans";

/** Options of `routeMeasurements`. */
type MeasurementRouteOptions<Target> = Omit<
  ScanListenerOptions,
  "onScan" | "minLength"
> & {
  /** The field selected on the screen (a panel of the car, a grid cell); null for none. */
  select: () => Target | null;
  /** A reading, for the field selected when it arrived. */
  onMeasurement: (
    target: Target,
    measurement: Measurement,
    scan: ScanEvent
  ) => void;
  /** A reading that came while no field was selected. */
  onUnrouted?: (measurement: Measurement, scan: ScanEvent) => void;
  /** A burst that is not a reading (a barcode, noise). */
  onUnreadable?: (scan: ScanEvent) => void;
  /** The unit of a reading that names none (`um` for most coating gauges). */
  defaultUnit?: string | null;
  /** The shortest reading; default 2 characters (`95` then Enter). */
  minLength?: number;
};

/**
 * Sends an instrument's readings to the field the user selected (a paint thickness gauge
 * filling the panel picked on a car diagram), whatever has the focus outside a text field. The
 * instrument types like a scanner, so the burst is told from a person's typing as
 * `listenForScans` does; the screen holds the scanner claim while it routes, so the global scan
 * does not take the reading for a barcode. Returns the function that stops.
 */
const routeMeasurements = <Target>({
  select,
  onMeasurement,
  onUnrouted,
  onUnreadable,
  defaultUnit = null,
  minLength = 2,
  ...listen
}: MeasurementRouteOptions<Target>): (() => void) =>
  listenForScans({
    ...listen,
    minLength,
    onScan: (scan) => {
      const measurement = parseMeasurement(scan.code, { defaultUnit });
      if (measurement === null) {
        onUnreadable?.(scan);
        return;
      }
      const target = select();
      if (target === null) onUnrouted?.(measurement, scan);
      else onMeasurement(target, measurement, scan);
    },
  });

export type { MeasurementRouteOptions };
export default routeMeasurements;
