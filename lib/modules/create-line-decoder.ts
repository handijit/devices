/**
 * Serial devices (scales, counters, card readers in keyboard-less mode) send text lines ended
 * by CR, LF or CR LF, in chunks that split lines and even characters anywhere. The decoder
 * joins the chunks and gives whole lines.
 */

/** Options of `createLineDecoder`. */
type LineDecoderOptions = {
  /** A `TextDecoder` label. Default `utf-8`; most scales send ASCII, which UTF-8 reads. */
  encoding?: string;
  /**
   * The longest line kept; a device that never ends a line (a wrong baud rate reads as noise)
   * has its text dropped beyond this. Default 4096 characters.
   */
  maxLineLength?: number;
  /** Leave empty lines out (a CR LF device read as CR and LF gives none). Default true. */
  skipEmpty?: boolean;
};

/** Turns chunks of bytes into lines. */
type LineDecoder = {
  /** The lines completed by this chunk. */
  push: (chunk: Uint8Array) => string[];
  /** The unfinished last line, if any, when the stream ends. */
  flush: () => string[];
};

const DEFAULT_MAX_LINE_LENGTH = 4096;

const TRAILING_CR = /\r$/;

const createLineDecoder = ({
  encoding = "utf-8",
  maxLineLength = DEFAULT_MAX_LINE_LENGTH,
  skipEmpty = true,
}: LineDecoderOptions = {}): LineDecoder => {
  const decoder = new TextDecoder(encoding);
  let rest = "";
  // The line being read already ran past the limit: everything up to its end is dropped, so
  // its tail never comes out as a line of its own.
  let isOverlong = false;
  const keep = (lines: string[], line: string): void => {
    const isDropped = isOverlong || line.length > maxLineLength;
    isOverlong = false;
    if (!isDropped && !(skipEmpty && line === "")) lines.push(line);
  };

  return {
    push: (chunk) => {
      const text = rest + decoder.decode(chunk, { stream: true });
      const lines: string[] = [];
      let start = 0;
      let index = 0;
      while (index < text.length) {
        const character = text[index];
        if (character === "\r" && index === text.length - 1) break; // maybe CR LF across chunks
        if (character === "\n" || character === "\r") {
          keep(lines, text.slice(start, index));
          if (character === "\r" && text[index + 1] === "\n") index += 1;
          start = index + 1;
        }
        index += 1;
      }
      rest = text.slice(start);
      // A CR waiting for its LF is not part of the line, and it stays: it ends the line dropped.
      const pending = rest.replace(TRAILING_CR, "");
      if (pending.length > maxLineLength) {
        rest = rest.slice(pending.length);
        isOverlong = true;
      }
      return lines;
    },
    flush: () => {
      const line = (rest + decoder.decode()).replace(TRAILING_CR, "");
      rest = "";
      const lines: string[] = [];
      keep(lines, line);
      return lines;
    },
  };
};

export type { LineDecoder, LineDecoderOptions };
export default createLineDecoder;
