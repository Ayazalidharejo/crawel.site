import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api, clearCsrfToken, endpoints } from "../src/lib/api";

function jsonResponse(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("API client", () => {
  beforeEach(() => {
    clearCsrfToken();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends cookies and fetches a CSRF token before authenticated writes", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    fetchSpy
      .mockResolvedValueOnce(jsonResponse({ csrf_token: "test-csrf-token" }))
      .mockResolvedValueOnce(jsonResponse({ id: 8, domain: "example.com" }));

    await api.post("/websites", { url: "https://example.com" });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(String(fetchSpy.mock.calls[0][0])).toContain("/api/v1/auth/csrf");
    const writeRequest = fetchSpy.mock.calls[1][1];
    expect(writeRequest?.credentials).toBe("include");
    expect(new Headers(writeRequest?.headers).get("X-CSRF-Token")).toBe("test-csrf-token");
    expect(String(fetchSpy.mock.calls[1][0])).toContain("/api/v1/websites");
    expect(writeRequest?.body).toBe(JSON.stringify({ url: "https://example.com" }));
  });

  it("does not require a CSRF token for login and surfaces backend errors", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    fetchSpy.mockResolvedValueOnce(jsonResponse({ detail: "Invalid email or password." }, 401));

    await expect(endpoints.login("user@example.com", "not-a-password"))
      .rejects.toMatchObject({ name: "ApiError", status: 401, message: "Invalid email or password." });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(String(fetchSpy.mock.calls[0][0])).toBe("http://localhost:8000/api/v1/auth/login");
    expect(fetchSpy.mock.calls[0][1]?.credentials).toBe("include");
  });

  it("uses the website-scoped jobs endpoint and includes the selected job type", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    fetchSpy
      .mockResolvedValueOnce(jsonResponse({ csrf_token: "job-csrf-token" }))
      .mockResolvedValueOnce(jsonResponse({ id: 14, website_id: 8, job_type: "analysis", status: "queued" }));

    await endpoints.createJob(8, "analysis");

    expect(String(fetchSpy.mock.calls[1][0])).toContain("/api/v1/websites/8/jobs");
    expect(fetchSpy.mock.calls[1][1]?.body).toBe(JSON.stringify({ job_type: "analysis" }));
    expect(new Headers(fetchSpy.mock.calls[1][1]?.headers).get("X-CSRF-Token")).toBe("job-csrf-token");
  });

  it("clears a rejected CSRF token and reports the API response status", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    fetchSpy
      .mockResolvedValueOnce(jsonResponse({ csrf_token: "expired-token" }))
      .mockResolvedValueOnce(jsonResponse({ detail: "A valid CSRF token is required." }, 403))
      .mockResolvedValueOnce(jsonResponse({ csrf_token: "refreshed-token" }))
      .mockResolvedValueOnce(jsonResponse({ success: true }));

    const failure = api.post("/auth/logout");
    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({ status: 403 });
    await api.post("/auth/logout");
    expect(fetchSpy).toHaveBeenCalledTimes(4);
    expect(new Headers(fetchSpy.mock.calls[3][1]?.headers).get("X-CSRF-Token")).toBe("refreshed-token");
  });

  it("returns undefined for a successful no-content response", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    fetchSpy
      .mockResolvedValueOnce(jsonResponse({ csrf_token: "delete-token" }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(api.delete<void>("/websites/8/competitors/9")).resolves.toBeUndefined();
  });
});
