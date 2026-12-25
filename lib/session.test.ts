import { describe, expect, it } from "vitest";
import { safeNext } from "./session";

describe("redirect after sign-in", () => {
  it("stays on this site", () => {
    expect(safeNext("/orders/1?x=2", "/")).toBe("/orders/1?x=2");
    for (const bad of ["https://evil.test", "//evil.test", "/\\evil.test", "javascript:alert(1)", "/\t/evil.test", "", null]) expect(safeNext(bad, "/")).toBe("/");
  });
});
