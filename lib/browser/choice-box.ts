/** The attribute of a choice that takes codes itself, as the product of an invoice line. */
const TAKES_CODES_ATTRIBUTE = "data-takes-codes";

/** What a choice box held before a burst typed into it. */
type ChoiceText = { readonly box: HTMLInputElement; readonly text: string };

/**
 * The typed-in choice (`role="combobox"`) a key press goes to, unless it takes codes itself: a
 * search box, or one inside `data-takes-codes`.
 */
const choiceBoxOf = (target: EventTarget | null): HTMLInputElement | null =>
  target instanceof HTMLInputElement &&
  target.getAttribute("role") === "combobox" &&
  target.type !== "search" &&
  target.closest(`[${TAKES_CODES_ATTRIBUTE}]`) === null
    ? target
    : null;

/**
 * Gives a choice back what it held. Its open list is closed with Escape first, which also keeps
 * the option chosen; a list that is closed gets no Escape, since a dialog would close with it.
 * What the box still holds after that is written over, as an input its page hears.
 */
const giveBackChoice = ({ box, text }: ChoiceText): void => {
  if (box.getAttribute("aria-expanded") === "true")
    box.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        code: "Escape",
        bubbles: true,
        cancelable: true,
      })
    );
  if (box.value === text) return;
  // Through the element's own setter: React overrides the instance's, and would miss the change.
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value"
  )?.set?.call(box, text);
  box.dispatchEvent(new Event("input", { bubbles: true }));
};

export type { ChoiceText };
export { choiceBoxOf, giveBackChoice, TAKES_CODES_ATTRIBUTE };
