import { describe, expect, it } from "vitest";
import { isPublicPath } from "./paths";

describe("isPublicPath", () => {
  it.each(["/login", "/auth/callback", "/auth/signout", "/s/abc", "/t/abc", "/_next/static/file.js", "/favicon.ico"])("allows %s", (path) => {
    expect(isPublicPath(path)).toBe(true);
  });

  it.each(["/", "/api/chat", "/login-other", "/auth", "/s", "/t", "/saved", "/somewhere", "/_nextish"])("protects %s", (path) => {
    expect(isPublicPath(path)).toBe(false);
  });
});
