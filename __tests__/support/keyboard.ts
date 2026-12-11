/**
 * Presses a key on an element as a scanner or a person would: a real `keydown` that bubbles from
 * the element through the window, with the time the test gives (jsdom stamps its own clock).
 */
const press = (
  element: Element,
  key: string,
  at: number,
  init: KeyboardEventInit = {}
): KeyboardEvent => {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  Object.defineProperty(event, "timeStamp", { value: at });
  element.dispatchEvent(event);
  return event;
};

/** Types `code` then `suffix` (if any) on an element, one key every `gap` ms from `start`. */
const type = (
  element: Element,
  code: string,
  {
    start = 0,
    gap = 5,
    suffix = "Enter",
  }: { start?: number; gap?: number; suffix?: string | null } = {}
): KeyboardEvent[] => {
  const events = [...code].map((key, index) =>
    press(element, key, start + index * gap)
  );
  if (suffix !== null)
    events.push(press(element, suffix, start + [...code].length * gap));
  return events;
};

/** Appends an element to the page and returns it. */
const mount = <Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  attributes: Record<string, string> = {}
): HTMLElementTagNameMap[Tag] => {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes))
    element.setAttribute(name, value);
  document.body.append(element);
  return element;
};

export { mount, press, type };
