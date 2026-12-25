"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BarChart3, Clock3, FileText, Link2, Sparkles } from "lucide-react";
import { endpoints } from "@/lib/api";
import { asNumber, asObject, formatDate } from "@/lib/utils";
import { EmptyState, ErrorState, LoadingState, MetricCard, StatusBadge } from "@/components/ui";
import { JobPanel } from "@/components/job-panel";
import { WebsiteProfileForm } from "@/components/website-profile-form";

export default function WebsiteOverviewPage() {
  const params = useParams<{ websiteId: string }>();
  const websiteId = Number(params.websiteId);
  const websiteQuery = useQuery({
    queryKey: ["website", websiteId],
    queryFn: () => endpoints.website(websiteId),
    enabled: Number.isSafeInteger(websiteId) && websiteId > 0,
  });
  const historyQuery = useQuery({
    queryKey: ["analysis-history", websiteId, 1],
    queryFn: () => endpoints.analysisHistory(websiteId, 1, 1),
  });
  const latest = historyQuery.data?.analyses[0];
  const analysisQuery = useQuery({
    queryKey: ["analysis", websiteId, latest?.analysis_id],
    queryFn: () => endpoints.analysis(websiteId, latest!.analysis_id),
    enabled: latest !== undefined,
  });

  if (historyQuery.isLoading) return <LoadingState label="Loading latest analysis…" />;
  if (historyQuery.isError) {
    return <ErrorState message={historyQuery.error.message} retry={() => void historyQuery.refetch()} />;
  }

  const findings = asObject(analysisQuery.data?.findings);
  const pageStats = asObject(findings.pages);
  const structure = asObject(asObject(findings.structure).summary);
  const seoSummary = asObject(asObject(findings.seo_analysis).summary);
  const contentSummary = asObject(asObject(findings.content_analysis).summary);

  return (
    <div className="space-y-5">
      {latest && analysisQuery.isLoading ? (
        <LoadingState label="Loading the latest saved report…" />
      ) : latest && analysisQuery.isError ? (
        <ErrorState message={analysisQuery.error.message} retry={() => void analysisQuery.refetch()} />
      ) : latest && analysisQuery.data ? (
        <>
          <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-3">
              <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600"><Sparkles className="h-5 w-5" /></span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-800">Latest analysis · v{latest.version}</h2>
                  <StatusBadge value={latest.status} />
                </div>
                <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">{latest.summary || "No summary was provided for this report."}</p>
                <p className="mt-1 text-[10px] text-slate-400">Completed {formatDate(latest.completed_at || latest.created_at)}</p>
              </div>
            </div>
            <Link className="button-secondary" href={`/websites/${websiteId}/history/${latest.analysis_id}`}>
              Open report <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Pages" value={asNumber(pageStats.total_pages)} hint={`${asNumber(pageStats.crawled_pages)} successfully crawled`} icon={<FileText className="h-4 w-4" />} />
            <MetricCard label="SEO audit score" value={`${asNumber(seoSummary.seo_health_score)} / 100`} hint="Get Idea audit score, not a Google ranking" tone="green" icon={<BarChart3 className="h-4 w-4" />} />
            <MetricCard label="Internal links" value={asNumber(asObject(findings.internal_links).total_internal_links)} hint={`${asNumber(structure.orphan_pages)} orphan pages`} tone="violet" icon={<Link2 className="h-4 w-4" />} />
            <MetricCard label="Content pages" value={asNumber(contentSummary.total_pages_analyzed)} hint={`${asNumber(contentSummary.thin_pages)} thin · ${asNumber(contentSummary.empty_pages)} empty`} tone="amber" icon={<FileText className="h-4 w-4" />} />
          </section>
          <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
            <section className="card p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-800"><Clock3 className="h-4 w-4 text-blue-600" /> Report context</div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Context label="Version" value={`v${latest.version}`} />
                <Context label="Report status" value={latest.status} />
                <Context label="Total SEO issues" value={asNumber(seoSummary.total_issues).toString()} />
                <Context label="Pages with SEO issues" value={asNumber(seoSummary.pages_with_issues).toString()} />
              </div>
              <p className="mt-4 border-t border-slate-100 pt-4 text-[11px] leading-5 text-slate-400">
                Analysis results are saved as versioned reports. SEO, content, and structure checks use stored crawl records; they do not initiate another crawl.
              </p>
            </section>
            <section className="card p-5">
              <div className="text-sm font-bold text-slate-800">Explore this report</div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <ReportLink href={`/websites/${websiteId}/seo`} title="SEO audit" text="Page-level issues and metadata" />
                <ReportLink href={`/websites/${websiteId}/content`} title="Content analysis" text="Stored text and duplicate checks" />
                <ReportLink href={`/websites/${websiteId}/structure`} title="Site structure" text="Internal paths and page depth" />
                <ReportLink href={`/websites/${websiteId}/history`} title="Analysis history" text="Versions and comparison" />
              </div>
            </section>
          </div>
        </>
      ) : (
        <EmptyState
          title="No analysis report yet"
          description="Start an analysis of saved crawl data, or choose a crawl job first if this website has not been crawled."
          href={`/websites/${websiteId}/history`}
          action="View report history"
        />
      )}
      <JobPanel websiteId={websiteId} />
      {websiteQuery.data && <WebsiteProfileForm website={websiteQuery.data} />}
    </div>
  );
}

function Context({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1 text-sm font-semibold text-slate-700">{value}</div>
    </div>
  );
}

function ReportLink({ href, title, text }: { href: string; title: string; text: string }) {
  return (
    <Link className="rounded-lg border border-slate-100 p-3 transition hover:border-blue-200 hover:bg-blue-50/40" href={href}>
      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">{title}<ArrowRight className="h-3.5 w-3.5 text-blue-500" /></div>
      <div className="mt-1 text-[10px] text-slate-400">{text}</div>
    </Link>
  );
}

