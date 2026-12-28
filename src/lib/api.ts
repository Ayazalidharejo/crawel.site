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
const DEFAULT_LIVE_API_BASE = "https://srv1085013.tail8f9428.ts.net:8443/api/v1";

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
  autoDiscoveryLiveJobs: () =>
    api.get<(Job & { domain: string })[]>("/auto-discovery/live-jobs"),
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
  intelligenceSummary: () =>
    api.get<{
      companies: number;
      products: number;
      pricing_plans: number;
      customer_segments: number;
      evidence_sources: number;
      research_claims: number;
    }>("/intelligence/summary"),
  intelligenceEnrichBatch: (payload: { offset?: number; limit?: number }) =>
    api.post<{
      processed_in_batch: number;
      errors_in_batch: number;
      offset: number;
      limit: number;
      next_offset: number | null;
      total_websites: number;
      has_more: boolean;
      companies_created: number;
      products_created: number;
      pricing_plans_created: number;
      segments_created: number;
      evidence_created: number;
      claims_created: number;
    }>("/intelligence/enrich-batch", payload),
  intelligenceCompanies: (page = 1, limit = 20, search = "") => {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search.trim()) qs.set("search", search.trim());
    return api.get<{
      items: {
        id: number;
        name: string;
        primary_domain: string | null;
        canonical_website_url: string | null;
        industry: string | null;
        category: string | null;
        confidence: number;
        verification_status: string;
        source_provenance: string | null;
        last_observed_at: string | null;
      }[];
      pagination: { page: number; limit: number; total: number; total_pages: number };
    }>(`/intelligence/companies?${qs.toString()}`);
  },
  intelligenceProducts: (page = 1, limit = 20, search = "") => {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search.trim()) qs.set("search", search.trim());
    return api.get<{
      items: {
        id: number;
        company_id: number | null;
        primary_website_id: number | null;
        name: string;
        description: string | null;
        category: string | null;
        industry: string | null;
        monetization_model: string | null;
        features: string[];
        technologies: string[];
        confidence: number;
        verification_status: string;
        last_observed_at: string | null;
      }[];
      pagination: { page: number; limit: number; total: number; total_pages: number };
    }>(`/intelligence/products?${qs.toString()}`);
  },
  intelligencePricingPlans: (page = 1, limit = 20) =>
    api.get<{
      items: {
        id: number;
        product_id: number;
        product_name: string;
        plan_name: string;
        price_text: string;
        normalized_price: number | null;
        currency: string | null;
        billing_cycle: string | null;
        is_free_plan: boolean | null;
        has_free_trial: boolean | null;
        source_url: string | null;
        is_current: boolean;
        confidence: number;
        verification_status: string;
      }[];
      pagination: { page: number; limit: number; total: number; total_pages: number };
    }>(`/intelligence/pricing-plans?page=${page}&limit=${limit}`),
  intelligenceEvidence: (page = 1, limit = 20) =>
    api.get<{
      items: {
        id: number;
        source_url: string | null;
        source_type: string;
        source_name: string;
        raw_excerpt: string;
        sanitized_excerpt: string;
        contains_untrusted_instructions: boolean;
        collected_at: string | null;
        reliability_score: number;
        verification_status: string;
      }[];
      pagination: { page: number; limit: number; total: number; total_pages: number };
    }>(`/intelligence/evidence?page=${page}&limit=${limit}`),
  intelligenceClaims: (page = 1, limit = 20) =>
    api.get<{
      items: {
        id: number;
        claim_key: string;
        claim_text: string;
        classification: string;
        confidence: number;
        supporting_summary: string | null;
        contradicting_summary: string | null;
        first_recorded_at: string | null;
      }[];
      pagination: { page: number; limit: number; total: number; total_pages: number };
    }>(`/intelligence/claims?page=${page}&limit=${limit}`),
  intelligenceDiscoverPainPoints: (payload: {
    topic: string;
    industry?: string;
    opportunity_size_hint?: string;
  }) =>
    api.post<{
      topic: string;
      collected_feedback: number;
      new_pain_points: number;
      errors: string[];
    }>("/intelligence/pain-points/discover", payload),
  intelligencePainPoints: (page = 1, limit = 20, size = "ALL") =>
    api.get<{
      items: {
        id: number;
        problem_description: string;
        category: string;
        industry: string | null;
        opportunity_size_hint: string;
        mention_count: number;
        estimated_unique_sources: number;
        severity: string;
        confidence: number;
      }[];
      pagination: { page: number; limit: number; total: number; total_pages: number };
    }>(`/intelligence/pain-points?page=${page}&limit=${limit}&size=${size}`),
  intelligenceCollectDemand: (payload: {
    topic: string;
    industry?: string;
    opportunity_size?: string;
  }) =>
    api.post<{
      topic: string;
      signals_recorded: number;
      errors: string[];
    }>("/intelligence/demand/collect", payload),
  intelligenceDemandSignals: (page = 1, limit = 20, size = "ALL") =>
    api.get<{
      items: {
        id: number;
        topic: string;
        industry: string | null;
        opportunity_size: string;
        signal_type: string;
        data_nature: string;
        source_name: string;
        metric_label: string;
        metric_value_text: string;
        limitations: string;
      }[];
      pagination: { page: number; limit: number; total: number; total_pages: number };
    }>(`/intelligence/demand?page=${page}&limit=${limit}&size=${size}`),
  opportunitiesDiscover: (limit = 25) =>
    api.post<{
      pain_points_scanned: number;
      opportunities_created: number;
      opportunities_updated: number;
    }>("/opportunities/discover", { limit }),
  opportunitiesList: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    size?: string;
    complexity?: string;
  }) => {
    const qs = new URLSearchParams({
      page: String(params?.page ?? 1),
      limit: String(params?.limit ?? 20),
    });
    if (params?.search?.trim()) qs.set("search", params.search.trim());
    if (params?.size && params.size !== "ALL") qs.set("size", params.size);
    if (params?.complexity && params.complexity !== "ALL") qs.set("complexity", params.complexity);
    return api.get<{
      items: {
        id: number;
        name: string;
        description: string;
        industry: string;
        category: string | null;
        opportunity_size: string;
        business_model: string;
        initial_investment_range: string;
        development_complexity: string;
        solo_founder_feasible: boolean | null;
        status: string;
        confidence: number;
        latest_score: number | null;
        max_evaluated_score: number | null;
        evidence_completeness: number;
      }[];
      pagination: { page: number; limit: number; total: number; total_pages: number };
    }>(`/opportunities?${qs.toString()}`);
  },
  opportunityDetail: (id: number) =>
    api.get<{
      id: number;
      name: string;
      description: string;
      industry: string;
      problem_statement: string;
      proposed_solution: string;
      opportunity_size: string;
      business_model: string;
      initial_investment_range: string;
      development_complexity: string;
      solo_founder_feasible: boolean | null;
      estimated_effort: string;
      revenue_potential_notes: string;
      risks_and_unknowns: string[];
      confidence: number;
      latest_evaluation: {
        algorithm_version: string;
        total_score: number | null;
        max_evaluated_score: number;
        max_possible_score: number;
        evidence_confidence: number;
        evidence_completeness: number;
        missing_evidence: string[];
        negative_evidence: string[];
        summary_explanation: string;
        criteria: {
          criterion_key: string;
          score: number | null;
          max_score: number;
          is_unknown: boolean;
          explanation: string;
          missing_information: string | null;
          confidence: number;
        }[];
      } | null;
      evidence_sources: {
        id: number;
        source_name: string;
        source_url: string | null;
        sanitized_excerpt: string;
        verification_status: string;
      }[];
    }>(`/opportunities/${id}`),
  opportunityEvaluate: (id: number) =>
    api.post<Record<string, unknown>>(`/opportunities/${id}/evaluate`, {}),
  validationLabGeneratePlan: (opportunityId: number) =>
    api.post<{
      opportunity_id: number;
      opportunity_status: string;
      experiments_created: number;
      is_hypothetical_plan: boolean;
    }>(`/validation-lab/opportunities/${opportunityId}/plan`, {}),
  validationLabExperiments: (opportunityId?: number, page = 1, limit = 20) => {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (opportunityId) qs.set("opportunity_id", String(opportunityId));
    return api.get<{
      items: {
        id: number;
        opportunity_id: number;
        experiment_type: string;
        title: string;
        hypothesis: string;
        success_criteria: string;
        failure_criteria: string;
        timeline_days: number;
        status: string;
        is_hypothetical_plan: boolean;
      }[];
      pagination: { page: number; limit: number; total: number; total_pages: number };
    }>(`/validation-lab/experiments?${qs.toString()}`);
  },
  validationLabAnalysis: (opportunityId: number) =>
    api.get<{
      opportunity_id: number;
      planned_hypothetical_experiments: number;
      completed_real_experiments: number;
      problem_confirmed: boolean | null;
      willingness_to_pay_confirmed: boolean | null;
      key_objections: string[];
      contradicting_evidence: string[];
      verdict: string;
      summary: string;
    }>(`/validation-lab/opportunities/${opportunityId}/analysis`),
  commandCenterMetrics: () =>
    api.get<{
      websites: number;
      crawled_pages: number;
      companies: number;
      products: number;
      pricing_plans: number;
      pain_points: number;
      competitor_relationships: number;
      demand_signals: number;
      opportunities_total: number;
      opportunities_validating: number;
      opportunities_validated: number;
      active_experiments: number;
      generated_blueprints: number;
      evidence_sources: number;
      research_claims: number;
    }>("/intelligence/command-center"),
  blueprintsList: (page = 1, limit = 20) =>
    api.get<{
      items: {
        id: number;
        opportunity_id: number;
        title: string;
        status: string;
        version: number;
        industry: string;
        opportunity_size: string;
        executive_summary: string;
        updated_at: string | null;
      }[];
      pagination: { page: number; limit: number; total: number; total_pages: number };
    }>(`/blueprints?page=${page}&limit=${limit}`),
  blueprintGenerate: (opportunityId: number) =>
    api.post<{ id: number; title: string; status: string; version: number }>(
      `/blueprints/generate/${opportunityId}`,
      {}
    ),
  blueprintDetail: (blueprintId: number) =>
    api.get<{
      id: number;
      opportunity_id: number;
      title: string;
      status: string;
      version: number;
      industry: string;
      opportunity_size: string;
      executive_summary: string;
      sections: Record<string, unknown>;
      financial_assumptions: Record<string, unknown>;
      missing_evidence: string[];
      milestones: {
        id: number;
        horizon: string;
        task: string;
        priority: string;
        estimated_effort: string;
        expected_outcome: string;
        success_criteria: string;
        status: string;
      }[];
      versions: { version_number: number; change_note: string; created_at: string | null }[];
    }>(`/blueprints/${blueprintId}`),
  blueprintUpdateMilestone: (blueprintId: number, milestoneId: number, status: string) =>
    api.patch<{ id: number; status: string }>(
      `/blueprints/${blueprintId}/milestones/${milestoneId}`,
      { status }
    ),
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
