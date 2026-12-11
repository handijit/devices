/** Shows invisible characters of a scanned code (Tab, space, control keys) as signs. */
const visibleCode = (code: string): string =>
  [...code]
    .map((character) => {
      if (character === "\t") return "⇥";
      if (character === " ") return "·";
      const point = character.codePointAt(0) as number;
      return point < 0x20 || point === 0x7f
        ? `\\x${point.toString(16).padStart(2, "0")}`
        : character;
    })
    .join("");

export default visibleCode;
