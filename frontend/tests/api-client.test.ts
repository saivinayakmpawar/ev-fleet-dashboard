import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { api, ApiError, getToken, setToken } from "../src/api/client";

function mockFetchOnce(status: number, body: unknown) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

describe("api client token storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns null when no token has been stored", () => {
    expect(getToken()).toBeNull();
  });

  it("persists a token to localStorage and reads it back", () => {
    setToken("abc.def.ghi");
    expect(getToken()).toBe("abc.def.ghi");
  });

  it("removes the token when set to null", () => {
    setToken("abc.def.ghi");
    setToken(null);
    expect(getToken()).toBeNull();
  });
});

describe("api client request handling", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("attaches a Bearer Authorization header when a token is present", async () => {
    setToken("my-token");
    const fetchMock = mockFetchOnce(200, { ok: true, data: { hello: "world" } });
    global.fetch = fetchMock as unknown as typeof fetch;

    await api.get("/api/fleet");

    const [, init] = fetchMock.mock.calls[0];
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer my-token");
  });

  it("omits the Authorization header when no token is present", async () => {
    const fetchMock = mockFetchOnce(200, { ok: true, data: [] });
    global.fetch = fetchMock as unknown as typeof fetch;

    await api.get("/api/fleet");

    const [, init] = fetchMock.mock.calls[0];
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("throws an ApiError carrying the server's message on a non-2xx response", async () => {
    const fetchMock = mockFetchOnce(400, { ok: false, error: { message: "Validation failed" } });
    global.fetch = fetchMock as unknown as typeof fetch;

    await expect(api.get("/api/vehicles")).rejects.toThrow(ApiError);
    await expect(api.get("/api/vehicles")).rejects.toMatchObject({ message: "Validation failed", status: 400 });
  });

  it("clears the stored token when the server responds 401", async () => {
    setToken("stale-token");
    const fetchMock = mockFetchOnce(401, { ok: false, error: { message: "Invalid or expired token" } });
    global.fetch = fetchMock as unknown as typeof fetch;

    await expect(api.get("/api/fleet")).rejects.toThrow(ApiError);
    expect(getToken()).toBeNull();
  });

  it("sends a JSON body and Content-Type header on POST", async () => {
    const fetchMock = mockFetchOnce(200, { ok: true, data: { token: "x", user: {} } });
    global.fetch = fetchMock as unknown as typeof fetch;

    await api.post("/api/auth/login", { email: "a@b.com", password: "secret" });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init.body as string)).toEqual({ email: "a@b.com", password: "secret" });
  });
});
