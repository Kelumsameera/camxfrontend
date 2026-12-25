import { expect, test } from "vitest";
import { fileProblem, ticketPath, waitingFor } from "./support";

const file = (extra = {}) => ({ name: "a.jpg", size: 1000, type: "image/jpeg", ...extra });
test("files are checked before they are sent", () => {
  expect(fileProblem([file()])).toBe("");
  expect(fileProblem(Array(6).fill(file()))).toMatch("up to 5");
  expect(fileProblem([file({ size: 6e6 })])).toMatch("larger than 5 MB");
  expect(fileProblem([file({ type: "image/svg+xml" })])).toMatch("not a JPG");
});
test("ticket addresses keep the key last", () => expect(ticketPath("T-1", "a b", "/files/x")).toBe("/api/support/tickets/T-1/files/x?key=a%20b"));

test("waiting times read naturally", () => {
  const ago = (hours: number) => waitingFor(new Date(1e12 - hours * 3600000).toISOString(), 1e12);
  expect([0.5, 1, 23, 24, 71].map(ago)).toEqual(["less than an hour", "1 hour", "23 hours", "1 day", "2 days"]);
});
