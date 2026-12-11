/**
 * A group of texts with a program's overrides laid over it. An override left `undefined` (a
 * configuration key that was never set) keeps the default instead of erasing it, and a
 * `__proto__` key stays an own property, as a spread would keep it.
 */
const overlay = <Group extends object>(
  defaults: Group,
  overrides: Partial<Group> | undefined
): Group => ({
  ...defaults,
  ...Object.fromEntries(
    Object.entries(overrides ?? {}).filter(([, value]) => value !== undefined)
  ),
});

export default overlay;
