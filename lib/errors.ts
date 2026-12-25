import axios from "axios";

export function errorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback;
  if (!error.response) return "Cannot reach the server. Check your connection and try again.";
  const message = error.response.data?.message;
  return typeof message === "string" ? message : fallback;
}
