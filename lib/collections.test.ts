import { describe, it, expect, vi, afterEach } from "vitest";
import axios from "axios";
import { getCollection } from "./collections";
afterEach(() => vi.restoreAllMocks());
describe("complete paginated collections", () => {
  it("includes later pages and forwards authentication/cancellation options", async () => {
    const get = vi.spyOn(axios, "get").mockResolvedValueOnce({ data: { products: [{ id: 1 }], totalPages: 2 } }).mockResolvedValueOnce({ data: { products: [{ id: 2 }], totalPages: 2 } });
    const signal = new AbortController().signal;
    const result = await getCollection<{ id: number }>("/products", { signal, headers: { Authorization: "Bearer test" } });
    expect(result.data).toEqual([{ id: 1 }, { id: 2 }]);
    expect(get.mock.calls[1][1]).toMatchObject({ signal, headers: { Authorization: "Bearer test" }, params: { page: 2, limit: 100, paginated: "true" } });
  });
  it("rejects a failed later page instead of showing a silently incomplete list", async () => {
    vi.spyOn(axios, "get").mockResolvedValueOnce({ data: { orders: [1], totalPages: 2 } }).mockRejectedValueOnce(new Error("Network failure"));
    await expect(getCollection("/orders")).rejects.toThrow("Network failure");
  });
});
