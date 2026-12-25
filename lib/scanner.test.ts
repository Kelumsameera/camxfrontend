import { describe, expect, it } from "vitest";
import { sameCode, ScanReader } from "./scanner";

const type = (code: string, gap: number, reader = new ScanReader()) => { let time = 1000; let found: string | null = null; for (const key of [...code, "Enter"]) found = reader.key(key, (time += gap)); return found; };
describe("barcode scanner", () => {
  it("tells a scanner from a person", () => {
    expect(type("4791234567890", 8)).toBe("4791234567890");
    expect(type("4791234567890", 120)).toBeNull();
    expect(type("abc", 8)).toBeNull();
  });
  it("starts afresh after a pause and ignores modifier keys", () => {
    const reader = new ScanReader();
    reader.key("x", 0);
    expect(type("SKU-1", 8, reader)).toBe("SKU-1");
    reader.key("Shift", 5000); reader.key("A", 5005); reader.key("Shift", 5010);
    for (const [index, key] of [..."bcd"].entries()) reader.key(key, 5015 + index * 5);
    expect(reader.key("Enter", 5035)).toBe("Abcd");
  });
  it("treats UPC and EAN forms of one code alike", () => {
    expect(sameCode("012345678905", "0012345678905")).toBe(true);
    expect(sameCode("SKU-1", "sku-1")).toBe(true);
    expect(sameCode("007", "7")).toBe(false);
    expect(sameCode("", "")).toBe(false);
  });
});
