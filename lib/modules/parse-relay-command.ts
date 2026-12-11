const HEX = /^(?:[0-9a-f]{2})+$/i;
const HEX_PREFIX = /0x/gi;
const SEPARATORS = /[\s,:-]+/g;
const BYTE = /../g;

/**
 * Reads a command as a manual prints it, `A0 01 01 A2`, `A00101A2` or `0xA0,0x01,0x01,0xA2`,
 * into bytes; null when it is not whole hex bytes.
 */
const parseRelayCommand = (text: string): Uint8Array | null => {
  const hex = text.replace(HEX_PREFIX, "").replace(SEPARATORS, "");
  if (!HEX.test(hex)) return null;
  return Uint8Array.from(hex.match(BYTE) as string[], (byte) =>
    Number.parseInt(byte, 16)
  );
};

export default parseRelayCommand;
