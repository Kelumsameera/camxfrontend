import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "./admin";

describe("CSV", () => {
  it("round-trips quotes, commas, newlines and Sinhala text", () => {
    const csv = toCsv([["name", "description", "price"], ['3" lens, black', "Line one\nLine two", 4500], ["කැමරාව", "", 10]]);
    expect(parseCsv(csv)).toEqual([{ name: '3" lens, black', description: "Line one\nLine two", price: "4500" }, { name: "කැමරාව", description: "", price: "10" }]);
  });
  it("neutralises spreadsheet formulas without corrupting a re-import", () => {
    const csv = toCsv([["name"], ["=HYPERLINK(1)"]]);
    expect(csv).toContain("'=HYPERLINK(1)");
    expect(parseCsv(csv)).toEqual([{ name: "=HYPERLINK(1)" }]);
  });
  it("skips blank lines and a byte order mark", () => expect(parseCsv("\uFEFFname,price\r\nA,1\r\n\r\n")).toEqual([{ name: "A", price: "1" }]));
});
