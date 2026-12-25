"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/lib/api";

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function SavedDataPage() {
  const websitesQuery = useQuery({
    queryKey: ["websites"],
    queryFn: () => endpoints.websites("limit=50"),
  });

  const websites = websitesQuery.data?.items ?? [];

  const snapshotsQuery = useQuery({
    queryKey: ["saved-snapshots", websites.map((w) => w.id).join(",")],
    enabled: websites.length > 0,
    queryFn: async () => {
      const results = await Promise.all(
        websites.map(async (w) => {
          try {
            const res = await endpoints.jobs(w.id, 1, 20);
            return res.items
              .filter((j) => (j.job_type === "crawl" || j.job_type === "full") && j.status === "completed")
              .map((j) => ({
                id: `C-${j.id}`,
                jobId: j.id,
                websiteId: w.id,
                website: w.domain,
                capturedAt: j.completed_at || j.created_at,
                pages: j.pages_processed || j.pages_discovered || 0,
              }));
          } catch {
            return [];
          }
        })
      );
      return results
        .flat()
        .sort((a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime());
    },
  });

  const snapshots = snapshotsQuery.data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            WORKSPACE / CRAWL SNAPSHOTS
          </div>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">
            Saved crawl data
          </h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Browse point-in-time snapshots and choose which data to analyze.
          </p>
        </div>

        <Link href="/saved-data/new-analysis" className="button-primary">
          Run analysis
        </Link>
      </div>

      <section className="card overflow-hidden">
        <div className="px-5 py-5">
          <h2 className="text-[16px] font-bold text-slate-900">Crawl snapshots</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            Completed crawls are saved here. In-progress jobs are shown in Background jobs.
          </p>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Snapshot</th>
                <th>Website</th>
                <th>Captured</th>
                <th>Pages</th>
                <th>Analysis</th>
              </tr>
            </thead>
            <tbody>
              {websitesQuery.isLoading || snapshotsQuery.isLoading ? (
                <tr>
                  <td colSpan={5} className="text-center text-slate-400">
                    Loading saved snapshots…
                  </td>
                </tr>
              ) : snapshots.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center text-slate-500">
                    No completed crawl snapshots yet. Start a crawl from{" "}
                    <Link href="/websites" className="font-semibold text-[#145bff] hover:underline">
                      Websites
                    </Link>
                    .
                  </td>
                </tr>
              ) : (
                snapshots.map((snap) => (
                  <tr key={snap.id}>
                    <td className="font-semibold text-slate-900">{snap.id}</td>
                    <td>{snap.website}</td>
                    <td>{formatDateTime(snap.capturedAt)}</td>
                    <td>{snap.pages}</td>
                    <td>
                      <Link
                        href={`/saved-data/new-analysis?websiteId=${snap.websiteId}`}
                        className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-[#145bff]"
                      >
                        Run analysis
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="info-banner">
        <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#145bff]">
          FIXED IN TIME
        </div>
        <p className="mt-1 text-[13px] text-slate-700">
          Starting a new crawl creates another snapshot. Reports generated from older snapshots keep
          their original source data.
        </p>
      </div>
    </div>
  );
}
