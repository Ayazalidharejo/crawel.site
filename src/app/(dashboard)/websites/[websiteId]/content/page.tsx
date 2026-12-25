"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CopyCheck, FileText, MinusCircle } from "lucide-react";
import { endpoints } from "@/lib/api";
import { asArray, asNumber, asObject } from "@/lib/utils";
import { DataTable, EmptyState, ErrorState, JsonDetails, LoadingState, MetricCard, PageHeader } from "@/components/ui";

export default function ContentPage() {
  const { websiteId: rawId } = useParams<{ websiteId: string }>();
  const websiteId = Number(rawId);
  const contentQuery = useQuery({
    queryKey: ["content", websiteId],
    queryFn: () => endpoints.content(websiteId),
  });
  if (contentQuery.isLoading) return <LoadingState label="Analyzing stored page text…" />;
  if (contentQuery.isError) return <ErrorState message={contentQuery.error.message} retry={() => void contentQuery.refetch()} />;

  const report = asObject(contentQuery.data);
  const summary = asObject(report.summary);
  const pages = asArray(report.page_results);
  const duplicates = asArray(report.duplicate_content);
  return (
    <>
      <PageHeader
        eyebrow="Stored page text"
        title="Content analysis"
        description="Reports content signals extracted from saved crawl text. Language and source freshness are unavailable unless the backend reports otherwise."
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Pages analyzed" value={asNumber(summary.total_pages_analyzed)} icon={<FileText className="h-4 w-4" />} />
        <MetricCard label="Thin pages" value={asNumber(summary.thin_pages)} hint="Backend threshold: 300 words" tone="amber" />
        <MetricCard label="Empty pages" value={asNumber(summary.empty_pages)} tone="violet" />
        <MetricCard label="Duplicate content groups" value={asNumber(summary.duplicate_content_groups)} hint={`${asNumber(summary.pages_in_duplicate_groups)} pages affected`} tone="green" icon={<CopyCheck className="h-4 w-4" />} />
      </div>
      <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs leading-5 text-blue-900">
        {typeof report.content_source === "string" ? report.content_source : "This view uses stored crawler-extracted text."}
        {" "}
        {typeof report.freshness_note === "string" ? report.freshness_note : ""}
      </div>
      {pages.length ? (
        <section className="card mb-5 overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-800">Page content signals</h2>
          </div>
          <DataTable
            rows={pages}
            columns={[
              { key: "url", label: "URL", render: (row) => <span className="block max-w-[330px] break-all">{String(row.url ?? "")}</span> },
              { key: "word_count", label: "Words" },
              { key: "content_type", label: "URL category" },
              { key: "is_thin", label: "Thin", render: (row) => row.is_thin ? "Yes" : "No" },
              { key: "duplicate_content", label: "Duplicate", render: (row) => row.duplicate_content ? "Yes" : "No" },
              { key: "frequent_terms", label: "Frequent terms", render: (row) => asArray<{ term?: string }>(row.frequent_terms).map((term) => term.term).filter(Boolean).join(", ") || "—" },
            ]}
          />
        </section>
      ) : (
        <EmptyState title="No saved page text" description="Run a crawl before reviewing content analysis." />
      )}
      <section className="card mb-5 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <CopyCheck className="h-4 w-4 text-blue-600" />
          <h2 className="text-sm font-bold text-slate-800">Duplicate content</h2>
        </div>
        {duplicates.length ? (
          <DataTable rows={duplicates} columns={[
            { key: "count", label: "Pages affected" },
            { key: "affected_urls", label: "Affected URLs", render: (row) => asArray<string>(row.affected_urls).join(", ") },
          ]} />
        ) : (
          <div className="flex items-center gap-2 px-5 py-5 text-sm text-slate-500"><MinusCircle className="h-4 w-4" /> No duplicate content groups were reported.</div>
        )}
      </section>
      <JsonDetails title="Language and freshness availability" value={{ language_detection: report.language_detection, freshness_note: report.freshness_note }} />
    </>
  );
}
