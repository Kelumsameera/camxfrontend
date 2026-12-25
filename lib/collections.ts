import axios, { type AxiosRequestConfig } from "axios";

// Existing filter views need the complete collection, not just API page one.
export async function getCollection<T>(url: string, config: AxiosRequestConfig = {}) {
  const items: T[] = [];
  let page = 1;
  while (true) {
    const response = await axios.get(url, { ...config, params: { ...config.params, paginated: "true", page, limit: 100 } });
    const body = response.data;
    const entries = body.products ?? body.orders ?? body.users;
    if (!Array.isArray(entries) || !Number.isSafeInteger(body.totalPages) || body.totalPages < 0) throw new Error("Invalid collection pagination response.");
    items.push(...entries);
    if (page >= body.totalPages) return { ...response, data: items };
    page++;
  }
}
