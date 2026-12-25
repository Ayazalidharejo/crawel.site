"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BarChart3, Globe2 } from "lucide-react";
import { endpoints } from "@/lib/api";
import { asArray, asObject, asString, formatDate } from "@/lib/utils";
import { DataTable, ErrorState, JsonDetails, LoadingState, MetricCard, PageHeader, StatusBadge } from "@/components/ui";

export default function CompetitorDetailPage() {
  const params = useParams<{ websiteId: string; competitorId: string }>();
  const websiteId = Number(params.websiteId);
  const competitorId = Number(params.competitorId);
  const reportQuery = useQuery({
    queryKey: ["competitor", websiteId, competitorId],
    queryFn: () => endpoints.competitor(websiteId, competitorId),
    enabled: Number.isSafeInteger(websiteId) && websiteId > 0 && Number.isSafeInteger(competitorId) && competitorId > 0,
    retry: false,
  });
  if (reportQuery.isLoading) return <LoadingState label="Loading competitor snapshot…" />;
  if (reportQuery.isError) return <ErrorState message={reportQuery.error.message} retry={() => void reportQuery.refetch()} />;
  if (!reportQuery.data) return <ErrorState message="The competitor response did not contain data." retry={() => void reportQuery.refetch()} />;

  const report = asObject(reportQuery.data);
  const metrics = asObject(report.metrics);
  const analysis = asObject(report.analysis);
  const content = asObject(metrics.content);
  const linkStructure = asObject(metrics.internal_link_structure);
  const findings = asObject(report.findings);

  return (
    <>
      <Link className="mb-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline" href={`/websites/${websiteId}/competitors`}>
        <ArrowLeft className="h-3.5 w-3.5" /> Competitors
      </Link>
      <PageHeader
        eyebrow="Competitor snapshot"
        title={asString(report.name) || asString(report.domain, "Competitor")}
        description={asString(report.url)}
        action={<StatusBadge value={asString(report.status, "unknown")} />}
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Saved pages" value={typeof metrics.page_count === "number" ? metrics.page_count : "—"} hint={`${typeof metrics.crawled_pages === "number" ? metrics.crawled_pages : "—"} crawled`} icon={<Globe2 className="h-4 w-4" />} />
        <MetricCard label="SEO audit health" value={typeof metrics.seo_audit_health_percentage === "number" ? `${metrics.seo_audit_health_percentage}%` : "Unavailable"} hint="Get Idea measure, not search ranking" tone="green" icon={<BarChart3 className="h-4 w-4" />} />
        <MetricCard label="Thin content pages" value={typeof content.thin_pages === "number" ? content.thin_pages : "—"} hint={`${typeof content.empty_pages === "number" ? content.empty_pages : "—"} empty`} tone="amber" />
        <MetricCard label="Orphan pages" value={typeof linkStructure.orphan_pages === "number" ? linkStructure.orphan_pages : "—"} hint={`${typeof linkStructure.total_internal_links === "number" ? linkStructure.total_internal_links : "—"} stored internal links`} tone="violet" />
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>Latest saved analysis: {analysis.version ? `v${String(analysis.version)}` : "Not available"}</span>
        <span>·</span><span>{formatDate(asString(analysis.created_at))}</span>
        {asString(analysis.summary) && <span className="basis-full pt-1 text-slate-600">{asString(analysis.summary)}</span>}
      </div>
      <section className="card mb-5 overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4 text-sm font-bold text-slate-800">Detected technologies</div>
        <DataTable rows={asArray(metrics.technologies).map((name) => ({ name }))} columns={[{ key: "name", label: "Technology" }]} emptyMessage="No saved technology analysis." />
      </section>
      <section className="card mb-5 overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4 text-sm font-bold text-slate-800">Detected features</div>
        <DataTable rows={asArray(metrics.features).map((name) => ({ name }))} columns={[{ key: "name", label: "Feature" }]} emptyMessage="No saved feature analysis." />
      </section>
      <JsonDetails title="Saved competitor report findings" value={findings} />
    </>
  );
}
