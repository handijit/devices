import SCAN_FIELD_ATTRIBUTE from "./scan-field-attribute";

/** Whether the target is, or is inside, an element marked `data-scan-field`. */
const isScanFieldTarget = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  target.closest(`[${SCAN_FIELD_ATTRIBUTE}]`) !== null;

export default isScanFieldTarget;
