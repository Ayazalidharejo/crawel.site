export type JsonObject = Record<string, unknown>;

export interface User {
  id: number;
  email: string;
  is_active: boolean;
}

export type WebsiteStatus =
  | "discovered"
  | "crawling"
  | "crawled"
  | "analyzed"
  | "inactive";

export interface Website {
  id: number;
  domain: string;
  url: string;
  name: string | null;
  description: string | null;
  status: WebsiteStatus;
  last_analyzed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface Job {
  id: number;
  website_id: number;
  job_type: "crawl" | "analysis" | "full";
  status: "queued" | "running" | "completed" | "failed" | "cancelled";
  progress: number;
  progress_message: string | null;
  pages_discovered: number;
  pages_processed: number;
  pages_failed: number;
  pages_skipped: number;
  cancel_requested: boolean;
  result: JsonObject | null;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export interface AnalysisHistoryItem {
  analysis_id: number;
  version: number;
  status: string;
  summary: string | null;
  crawl_history_id: number | null;
  created_at: string;
  completed_at: string | null;
}

export interface AnalysisHistory {
  success: boolean;
  website_id: number;
  total: number;
  page: number;
  limit: number;
  analyses: AnalysisHistoryItem[];
}

export interface AnalysisReport {
  success: boolean;
  analysis_id: number;
  website_id: number;
  version: number;
  status: string;
  summary: string | null;
  findings: JsonObject | null;
  created_at: string;
  completed_at: string | null;
  crawl_history_id?: number | null;
}

export interface SEOIssue extends JsonObject {
  issue_code?: string;
  severity?: string;
  description?: string;
  url?: string;
  recommendation?: string;
  affected_url?: string;
}

export interface SEOPage extends JsonObject {
  url?: string;
  title?: string | null;
  page_score?: number;
  score_status?: string;
  issue_count?: number;
  findings?: SEOIssue[];
}

export interface SEOReport extends JsonObject {
  website_id: number;
  domain: string;
  summary?: JsonObject;
  seo_health_score?: number;
  issue_breakdown?: JsonObject;
  critical_issues?: SEOIssue[];
  warnings?: SEOIssue[];
  informational_issues?: SEOIssue[];
  duplicate_metadata?: JsonObject;
  page_results?: SEOPage[];
  recommendations?: JsonObject[];
  pages?: JsonObject[];
  sitewide_technical?: JsonObject;
  scoring_methodology?: JsonObject;
}

export interface Competitor extends Website {
  associated_at?: string;
}
