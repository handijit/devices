/**
 * A memory scanner that saves its stored codes as a text file on a USB drive: lines of
 * delimited columns whose code and quantity columns the program's device profile names.
 */

/** Options of `parseScannerDumpFile`. */
type DumpFileOptions = {
  /** The column separator; `auto` (default) takes the first of tab, `;` and `,` found. */
  delimiter?: "auto" | "," | ";" | "\t";
  /** The code's column, from 0. Default 0. */
  codeColumn?: number;
  /**
   * The quantity's column, from 0; null for none (each line counts 1). Default `auto`: the
   * second column when it holds a number.
   */
  quantityColumn?: number | null | "auto";
  /** Skip the first line (column names). Default false. */
  hasHeader?: boolean;
};

/** One line read from a dump file. */
type DumpFileRow = { line: number; code: string; quantity: number };

/** A line that could not be read and why. */
type DumpFileSkip = {
  line: number;
  text: string;
  reason: "no-code" | "bad-quantity";
};

/** A dump file read: every line, the codes with their quantities summed, and the lines skipped. */
type DumpFile = {
  rows: DumpFileRow[];
  /** Per code, first-seen order. */
  totals: { code: string; quantity: number }[];
  skipped: DumpFileSkip[];
};

const NUMBER = /^[+-]?\d+(?:[.,]\d+)?$/;
const BOM = /^\uFEFF/;
const LINE_BREAK = /\r\n|\r|\n/;

const quantityOf = (cell: string | undefined): number | null => {
  const text = (cell ?? "").trim();
  if (!NUMBER.test(text)) return null;
  const value = Number(text.replace(",", "."));
  return value > 0 ? value : null;
};

const pickDelimiter = (
  lines: string[],
  setting: NonNullable<DumpFileOptions["delimiter"]>
): string => {
  if (setting !== "auto") return setting;
  const sample = lines.slice(0, 20).join("\n");
  return ["\t", ";", ","].find((mark) => sample.includes(mark)) ?? "\t";
};

/**
 * A memory scanner's file: each line's code and quantity, the quantities summed per code, and
 * the lines that could not be read.
 */
const parseScannerDumpFile = (
  text: string,
  {
    delimiter = "auto",
    codeColumn = 0,
    quantityColumn = "auto",
    hasHeader = false,
  }: DumpFileOptions = {}
): DumpFile => {
  const lines = text.replace(BOM, "").split(LINE_BREAK);
  const mark = pickDelimiter(lines, delimiter);
  const rows: DumpFileRow[] = [];
  const skipped: DumpFileSkip[] = [];
  const totals = new Map<string, number>();
  lines.forEach((raw, index) => {
    if ((hasHeader && index === 0) || raw.trim() === "") return;
    const cells = raw.split(mark).map((cell) => cell.trim());
    const line = index + 1;
    const code = cells[codeColumn] ?? "";
    if (code === "") {
      skipped.push({ line, text: raw, reason: "no-code" });
      return;
    }
    let quantity = 1;
    if (quantityColumn === "auto") {
      quantity = (codeColumn === 0 ? quantityOf(cells[1]) : null) ?? 1;
    } else if (quantityColumn !== null) {
      const read = quantityOf(cells[quantityColumn]);
      if (read === null) {
        skipped.push({ line, text: raw, reason: "bad-quantity" });
        return;
      }
      quantity = read;
    }
    rows.push({ line, code, quantity });
    // Rounded so that 0.1 + 0.2 kg reads 0.3, not 0.30000000000000004.
    const sum = (totals.get(code) ?? 0) + quantity;
    totals.set(code, Math.round(sum * 1e6) / 1e6);
  });
  return {
    rows,
    totals: [...totals].map(([code, quantity]) => ({ code, quantity })),
    skipped,
  };
};

export type { DumpFile, DumpFileOptions, DumpFileRow, DumpFileSkip };
export default parseScannerDumpFile;
