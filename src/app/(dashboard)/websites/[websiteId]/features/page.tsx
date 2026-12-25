"use client";

import { useParams } from "next/navigation";
import { useLatestAnalysis } from "@/lib/use-latest-analysis";
import { asArray, asObject } from "@/lib/utils";
import { DataTable, EmptyState, ErrorState, JsonDetails, LoadingState, PageHeader } from "@/components/ui";

export default function FeaturesPage() {
  const { websiteId: rawId } = useParams<{ websiteId: string }>();
  const websiteId = Number(rawId);
  const { historyQuery, latest, analysisQuery } = useLatestAnalysis(websiteId);
  if (historyQuery.isLoading || (latest && analysisQuery.isLoading)) return <LoadingState label="Loading saved feature detections…" />;
  if (historyQuery.isError) return <ErrorState message={historyQuery.error.message} retry={() => void historyQuery.refetch()} />;
  if (analysisQuery.isError) return <ErrorState message={analysisQuery.error.message} retry={() => void analysisQuery.refetch()} />;
  if (!latest || !analysisQuery.data) {
    return <EmptyState title="No feature report" description="Run a consolidated analysis to review the features included in its versioned findings." />;
  }
  const rows = asArray(asObject(analysisQuery.data.findings).features);
  return (
    <>
      <PageHeader eyebrow={`Analysis v${latest.version}`} title="Website features" description="Feature detection details from the latest saved report. Detection is heuristic and does not guarantee that a feature works." />
      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4 text-sm font-bold text-slate-800">{rows.length} detected feature{rows.length === 1 ? "" : "s"}</div>
        {rows.length ? (
          <DataTable rows={rows} columns={[
            { key: "name", label: "Feature" },
            { key: "category", label: "Category" },
            { key: "description", label: "Description" },
            { key: "confidence_level", label: "Evidence strength" },
            { key: "detection_source", label: "Detection source" },
          ]} />
        ) : (
          <div className="p-5"><EmptyState title="No feature detections" description="The latest analysis did not include any saved feature results." /></div>
        )}
      </section>
      <div className="mt-5"><JsonDetails title="Feature evidence details" value={rows} /></div>
    </>
  );
}
