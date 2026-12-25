import { describe, expect, it } from "vitest";
import { readBuild, writeBuild } from "./builder";

const slots = [{ name: "cpu", label: "Processor", required: true, many: 1 }, { name: "memory", label: "Memory", required: true, many: 4 }];
describe("shared PC builds", () => {
  it("survive a trip through the address", () => {
    const build = { cpu: [{ productId: "CAM-1", quantity: 1 }], memory: [{ productId: "RAM 2", quantity: 2, variantSku: "R~32" }] };
    expect(readBuild(writeBuild(build), slots)).toEqual(build);
  });
  it("ignore anything unexpected", () => {
    expect(readBuild("cpu=A*1&cpu=B*1&gpu=C*1&memory=bad&memory=D*0", slots)).toEqual({ cpu: [{ productId: "A", quantity: 1 }] });
  });
});
