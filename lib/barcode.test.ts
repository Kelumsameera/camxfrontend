import { expect, test } from "vitest";
import { code128, SYMBOLS } from "./barcode";

test("the symbol table is complete and well formed", () => {
  expect(SYMBOLS).toHaveLength(107);
  expect(new Set(SYMBOLS).size).toBe(107);
  SYMBOLS.forEach((symbol, index) => expect([...symbol].reduce((sum, width) => sum + Number(width), 0), String(index)).toBe(index === 106 ? 13 : 11));
  // In every Code 128 symbol the bars add up to an even number of modules.
  SYMBOLS.slice(0, 106).forEach((symbol) => expect((Number(symbol[0]) + Number(symbol[2]) + Number(symbol[4])) % 2).toBe(0));
});
test("text is encoded with a start, checksum and stop", () => {
  // "PJJ123C" is the worked example of the standard; its checksum in set A/B is value 54.
  const widths = code128("PJJ123C")!.join("");
  expect(widths.slice(0, 6)).toBe("211214");
  expect(widths.slice(-13)).toBe(`${SYMBOLS[(104 + 48 + 42 * 2 + 42 * 3 + 17 * 4 + 18 * 5 + 19 * 6 + 35 * 7) % 103]}2331112`);
  expect(code128("සිංහල")).toBeNull();
  expect(code128("")).toBeNull();
});
