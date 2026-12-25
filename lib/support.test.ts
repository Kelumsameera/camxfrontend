import { expect, test } from "vitest";
import { fileProblem, ticketPath } from "./support";

const file = (extra = {}) => ({ name: "a.jpg", size: 1000, type: "image/jpeg", ...extra });
test("files are checked before they are sent", () => {
  expect(fileProblem([file()])).toBe("");
  expect(fileProblem(Array(6).fill(file()))).toMatch("up to 5");
  expect(fileProblem([file({ size: 6e6 })])).toMatch("larger than 5 MB");
  expect(fileProblem([file({ type: "image/svg+xml" })])).toMatch("not a JPG");
});
test("ticket addresses keep the key last", () => expect(ticketPath("T-1", "a b", "/files/x")).toBe("/api/support/tickets/T-1/files/x?key=a%20b"));
