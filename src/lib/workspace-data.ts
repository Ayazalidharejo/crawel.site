export interface TrackedWebsite {
  id: string;
  domain: string;
  displayName?: string;
  url: string;
  savedCrawl: string | null;
  savedPages: number | null;
  lastReport: string | null;
  lastReportDate: string | null;
  crawlStatus: "Ready" | "Running" | "Not started";
}

export interface CrawlSnapshot {
  id: string;
  website: string;
  capturedDate: string;
  capturedTime: string;
  pages: number;
}

export interface BackgroundJob {
  id: string;
  type: "Crawl" | "Analysis";
  website: string;
  status: "Running" | "Complete" | "Failed";
  output: string;
  outputHref?: string;
  startedAt?: string;
  discoveredPages?: number;
}

export interface AuditReport {
  id: string;
  website: string;
  sourceCrawl: string;
  generatedDate: string;
  generatedTime: string;
  capturedAt: string;
  pages: number;
  seoScore: number;
  previousReportId?: string;
  scoreDelta?: string;
  missingDescriptions: number;
  missingDescriptionsPct: number;
  brokenInternalLinks: number;
  brokenInternalLinksPct: number;
}

export interface CompetitorItem {
  id: string;
  domain: string;
  savedData: string | null;
  latestReport: string | null;
  comparison: "Available" | "Unavailable";
}

export const INITIAL_WEBSITES: TrackedWebsite[] = [
  {
    id: "northstar.studio",
    domain: "northstar.studio",
    displayName: "Northstar Studio",
    url: "https://northstar.studio/",
    savedCrawl: "C-041",
    savedPages: 128,
    lastReport: "R-028",
    lastReportDate: "Dec 22",
    crawlStatus: "Ready",
  },
  {
    id: "atlas.design",
    domain: "atlas.design",
    displayName: "Atlas Design",
    url: "https://atlas.design/",
    savedCrawl: "C-039",
    savedPages: 64,
    lastReport: "R-025",
    lastReportDate: "Dec 17",
    crawlStatus: "Running",
  },
  {
    id: "folio.work",
    domain: "folio.work",
    displayName: "Folio Work",
    url: "https://folio.work/",
    savedCrawl: null,
    savedPages: null,
    lastReport: null,
    lastReportDate: null,
    crawlStatus: "Not started",
  },
];

export const CRAWL_SNAPSHOTS: CrawlSnapshot[] = [
  { id: "C-041", website: "northstar.studio", capturedDate: "Dec 22, 2026", capturedTime: "09:12", pages: 128 },
  { id: "C-039", website: "atlas.design", capturedDate: "Dec 17, 2026", capturedTime: "14:10", pages: 64 },
  { id: "C-040", website: "northstar.studio", capturedDate: "Dec 15, 2026", capturedTime: "10:34", pages: 116 },
  { id: "C-037", website: "northstar.studio", capturedDate: "Dec 08, 2026", capturedTime: "11:09", pages: 110 },
];

export const ACTIVE_JOB: BackgroundJob = {
  id: "J-104",
  type: "Crawl",
  website: "atlas.design",
  status: "Running",
  output: "46 pages discovered",
  startedAt: "Started Dec 22 at 10:18 UTC",
  discoveredPages: 46,
};

export const JOB_HISTORY: BackgroundJob[] = [
  {
    id: "J-103",
    type: "Analysis",
    website: "northstar.studio",
    status: "Complete",
    output: "Report R-028",
    outputHref: "/reports/R-028/seo",
  },
  {
    id: "J-102",
    type: "Crawl",
    website: "northstar.studio",
    status: "Complete",
    output: "Saved crawl C-041",
    outputHref: "/saved-data",
  },
  {
    id: "J-101",
    type: "Analysis",
    website: "atlas.design",
    status: "Complete",
    output: "Report R-025",
    outputHref: "/reports/R-025/seo",
  },
  {
    id: "J-099",
    type: "Crawl",
    website: "folio.work",
    status: "Failed",
    output: "Starting URL unreachable",
  },
];

export const AUDIT_REPORTS: AuditReport[] = [
  {
    id: "R-028",
    website: "northstar.studio",
    sourceCrawl: "C-041",
    generatedDate: "Dec 22, 2026",
    generatedTime: "09:16 UTC",
    capturedAt: "Dec 22, 2026, 09:12 UTC",
    pages: 128,
    seoScore: 84,
    previousReportId: "R-027",
    scoreDelta: "+6 vs. R-027",
    missingDescriptions: 18,
    missingDescriptionsPct: 14.1,
    brokenInternalLinks: 7,
    brokenInternalLinksPct: 5.5,
  },
  {
    id: "R-025",
    website: "atlas.design",
    sourceCrawl: "C-039",
    generatedDate: "Dec 17, 2026",
    generatedTime: "14:22 UTC",
    capturedAt: "Dec 17, 2026, 14:10 UTC",
    pages: 64,
    seoScore: 72,
    previousReportId: "R-021",
    scoreDelta: "+3 vs. R-021",
    missingDescriptions: 14,
    missingDescriptionsPct: 21.9,
    brokenInternalLinks: 5,
    brokenInternalLinksPct: 7.8,
  },
  {
    id: "R-027",
    website: "northstar.studio",
    sourceCrawl: "C-040",
    generatedDate: "Dec 15, 2026",
    generatedTime: "10:40 UTC",
    capturedAt: "Dec 15, 2026, 10:34 UTC",
    pages: 116,
    seoScore: 78,
    previousReportId: "R-024",
    scoreDelta: "+2 vs. R-024",
    missingDescriptions: 22,
    missingDescriptionsPct: 19.0,
    brokenInternalLinks: 8,
    brokenInternalLinksPct: 6.9,
  },
  {
    id: "R-024",
    website: "northstar.studio",
    sourceCrawl: "C-037",
    generatedDate: "Dec 08, 2026",
    generatedTime: "11:15 UTC",
    capturedAt: "Dec 08, 2026, 11:09 UTC",
    pages: 110,
    seoScore: 76,
    missingDescriptions: 24,
    missingDescriptionsPct: 21.8,
    brokenInternalLinks: 9,
    brokenInternalLinksPct: 8.2,
  },
];

export const SEO_HISTORY_SERIES = [
  { label: "Nov 17 · 67", date: "Nov 17", score: 67 },
  { label: "Nov 24 · 70", date: "Nov 24", score: 70 },
  { label: "Dec 01 · 70", date: "Dec 01", score: 70 },
  { label: "Dec 08 · 76", date: "Dec 08", score: 76 },
  { label: "Dec 15 · 78", date: "Dec 15", score: 78 },
  { label: "Dec 22 · 84", date: "Dec 22", score: 84 },
];

export const SEO_FINDINGS = [
  {
    check: "Broken internal links",
    severity: "High" as const,
    affected: "7 pages",
    example: "/journal/design-notes links to /work/archive.",
  },
  {
    check: "Missing meta descriptions",
    severity: "Medium" as const,
    affected: "18 pages",
    example: "/work/field-guide has no meta description.",
  },
  {
    check: "Duplicate page titles",
    severity: "Medium" as const,
    affected: "6 pages",
    example: '"Northstar Journal" appears on 6 URLs.',
  },
  {
    check: "Missing H1",
    severity: "Low" as const,
    affected: "3 pages",
    example: "/about/press has no H1.",
  },
];

export const WORD_COUNT_BUCKETS = [
  { label: "Under 100", count: 12, pct: 22 },
  { label: "100–499", count: 55, pct: 95 },
  { label: "500–999", count: 37, pct: 64 },
  { label: "1,000 or more", count: 17, pct: 30 },
];

export const CONTENT_PAGES_TO_REVIEW = [
  { url: "/work/field-guide", words: 78, signal: "Low word count" as const },
  { url: "/about/press", words: 52, signal: "Low word count" as const },
  { url: "/journal/design-notes", words: 486, signal: "Repeated copy" as const },
  { url: "/journal/field-notes", words: 462, signal: "Repeated copy" as const },
];

export const CRAWL_DEPTH_BUCKETS = [
  { label: "Depth 0 · Entry", count: "1 page", pct: 3 },
  { label: "Depth 1", count: "38 pages", pct: 55 },
  { label: "Depth 2", count: "62 pages", pct: 92 },
  { label: "Depth 3", count: "27 pages", pct: 40 },
];

export const INTERNAL_LINKS_SAMPLE = [
  { source: "/", target: "/work", status: "200 · OK", ok: true },
  { source: "/work", target: "/work/field-guide", status: "200 · OK", ok: true },
  { source: "/journal", target: "/journal/design-notes", status: "200 · OK", ok: true },
  { source: "/journal/design-notes", target: "/work/archive", status: "404 · Not found", ok: false },
];

export const DETECTED_TECHNOLOGIES = [
  {
    technology: "Webflow",
    category: "Site builder",
    evidence: "Generator metadata in HTML",
    examplePage: "/",
  },
  {
    technology: "Cloudflare",
    category: "Delivery infrastructure",
    evidence: "cf-ray response header",
    examplePage: "/",
  },
  {
    technology: "Google Fonts",
    category: "Typography",
    evidence: "Stylesheet URL at fonts.googleapis.com",
    examplePage: "/work",
  },
];

export const DETECTED_FEATURES = [
  {
    feature: "Contact form",
    detection: "Detected",
    evidence: "Form with email and message fields",
    examplePage: "/contact",
  },
  {
    feature: "Newsletter signup",
    detection: "Detected",
    evidence: 'Email form labeled "Subscribe"',
    examplePage: "/journal",
  },
  {
    feature: "Social profile links",
    detection: "Detected",
    evidence: "Links to external social profiles",
    examplePage: "/about",
  },
  {
    feature: "Embedded video",
    detection: "Detected",
    evidence: "Embedded player iframe",
    examplePage: "/work/field-guide",
  },
];

export const COMPETITORS_LIST: CompetitorItem[] = [
  {
    id: "fieldwork.studio",
    domain: "fieldwork.studio",
    savedData: "C-038 · 102 pages",
    latestReport: "R-026 · Dec 18",
    comparison: "Available",
  },
  {
    id: "kinetic.design",
    domain: "kinetic.design",
    savedData: null,
    latestReport: null,
    comparison: "Unavailable",
  },
];

export function getReportById(id: string): AuditReport {
  return AUDIT_REPORTS.find((r) => r.id.toLowerCase() === id.toLowerCase()) ?? AUDIT_REPORTS[0];
}
