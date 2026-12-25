import { describe, expect, it } from "vitest";
import { availableMethods } from "./payments";

describe("payment methods", () => {
  it("offers cash on delivery only until the server enables the others", () => {
    expect(availableMethods({ bankTransfer: false, card: false }).map((method) => method.value)).toEqual(["COD"]);
    expect(availableMethods({ bankTransfer: true, card: true }).map((method) => method.value)).toEqual(["COD", "BANK_TRANSFER", "CARD"]);
  });
});
