"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { endpoints } from "@/lib/api";
import type { SEOIssue, SEOPage, SEOReport } from "@/lib/types";
import { asArray, asNumber, asObject, asString } from "@/lib/utils";
import { DataTable, EmptyState, ErrorState, JsonDetails, JsonList, LoadingState, MetricCard, PageHeader } from "@/components/ui";

export default function SeoPage() {
  const { websiteId: rawId } = useParams<{ websiteId: string }>();
  const websiteId = Number(rawId);
  const reportQuery = useQuery({
    queryKey: ["seo", websiteId],
    queryFn: () => endpoints.seo(websiteId),
  });

  if (reportQuery.isLoading) return <LoadingState label="Loading stored SEO report…" />;
  if (reportQuery.isError) {
    return <ErrorState message={reportQuery.error.message} retry={() => void reportQuery.refetch()} />;
  }
  if (!reportQuery.data) return <ErrorState message="The SEO response did not contain data." retry={() => void reportQuery.refetch()} />;

  const report: SEOReport = reportQuery.data;
  const summary = asObject(report.summary);
  const pages = asArray<SEOPage>(report.page_results);
  const critical = asArray<SEOIssue>(report.critical_issues);
  const warnings = asArray<SEOIssue>(report.warnings);
  const information = asArray<SEOIssue>(report.informational_issues);
  const issueBreakdown = asObject(report.issue_breakdown);
  const scoreStatus = asString(summary.score_status);

  return (
    <>
      <PageHeader
        eyebrow="Stored-page report"
        title="SEO audit"
        description="Page-level checks use previously saved crawl data. The Get Idea health score is an audit measure—not a Google ranking."
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Get Idea audit score" value={`${asNumber(report.seo_health_score, asNumber(summary.seo_health_score))} / 100`} hint={scoreStatus === "insufficient_data" ? "No crawled pages to score" : "Weighted audit deductions"} tone="green" icon={<CheckCircle2 className="h-4 w-4" />} />
        <MetricCard label="Pages analyzed" value={asNumber(summary.total_pages_analyzed)} hint={`${asNumber(summary.healthy_pages)} without detected issues`} />
        <MetricCard label="Pages with issues" value={asNumber(summary.pages_with_issues)} hint={`${asNumber(summary.seo_health_percentage)}% without detected issues`} tone="amber" icon={<AlertTriangle className="h-4 w-4" />} />
        <MetricCard label="Detected issues" value={asNumber(issueBreakdown.total, asNumber(summary.total_issues))} hint={`${asNumber(issueBreakdown.critical)} critical · ${asNumber(issueBreakdown.warning)} warnings`} tone="violet" icon={<ShieldAlert className="h-4 w-4" />} />
      </div>

      {scoreStatus === "insufficient_data" && (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          No successfully crawled pages are available for this report. Start a crawl job before interpreting SEO coverage.
        </div>
      )}

      {!pages.length ? (
        <EmptyState title="No SEO page results" description="This website does not have stored successfully crawled pages yet." />
      ) : (
        <section className="card mb-5 overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-800">Page results</h2>
            <p className="mt-1 text-xs text-slate-500">The API returns individual findings, affected URLs, and recommendations.</p>
          </div>
          <DataTable
            rows={pages}
            columns={[
              { key: "url", label: "Page", render: (row) => <span className="block max-w-[390px] break-all font-medium text-slate-700">{asString(row.url)}</span> },
              { key: "title", label: "Title", render: (row) => <span className="block max-w-[250px] truncate">{asString(row.title) || "Missing"}</span> },
              { key: "page_score", label: "Audit score", render: (row) => row.page_score === undefined ? "—" : `${asNumber(row.page_score)} / 100` },
              { key: "issue_count", label: "Issues" },
              { key: "findings", label: "Findings", render: (row) => <span className="text-xs text-slate-500">{asArray<SEOIssue>(row.findings).map((issue) => asString(issue.issue_code)).filter(Boolean).join(", ") || "No detected issues"}</span> },
            ]}
          />
        </section>
      )}

      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <IssueSection title="Critical issues" icon={<ShieldAlert className="h-4 w-4 text-rose-600" />} items={critical} empty="No critical issues detected." />
        <IssueSection title="Warnings" icon={<AlertTriangle className="h-4 w-4 text-amber-600" />} items={warnings} empty="No warnings detected." />
        <IssueSection title="Informational" icon={<Info className="h-4 w-4 text-blue-600" />} items={information} empty="No informational findings." />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-800">Recommendations</h2>
          </div>
          <JsonList rows={asArray(report.recommendations)} emptyMessage="No recommendations were returned." />
        </section>
        <JsonDetails title="Duplicate metadata and scoring details" value={{ duplicate_metadata: report.duplicate_metadata, scoring_methodology: report.scoring_methodology, sitewide_technical: report.sitewide_technical }} />
      </div>
    </>
  );
}

function IssueSection({
  title,
  icon,
  items,
  empty,
}: {
  title: string;
  icon: React.ReactNode;
  items: SEOIssue[];
  empty: string;
}) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 text-sm font-bold text-slate-800">{icon}{title}</div>
      {items.length ? (
        <JsonList rows={items} emptyMessage={empty} />
      ) : (
        <div className="px-4 py-5 text-xs text-slate-500">{empty}</div>
      )}
    </section>
  );
}
