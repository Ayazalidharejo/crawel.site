"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { GitBranch, Link2, Network, TriangleAlert } from "lucide-react";
import { endpoints } from "@/lib/api";
import { asArray, asNumber, asObject } from "@/lib/utils";
import { DataTable, EmptyState, ErrorState, JsonDetails, LoadingState, MetricCard, PageHeader } from "@/components/ui";

export default function StructurePage() {
  const { websiteId: rawId } = useParams<{ websiteId: string }>();
  const websiteId = Number(rawId);
  const structureQuery = useQuery({
    queryKey: ["structure", websiteId],
    queryFn: () => endpoints.structure(websiteId),
  });
  if (structureQuery.isLoading) return <LoadingState label="Mapping saved page relationships…" />;
  if (structureQuery.isError) return <ErrorState message={structureQuery.error.message} retry={() => void structureQuery.refetch()} />;

  const report = asObject(structureQuery.data);
  const summary = asObject(report.summary);
  const pages = asArray(report.pages);
  return (
    <>
      <PageHeader
        eyebrow="Saved link graph"
        title="Website structure"
        description="Explore page depth, stored internal links, orphan pages, and URL-based categories from the latest crawl data."
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Stored pages" value={asNumber(summary.total_pages)} icon={<Network className="h-4 w-4" />} />
        <MetricCard label="Internal links" value={asNumber(summary.total_internal_links)} tone="blue" icon={<Link2 className="h-4 w-4" />} />
        <MetricCard label="Orphan pages" value={asNumber(summary.orphan_pages)} hint={`${asNumber(summary.unreachable_pages)} unreachable from homepage`} tone="amber" icon={<TriangleAlert className="h-4 w-4" />} />
        <MetricCard label="Maximum depth" value={asNumber(summary.maximum_depth)} hint={`Average depth: ${asNumber(summary.average_depth)}`} tone="violet" icon={<GitBranch className="h-4 w-4" />} />
      </div>
      {typeof report.message === "string" && (
        <div className="mb-5 rounded-lg border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">{report.message}</div>
      )}
      {pages.length ? (
        <section className="card mb-5 overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-800">Page graph details</h2>
            <p className="mt-1 text-xs text-slate-500">Parent candidates and depth reflect shortest stored-link paths, not semantic hierarchy.</p>
          </div>
          <DataTable
            rows={pages}
            columns={[
              { key: "url", label: "URL", render: (row) => <span className="block max-w-[340px] break-all">{String(row.url ?? "")}</span> },
              { key: "category", label: "URL category" },
              { key: "depth", label: "Depth" },
              { key: "incoming_links", label: "Incoming" },
              { key: "outgoing_links", label: "Outgoing" },
              { key: "http_status", label: "HTTP" },
              { key: "is_orphan", label: "Orphan", render: (row) => row.is_orphan ? "Yes" : "No" },
            ]}
          />
        </section>
      ) : (
        <EmptyState title="No structure data available" description="Crawl the website to save pages and links for this report." />
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <JsonDetails title="Page categories" value={report.categories} />
        <JsonDetails title="Homepage and link exceptions" value={{ homepage: report.homepage, orphan_page_urls: report.orphan_page_urls, unreachable_page_urls: report.unreachable_page_urls, failed_page_urls: report.failed_page_urls, broken_internal_link_urls: report.broken_internal_link_urls }} />
      </div>
    </>
  );
}
