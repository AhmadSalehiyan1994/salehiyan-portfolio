import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { validateCsrf } from "../lib/csrf";
import { getMemberSession, getVerifiedMemberSession } from "../lib/member-session";
import { proxy } from "../proxy";

const mocks = vi.hoisted(() => ({
  getCookie: vi.fn(),
  verifyToken: vi.fn(),
  query: vi.fn(),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: mocks.getCookie }) }));
vi.mock("@/lib/auth", () => ({ verifySessionToken: mocks.verifyToken }));
vi.mock("@/lib/db", () => ({ getDb: () => ({ query: mocks.query }) }));

beforeEach(() => vi.resetAllMocks());

describe("asynchronous request context", () => {
  it("rejects missing and mismatched CSRF tokens", async () => {
    const request = new Request("https://example.com", { headers: { "x-csrf-token": "expected" } });
    expect(await validateCsrf(request)).toBe(false);
    mocks.getCookie.mockReturnValue({ value: "different" });
    expect(await validateCsrf(request)).toBe(false);
    expect(await validateCsrf(new Request("https://example.com"))).toBe(false);
  });

  it.each(["x-csrf-token", "csrf-token"])("accepts matching %s and cookie tokens", async (header) => {
    mocks.getCookie.mockReturnValue({ value: "expected" });
    expect(await validateCsrf(new Request("https://example.com", { headers: { [header]: "expected" } }))).toBe(true);
  });

  it("returns guest for absent or invalid session tokens", async () => {
    expect(await getMemberSession()).toEqual({ memberId: null, role: "guest" });
    mocks.getCookie.mockReturnValue({ value: "invalid" });
    mocks.verifyToken.mockReturnValue(null);
    expect(await getMemberSession()).toEqual({ memberId: null, role: "guest" });
    expect(await getVerifiedMemberSession()).toEqual({ memberId: null, role: "guest" });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it.each(["member", "admin"])("preserves a valid %s identity", async (role) => {
    mocks.getCookie.mockReturnValue({ value: "valid" });
    mocks.verifyToken.mockReturnValue({ sub: "user-id", role, email: "owner@example.com", name: "Owner" });
    expect(await getMemberSession()).toEqual({ memberId: "user-id", role, email: "owner@example.com", name: "Owner" });
  });

  it("rejects inactive, superseded, and revoked database sessions", async () => {
    mocks.getCookie.mockReturnValue({ value: "valid" });
    mocks.verifyToken.mockReturnValue({ sub: "user-id", role: "admin", sessionVersion: 2, iat: 100 });
    const member = { id: "user-id", role: "admin", is_active: true, session_version: 2, token_revoked_before: null };
    for (const invalid of [
      { ...member, is_active: false },
      { ...member, session_version: 3 },
      { ...member, token_revoked_before: new Date(100000) },
    ]) {
      mocks.query.mockResolvedValue({ rowCount: 1, rows: [invalid] });
      expect(await getVerifiedMemberSession()).toEqual({ memberId: null, role: "guest" });
    }
  });
});

describe("disabled application routes", () => {
  it.each(["/polls", "/admin/operations", "/api/polls/test/vote", "/api/newsletter/subscribe", "/api/admin/jobs/run"])("keeps %s unavailable", (path) => {
    expect(proxy(new NextRequest(`https://example.com${path}`, { method: "POST" })).status).toBe(404);
  });

  it("allows public pages through", () => {
    expect(proxy(new NextRequest("https://example.com/research")).headers.get("x-middleware-next")).toBe("1");
  });
});
