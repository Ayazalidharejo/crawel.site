"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownUp, Clock3, FileClock } from "lucide-react";
import { useState } from "react";
import { endpoints } from "@/lib/api";
import { asArray, asNumber, asObject, asString, formatDate } from "@/lib/utils";
import { DataTable, EmptyState, ErrorState, JsonList, LoadingState, PageHeader, StatusBadge } from "@/components/ui";

export default function HistoryPage() {
  const { websiteId: rawId } = useParams<{ websiteId: string }>();
  const websiteId = Number(rawId);
  const [fromVersion, setFromVersion] = useState("");
  const [toVersion, setToVersion] = useState("");
  const [comparison, setComparison] = useState<{ from: number; to: number } | null>(null);
  const historyQuery = useQuery({
    queryKey: ["analysis-history", websiteId, 1],
    queryFn: () => endpoints.analysisHistory(websiteId, 1, 100),
  });
  const compareQuery = useQuery({
    queryKey: ["analysis-compare", websiteId, comparison?.from, comparison?.to],
    queryFn: () => endpoints.compareAnalyses(websiteId, comparison!.from, comparison!.to),
    enabled: comparison !== null,
  });

  if (historyQuery.isLoading) return <LoadingState label="Loading analysis history…" />;
  if (historyQuery.isError) return <ErrorState message={historyQuery.error.message} retry={() => void historyQuery.refetch()} />;
  if (!historyQuery.data) return <ErrorState message="The analysis history response did not contain data." retry={() => void historyQuery.refetch()} />;
  const reports = historyQuery.data.analyses;

  return (
    <>
      <PageHeader
        eyebrow="Versioned reports"
        title="Analysis history"
        description="Each completed analysis is stored as a separate version. Compare saved versions without changing either report."
      />
      {reports.length ? (
        <section className="card mb-5 overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
            <FileClock className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-800">Saved analyses</h2>
          </div>
          <DataTable
            rows={reports}
            columns={[
              { key: "version", label: "Version", render: (row) => <Link className="font-bold text-blue-600 hover:underline" href={`/websites/${websiteId}/history/${Number(row.analysis_id)}`}>v{Number(row.version)}</Link> },
              { key: "status", label: "Status", render: (row) => <StatusBadge value={asString(row.status, "unknown")} /> },
              { key: "summary", label: "Summary", render: (row) => <span className="block max-w-[500px] leading-5">{asString(row.summary) || "No summary saved."}</span> },
              { key: "created_at", label: "Created", render: (row) => formatDate(asString(row.created_at)) },
              { key: "completed_at", label: "Completed", render: (row) => formatDate(asString(row.completed_at)) },
            ]}
          />
        </section>
      ) : (
        <div className="mb-5">
          <EmptyState title="No saved analyses" description="Start an analysis job from the website overview to create the first report version." />
        </div>
      )}

      {reports.length > 1 && (
        <section className="card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
            <ArrowDownUp className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-800">Compare versions</h2>
          </div>
          <div className="flex flex-wrap items-end gap-3 p-5">
            <label className="min-w-36 flex-1">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">Previous version</span>
              <select className="input" onChange={(event) => setFromVersion(event.target.value)} value={fromVersion}>
                <option value="">Select a version</option>
                {reports.map((item) => <option key={item.analysis_id} value={item.version}>Version {item.version}</option>)}
              </select>
            </label>
            <label className="min-w-36 flex-1">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">Current version</span>
              <select className="input" onChange={(event) => setToVersion(event.target.value)} value={toVersion}>
                <option value="">Select a version</option>
                {reports.map((item) => <option key={item.analysis_id} value={item.version}>Version {item.version}</option>)}
              </select>
            </label>
            <button
              className="button-primary"
              disabled={!fromVersion || !toVersion || fromVersion === toVersion || compareQuery.isFetching}
              onClick={() => setComparison({ from: Number(fromVersion), to: Number(toVersion) })}
              type="button"
            >
              Compare
            </button>
          </div>
          {compareQuery.isError && <div className="px-5 pb-5"><ErrorState message={compareQuery.error.message} retry={() => void compareQuery.refetch()} /></div>}
          {compareQuery.data && <ComparisonReport report={compareQuery.data} />}
          {compareQuery.isLoading && <div className="px-5 pb-5 text-xs text-slate-400">Loading saved comparison…</div>}
        </section>
      )}
      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-400">
        <Clock3 className="h-3.5 w-3.5" />
        History reports the first 100 versions returned by the API. Comparison is based only on saved report data.
      </p>
    </>
  );
}

function ComparisonReport({ report }: { report: Record<string, unknown> }) {
  const issueChanges = asObject(report.issue_changes);
  const scoreChange = asObject(report.seo_score_change);
  return (
    <div className="border-t border-slate-100">
      <div className="grid gap-3 p-5 sm:grid-cols-3">
        <CompareCard label="Previous" value={`v${asNumber(asObject(report.from_analysis).version)}`} date={formatDate(asString(asObject(report.from_analysis).created_at))} />
        <CompareCard label="Current" value={`v${asNumber(asObject(report.to_analysis).version)}`} date={formatDate(asString(asObject(report.to_analysis).created_at))} />
        <CompareCard label="SEO audit score change" value={scoreChange.delta === null || scoreChange.delta === undefined ? "Unavailable" : `${Number(scoreChange.delta) > 0 ? "+" : ""}${String(scoreChange.delta)}`} date="Get Idea audit score; not search ranking" />
      </div>
      <div className="grid gap-5 p-5 pt-0 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-100">
          <div className="border-b border-slate-100 px-4 py-3 text-xs font-bold text-slate-700">New issues</div>
          <JsonList rows={asArray(issueChanges.newly_introduced)} emptyMessage="No newly introduced issues were reported." />
        </div>
        <div className="rounded-xl border border-slate-100">
          <div className="border-b border-slate-100 px-4 py-3 text-xs font-bold text-slate-700">Resolved issues</div>
          <JsonList rows={asArray(issueChanges.resolved)} emptyMessage="No resolved issues were reported." />
        </div>
      </div>
      <div className="px-5 pb-5">
        <DataTable
          rows={[
            { category: "Technologies", data: report.technology_changes },
            { category: "Features", data: report.feature_changes },
            { category: "Metadata", data: report.changed_metadata },
          ]}
          columns={[
            { key: "category", label: "Comparison area" },
            { key: "data", label: "Changes", render: (row) => <span className="text-xs text-slate-500">{asObject(row.data).available === false ? "Not available in one or both versions" : JSON.stringify(row.data)}</span> },
          ]}
        />
      </div>
    </div>
  );
}

function CompareCard({ label, value, date }: { label: string; value: string; date: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1 text-lg font-bold text-slate-800">{value}</div>
      <div className="mt-1 text-[10px] text-slate-500">{date}</div>
    </div>
  );
}
