import type {
  AnalysisHistory,
  AnalysisReport,
  Competitor,
  Job,
  Paginated,
  SEOReport,
  User,
  Website,
} from "@/lib/types";

const DEFAULT_LOCAL_API_BASE = "http://127.0.0.1:5005/api/v1";
const DEFAULT_LIVE_API_BASE = "https://srv1085013.tail8f9428.ts.net/api/v1";

function normalizeApiBaseUrl(raw?: string): string {
  const cleaned = (raw ?? "").trim().replace(/\/+$/, "");
  if (cleaned) {
    return cleaned.endsWith("/api/v1") ? cleaned : `${cleaned}/api/v1`;
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host !== "localhost" && host !== "127.0.0.1") {
      return DEFAULT_LIVE_API_BASE;
    }
  }
  return DEFAULT_LOCAL_API_BASE;
}

export const API_BASE_URL = normalizeApiBaseUrl(
  process.env.NEXT_PUBLIC_API_BASE_URL
);

export function getApiBaseUrl(): string {
  return normalizeApiBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL);
}

export function getLiveCrawlerWsUrl(targetUrl: string): string {
  const wsBase = getApiBaseUrl()
    .replace(/^https:\/\//i, "wss://")
    .replace(/^http:\/\//i, "ws://");
  return `${wsBase}/ws/live-crawler?url=${encodeURIComponent(targetUrl)}`;
}

let csrfToken: string | null = null;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function isWriteMethod(method: string): boolean {
  return !["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase());
}

async function readCsrfToken(): Promise<string> {
  if (csrfToken) return csrfToken;

  const response = await fetch(`${getApiBaseUrl()}/auth/csrf`, {
    credentials: "include",
    cache: "no-store",
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok || !payload || typeof payload !== "object") {
    throw new ApiError("Could not retrieve the security token. Please sign in again.", response.status);
  }

  const token = (payload as Record<string, unknown>).csrf_token;
  if (typeof token !== "string" || token.length === 0) {
    throw new ApiError("The security token response was invalid.", response.status);
  }

  csrfToken = token;
  return token;
}

function errorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "detail" in payload) {
    const detail = payload.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          if (item && typeof item === "object" && "msg" in item) {
            return String(item.msg);
          }
          return String(item);
        })
        .join("; ");
    }
  }
  return fallback;
}

async function request<T>(
  path: string,
  method: string,
  body?: unknown,
  options: { csrf?: boolean } = {},
): Promise<T> {
  const headers = new Headers({ Accept: "application/json" });
  if (body !== undefined) headers.set("Content-Type", "application/json");

  const shouldUseCsrf =
    isWriteMethod(method) &&
    options.csrf !== false &&
    !path.endsWith("/auth/login") &&
    !path.endsWith("/auth/register");

  if (shouldUseCsrf) {
    headers.set("X-CSRF-Token", await readCsrfToken());
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method,
    headers,
    credentials: "include",
    cache: "no-store",
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    if (response.status === 403) csrfToken = null;
    const fallback =
      typeof payload === "string" && payload
        ? payload
        : `Request failed with status ${response.status}.`;
    throw new ApiError(errorMessage(payload, fallback), response.status);
  }
  return payload as T;
}

export const clearCsrfToken = () => {
  csrfToken = null;
};

export const api = {
  get: <T>(path: string) => request<T>(path, "GET"),
  post: <T>(path: string, body?: unknown) => request<T>(path, "POST", body),
  patch: <T>(path: string, body: unknown) => request<T>(path, "PATCH", body),
  delete: <T>(path: string) => request<T>(path, "DELETE"),
};

export const endpoints = {
  me: () => api.get<User>("/auth/me"),
  login: (email: string, password: string) =>
    api.post<{ success: boolean; user: User }>("/auth/login", { email, password }),
  register: (email: string, password: string) =>
    api.post<User>("/auth/register", { email, password }),
  logout: () => api.post<{ success: boolean }>("/auth/logout"),
  websites: (query = "") =>
    api.get<Paginated<Website>>(`/websites${query ? `?${query}` : ""}`),
  website: (websiteId: number) => api.get<Website>(`/websites/${websiteId}`),
  createWebsite: (url: string) =>
    api.post<Website>("/websites", { url }),
  updateWebsite: (websiteId: number, patch: Partial<Pick<Website, "url" | "name" | "description" | "status">>) =>
    api.patch<Website>(`/websites/${websiteId}`, patch),
  deleteWebsite: (websiteId: number) =>
    api.delete<{ success: boolean; message: string }>(`/websites/${websiteId}`),
  jobs: (websiteId: number, page = 1, limit = 20) =>
    api.get<Paginated<Job>>(`/websites/${websiteId}/jobs?page=${page}&limit=${limit}`),
  createJob: (websiteId: number, jobType: Job["job_type"]) =>
    api.post<Job>(`/websites/${websiteId}/jobs`, { job_type: jobType }),
  job: (websiteId: number, jobId: number) =>
    api.get<Job>(`/websites/${websiteId}/jobs/${jobId}`),
  cancelJob: (websiteId: number, jobId: number) =>
    api.post<Job>(`/websites/${websiteId}/jobs/${jobId}/cancel`),
  analysisHistory: (websiteId: number, page = 1, limit = 20) =>
    api.get<AnalysisHistory>(`/websites/${websiteId}/analyses?page=${page}&limit=${limit}`),
  analysis: (websiteId: number, analysisId: number) =>
    api.get<AnalysisReport>(`/websites/${websiteId}/analyses/${analysisId}`),
  analyze: (websiteId: number) =>
    api.post<AnalysisReport>(`/websites/${websiteId}/analyze`),
  compareAnalyses: (websiteId: number, fromVersion: number, toVersion: number) =>
    api.get<Record<string, unknown>>(
      `/websites/${websiteId}/analyses/compare?from_version=${fromVersion}&to_version=${toVersion}`,
    ),
  seo: (websiteId: number) => api.get<SEOReport>(`/websites/${websiteId}/seo`),
  content: (websiteId: number) =>
    api.get<Record<string, unknown>>(`/websites/${websiteId}/content`),
  structure: (websiteId: number) =>
    api.get<Record<string, unknown>>(`/websites/${websiteId}/structure`),
  competitors: (websiteId: number, page = 1, limit = 20) =>
    api.get<Paginated<Competitor>>(
      `/websites/${websiteId}/competitors?page=${page}&limit=${limit}`,
    ),
  addCompetitor: (
    websiteId: number,
    data: { url: string; name?: string; description?: string },
  ) => api.post<{ competitor: Competitor }>(`/websites/${websiteId}/competitors`, data),
  competitor: (websiteId: number, competitorId: number) =>
    api.get<Record<string, unknown>>(
      `/websites/${websiteId}/competitors/${competitorId}`,
    ),
  deleteCompetitor: (websiteId: number, competitorId: number) =>
    api.delete<void>(`/websites/${websiteId}/competitors/${competitorId}`),
  compareCompetitors: (websiteId: number) =>
    api.get<Record<string, unknown>>(`/websites/${websiteId}/competitors/compare`),
  autoDiscoveryStatus: () =>
    api.get<{
      enabled: boolean;
      interval_minutes: number;
      selected_categories: string[];
      available_categories: string[];
      custom_urls: string[];
      last_run_at: string | null;
      next_run_at: string | null;
      total_discovered: number;
      recent_log: {
        timestamp: string;
        status: string;
        domain: string | null;
        message: string;
      }[];
    }>("/auto-discovery/status"),
  updateAutoDiscoveryConfig: (patch: {
    enabled?: boolean;
    interval_minutes?: number;
    selected_categories?: string[];
    custom_urls?: string[];
  }) => api.patch<Record<string, unknown>>("/auto-discovery/config", patch),
  runAutoDiscoveryNow: () =>
    api.post<{
      queued: boolean;
      website_id?: number;
      domain?: string;
      job_id?: number;
      message: string;
    }>("/auto-discovery/run-now"),
  autoDiscoveryInsights: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    monetization?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.search) qs.set("search", params.search);
    if (params?.category && params.category !== "ALL") qs.set("category", params.category);
    if (params?.monetization && params.monetization !== "ALL")
      qs.set("monetization", params.monetization);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return api.get<{
      total_sites: number;
      most_popular_category: { name: string; count: number } | null;
      least_crowded_category: { name: string; count: number } | null;
      unique_ideas: {
        website_id: number;
        domain: string;
        category: string;
        monetization: string;
      }[];
      top_opportunities: {
        website_id: number;
        domain: string;
        category: string;
        monetization: string;
        seo_score: number | null;
        opportunity_score: number;
      }[];
      by_category: { name: string; count: number }[];
      by_monetization: { name: string; count: number }[];
      by_framework: { name: string; count: number }[];
      sites: {
        website_id: number;
        domain: string;
        name: string;
        status: string;
        category: string;
        monetization: string;
        frameworks: string[];
        domain_age: string;
        seo_score: number | null;
        est_da: number | null;
        search_rank: string;
        est_traffic?: string;
        opportunity_score: number | null;
        recent_pages?: string[];
        live_snippets?: string[];
      }[];
      pagination?: {
        page: number;
        limit: number;
        total: number;
        total_pages: number;
      };
    }>(`/auto-discovery/insights${suffix}`);
  },
  autoDiscoveryBackupExport: () =>
    api.get<Record<string, unknown>>("/auto-discovery/backup/export"),
  autoDiscoveryBackupImport: (payload: {
    websites: unknown[];
    caches?: Record<string, unknown>;
  }) =>
    api.post<{
      restored_websites: number;
      skipped_existing: number;
      message: string;
    }>("/auto-discovery/backup/import", payload),
  monitoringDashboard: () =>
    api.get<{
      uptime_seconds: number;
      total_requests: number;
      slow_requests: number;
      error_requests: number;
      avg_latency_ms: number;
      unresolved_incidents: number;
      incidents: {
        id: string;
        timestamp: string;
        severity: string;
        source: string;
        title: string;
        reason: string;
        context: string | null;
        resolved: boolean;
      }[];
      job_issues: {
        job_id: number;
        website_id: number;
        domain: string;
        job_type: string;
        status: string;
        pages_discovered: number;
        pages_processed: number;
        pages_failed: number;
        error_message: string;
        created_at: string | null;
      }[];
    }>("/monitoring/dashboard"),
  resolveIncident: (incidentId: string) =>
    api.post<{ resolved: boolean }>(`/monitoring/incidents/${encodeURIComponent(incidentId)}/resolve`),
  clearResolvedIncidents: () =>
    api.post<{ removed: number }>("/monitoring/incidents/clear-resolved"),
  aiBreakdown: (websiteId: number) =>
    api.post<{
      website_id: number;
      domain: string;
      what_it_does: string;
      why_users_pay: string;
      how_to_beat_it: string;
      target_audience: string;
    }>(`/auto-discovery/ai-breakdown/${websiteId}`),
  masterIdea: () =>
    api.post<{
      sites_analyzed: number;
      idea_name: string;
      tagline: string;
      why_this_idea: string;
      target_audience: string;
      monetization_plan: string;
      mvp_features: string[];
      recommended_tech_stack: string[];
      data_gaps_missing: string[];
    }>("/auto-discovery/master-idea"),
  keywordDemand: (q = "") =>
    api.get<{
      source: string;
      niches: {
        niche: string;
        seed_keyword: string;
        demand_score: number;
        trend: string;
        top_queries: string[];
      }[];
      custom: {
        query: string;
        demand_score: number;
        trend: string;
        suggestions: string[];
      } | null;
      trending_now: string[];
    }>(`/auto-discovery/keyword-demand${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  agentHistory: () =>
    api.get<{
      history: {
        role: "user" | "assistant";
        content: string;
        tools_used?: string[];
        timestamp?: string;
      }[];
      overnight?: {
        enabled: boolean;
        interval_hours: number;
        next_run_at: string | null;
      };
    }>("/agent/history"),
  agentOvernight: (enabled: boolean, interval_hours = 6) =>
    api.post<{
      enabled: boolean;
      interval_hours: number;
      next_run_at: string | null;
    }>("/agent/overnight", { enabled, interval_hours }),
  agentChat: (message: string) =>
    api.post<{
      reply: string;
      tools_used: string[];
      history: {
        role: "user" | "assistant";
        content: string;
        tools_used?: string[];
        timestamp?: string;
      }[];
    }>("/agent/chat", { message }),
  agentClear: () => api.post<{ cleared: boolean }>("/agent/clear"),
};
