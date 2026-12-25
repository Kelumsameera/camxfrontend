import axios from "axios";
import toast from "react-hot-toast";
import { apiUrl, buildApiHeaders } from "./api";
import { errorMessage } from "./errors";

// Sends an admin change and reports the outcome. Returns null when it failed.
export async function send<T = unknown>(method: "post" | "put" | "patch" | "delete", path: string, data?: unknown, success = "Saved"): Promise<T | null> {
  try {
    const response = await axios.request<T>({ method, url: apiUrl(path), data, headers: buildApiHeaders() });
    if (success) toast.success(success);
    return response.data;
  } catch (error) {
    toast.error(errorMessage(error, "Something went wrong. Please try again."));
    return null;
  }
}

type Cell = string | number | boolean | null | undefined;

// Leading =, +, - and @ would run as formulas in a spreadsheet.
const csvCell = (value: Cell) => {
  const text = String(value ?? "");
  const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
export const toCsv = (rows: Cell[][]) => rows.map((row) => row.map(csvCell).join(",")).join("\r\n");

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [[]];
  let cell = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (source[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === "," || char === "\n") { rows[rows.length - 1].push(cell); cell = ""; if (char === "\n") rows.push([]); }
    else if (char !== "\r") cell += char;
  }
  rows[rows.length - 1].push(cell);
  const [head, ...body] = rows;
  const keys = head.map((key) => key.trim());
  return body.filter((row) => row.some((value) => value.trim())).map((row) => Object.fromEntries(keys.map((key, index) => [key, (row[index] ?? "").trim().replace(/^'(?=[=+\-@])/, "")])));
}

export function download(name: string, data: BlobPart, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const dateTime = (value?: string | null) => (value ? new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

// A short-lived pass that proves to this site that the person may edit its content.
export const previewPass = async () => (await send<{ token: string }>("post", "/api/content/preview", {}, ""))?.token;
// Shows saved changes to visitors at once instead of after a minute or two.
export async function refreshStore(): Promise<void> {
  const token = await previewPass();
  if (token) await axios.post("/preview/refresh", {}, { headers: { "x-preview-token": token } }).catch(() => null);
}
