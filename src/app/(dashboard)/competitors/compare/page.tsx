"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/lib/api";

function CompetitorCompareInner() {
  const searchParams = useSearchParams();
  const initialId = Number(searchParams.get("websiteId") || 0);
  const [selectedId, setSelectedId] = useState(initialId);

  const websitesQuery = useQuery({
    queryKey: ["websites"],
    queryFn: () => endpoints.websites("limit=50"),
  });

  const websites = websitesQuery.data?.items ?? [];
  const activeSite =
    websites.find((w) => w.id === selectedId) ?? websites[0] ?? null;

  const compareQuery = useQuery({
    queryKey: ["competitors-compare", activeSite?.id],
    enabled: Boolean(activeSite),
    queryFn: () => endpoints.compareCompetitors(activeSite!.id),
    retry: false,
  });

  const data = (compareQuery.data ?? {}) as Record<string, unknown>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            COMPETITORS / SIDE-BY-SIDE
          </div>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">
            Competitor comparison
          </h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Compare supported checks across saved website reports.
          </p>
        </div>

        {websites.length > 0 && (
          <select
            aria-label="Select baseline website"
            className="input w-auto py-2 text-xs"
            value={activeSite?.id ?? ""}
            onChange={(e) => setSelectedId(Number(e.target.value))}
          >
            {websites.map((w) => (
              <option key={w.id} value={w.id}>
                {w.domain}
              </option>
            ))}
          </select>
        )}
      </div>

      {compareQuery.isLoading ? (
        <div className="card p-6 text-sm text-slate-500">Loading comparison…</div>
      ) : compareQuery.isError ? (
        <div className="card p-6 text-sm text-slate-600">
          No competitor comparison available yet. Make sure both your website and at least one
          competitor have completed analyses.
        </div>
      ) : (
        <section className="card overflow-hidden">
          <div className="px-5 py-5">
            <h2 className="text-[16px] font-bold text-slate-900">Comparable metrics</h2>
            <p className="mt-0.5 text-[12.5px] text-slate-500">
              Side-by-side comparison for {activeSite?.domain}.
            </p>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Value / Details</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(data).map(([key, val]) => (
                  <tr key={key}>
                    <td className="font-semibold capitalize text-slate-900">
                      {key.replaceAll("_", " ")}
                    </td>
                    <td className="text-slate-600">
                      {typeof val === "object" && val !== null ? JSON.stringify(val) : String(val ?? "—")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="info-banner">
        <div className="text-[12.5px] font-bold text-[#145bff]">
          Compare the snapshots, not live performance
        </div>
        <p className="mt-1 text-[13px] text-slate-700">
          Different crawl dates and coverage can change what&apos;s measured. These differences
          describe the selected reports only.
        </p>
      </div>
    </div>
  );
}

export default function CompetitorComparisonPage() {
  return (
    <Suspense fallback={<div className="card p-6 text-sm text-slate-500">Loading…</div>}>
      <CompetitorCompareInner />
    </Suspense>
  );
}
