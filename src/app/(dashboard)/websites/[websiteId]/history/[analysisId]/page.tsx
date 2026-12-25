"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BarChart3, FileText, Link2, Network } from "lucide-react";
import { endpoints } from "@/lib/api";
import { asArray, asNumber, asObject, asString, formatDate } from "@/lib/utils";
import { DataTable, ErrorState, JsonDetails, JsonList, LoadingState, MetricCard, PageHeader, StatusBadge } from "@/components/ui";

export default function AnalysisDetailPage() {
  const params = useParams<{ websiteId: string; analysisId: string }>();
  const websiteId = Number(params.websiteId);
  const analysisId = Number(params.analysisId);
  const reportQuery = useQuery({
    queryKey: ["analysis", websiteId, analysisId],
    queryFn: () => endpoints.analysis(websiteId, analysisId),
    enabled: Number.isSafeInteger(websiteId) && websiteId > 0 && Number.isSafeInteger(analysisId) && analysisId > 0,
    retry: false,
  });
  if (!Number.isSafeInteger(analysisId) || analysisId < 1) return <ErrorState message="The analysis ID is invalid." />;
  if (reportQuery.isLoading) return <LoadingState label="Loading saved report…" />;
  if (reportQuery.isError) return <ErrorState message={reportQuery.error.message} retry={() => void reportQuery.refetch()} />;
  if (!reportQuery.data) return <ErrorState message="The report response did not contain data." retry={() => void reportQuery.refetch()} />;

  const report = reportQuery.data;
  const findings = asObject(report.findings);
  const pages = asObject(findings.pages);
  const seo = asObject(findings.seo_analysis);
  const seoSummary = asObject(seo.summary);
  const content = asObject(findings.content_analysis);
  const contentSummary = asObject(content.summary);
  const structure = asObject(asObject(findings.structure).summary);
  const technologies = asArray(findings.technologies);
  const features = asArray(findings.features);
  const seoPages = asArray(seo.page_results);
  const allIssues = [...asArray(seo.critical_issues), ...asArray(seo.warnings), ...asArray(seo.informational_issues)];

  return (
    <>
      <Link className="mb-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline" href={`/websites/${websiteId}/history`}>
        <ArrowLeft className="h-3.5 w-3.5" /> Analysis history
      </Link>
      <PageHeader
        eyebrow={`Saved version ${report.version}`}
        title={`Analysis report · v${report.version}`}
        description={report.summary || "This saved report has no summary."}
        action={<StatusBadge value={report.status} />}
      />
      <p className="mb-5 text-xs text-slate-400">
        Created {formatDate(report.created_at)} · completed {formatDate(report.completed_at)}
      </p>
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Crawled pages" value={asNumber(pages.crawled_pages)} hint={`${asNumber(pages.total_pages)} discovered`} icon={<FileText className="h-4 w-4" />} />
        <MetricCard label="SEO audit score" value={`${asNumber(seoSummary.seo_health_score)} / 100`} hint="Get Idea audit score, not a Google ranking" tone="green" icon={<BarChart3 className="h-4 w-4" />} />
        <MetricCard label="Internal links" value={asNumber(asObject(findings.internal_links).total_internal_links)} hint={`${asNumber(structure.orphan_pages)} orphan pages`} tone="violet" icon={<Link2 className="h-4 w-4" />} />
        <MetricCard label="Technologies / features" value={`${technologies.length} / ${features.length}`} hint="Included in this version" tone="amber" icon={<Network className="h-4 w-4" />} />
      </div>
      <section className="card mb-5 overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-800">SEO page findings</h2>
          <p className="mt-1 text-xs text-slate-500">{asNumber(seoSummary.total_issues)} total issue(s) · {asNumber(seoSummary.pages_with_issues)} page(s) with detected issues</p>
        </div>
        <DataTable
          rows={seoPages}
          emptyMessage="No SEO page results were saved in this version."
          columns={[
            { key: "url", label: "Page", render: (row) => <span className="block max-w-[320px] break-all">{asString(row.url)}</span> },
            { key: "page_score", label: "Score", render: (row) => row.page_score === undefined ? "—" : `${asNumber(row.page_score)} / 100` },
            { key: "issue_count", label: "Issues" },
            { key: "findings", label: "Issue codes", render: (row) => asArray<{ issue_code?: string }>(row.findings).map((issue) => issue.issue_code).filter(Boolean).join(", ") || "—" },
          ]}
        />
      </section>
      <section className="card mb-5 overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4 text-sm font-bold text-slate-800">SEO recommendations</div>
        <JsonList rows={asArray(seo.recommendations)} emptyMessage="No recommendations were saved." />
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <JsonDetails title="Saved page statistics and link data" value={{ pages, internal_links: findings.internal_links, structure: findings.structure }} />
        <JsonDetails title="Saved content summary" value={{ summary: contentSummary, duplicate_content: content.duplicate_content }} />
        <JsonDetails title="Saved technology detections" value={technologies} />
        <JsonDetails title="Saved feature detections" value={features} />
        <JsonDetails title="Crawl history snapshot" value={findings.crawl_history} />
        <JsonDetails title={`All ${allIssues.length} SEO issue details`} value={allIssues} />
      </div>
    </>
  );
}
