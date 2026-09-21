import { describe, expect, it } from "vitest";

import { apiUrl, normalizeApiBase } from "./api";
import { sanitizeHtml } from "./sanitize";

describe("normalizeApiBase", () => {
  it("strips trailing slashes and duplicated /api suffixes", () => {
    expect(normalizeApiBase("https://api.example.com/api/")).toBe("https://api.example.com");
    expect(normalizeApiBase("https://api.example.com//")).toBe("https://api.example.com");
  });
});

describe("apiUrl", () => {
  it("produces a single slash-safe URL", () => {
    expect(apiUrl("/api/users/login", "https://api.example.com/api/")).toBe("https://api.example.com/api/users/login");
    expect(apiUrl("users/register", "https://api.example.com")).toBe("https://api.example.com/users/register");
  });
});

describe("sanitizeHtml", () => {
  it("removes script tags and dangerous URLs", () => {
    const html = '<script>alert(1)</script><p>Hello <a href="javascript:alert(1)">link</a></p><img src="x" onerror="alert(1)">';
    const sanitized = sanitizeHtml(html);

    expect(sanitized).not.toContain("<script");
    expect(sanitized).toContain("<p>Hello");
    expect(sanitized).not.toContain("javascript:");
    expect(sanitized).not.toContain("onerror");
  });
});
