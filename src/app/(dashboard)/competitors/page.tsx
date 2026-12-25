"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Plus, Trash2 } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints } from "@/lib/api";

export default function CompetitorsPage() {
  const queryClient = useQueryClient();
  const [selectedWebsiteId, setSelectedWebsiteId] = useState<number>(0);
  const [showAdd, setShowAdd] = useState(false);
  const [compUrl, setCompUrl] = useState("");
  const [adding, setAdding] = useState(false);

  const websitesQuery = useQuery({
    queryKey: ["websites"],
    queryFn: () => endpoints.websites("limit=50"),
  });

  const websites = websitesQuery.data?.items ?? [];
  const activeSite =
    websites.find((w) => w.id === selectedWebsiteId) ?? websites[0] ?? null;

  const competitorsQuery = useQuery({
    queryKey: ["competitors", activeSite?.id],
    enabled: Boolean(activeSite),
    queryFn: () => endpoints.competitors(activeSite!.id, 1, 50),
  });

  const competitors = competitorsQuery.data?.items ?? [];

  async function handleAddCompetitor(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSite || !compUrl.trim()) return;
    setAdding(true);
    try {
      await endpoints.addCompetitor(activeSite.id, { url: compUrl.trim() });
      setCompUrl("");
      setShowAdd(false);
      await queryClient.invalidateQueries({ queryKey: ["competitors", activeSite.id] });
      toast.success("Competitor added.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add competitor.");
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(competitorId: number) {
    if (!activeSite) return;
    try {
      await endpoints.deleteCompetitor(activeSite.id, competitorId);
      await queryClient.invalidateQueries({ queryKey: ["competitors", activeSite.id] });
      toast.success("Competitor removed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove competitor.");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            INTELLIGENCE / COMPETITOR SET
          </div>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">Competitors</h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Track comparison websites alongside {activeSite?.domain ?? "your website"}.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {websites.length > 1 && (
            <select
              aria-label="Select website"
              className="input w-auto py-2 text-xs"
              value={activeSite?.id ?? ""}
              onChange={(e) => setSelectedWebsiteId(Number(e.target.value))}
            >
              {websites.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.domain}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setShowAdd((prev) => !prev)}
            disabled={!activeSite}
            className="button-primary"
          >
            <Plus className="h-4 w-4" />
            Add competitor
          </button>
        </div>
      </div>

      {showAdd && activeSite && (
        <form onSubmit={(e) => void handleAddCompetitor(e)} className="card flex flex-wrap items-end gap-3 p-5">
          <div className="min-w-[240px] flex-1">
            <label htmlFor="comp-url" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Competitor URL for {activeSite.domain}
            </label>
            <input
              id="comp-url"
              type="url"
              className="input"
              placeholder="https://competitor.com"
              value={compUrl}
              onChange={(e) => setCompUrl(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={adding} className="button-primary">
            {adding ? "Adding…" : "Save competitor"}
          </button>
          <button type="button" onClick={() => setShowAdd(false)} className="button-secondary">
            Cancel
          </button>
        </form>
      )}

      <section className="card overflow-hidden">
        <div className="px-5 py-5">
          <h2 className="text-[16px] font-bold text-slate-900">Tracked competitors</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            Only competitors with comparable saved reports can be opened in a comparison.
          </p>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Competitor</th>
                <th>Status</th>
                <th>Last analyzed</th>
                <th>Comparison</th>
                <th>Manage</th>
              </tr>
            </thead>
            <tbody>
              {websitesQuery.isLoading || competitorsQuery.isLoading ? (
                <tr>
                  <td colSpan={5} className="text-center text-slate-400">
                    Loading competitors…
                  </td>
                </tr>
              ) : competitors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center text-slate-500">
                    No competitors tracked yet. Click &ldquo;+ Add competitor&rdquo; to add one.
                  </td>
                </tr>
              ) : (
                competitors.map((comp) => {
                  const available = comp.status === "analyzed";
                  return (
                    <tr key={comp.id}>
                      <td className="font-semibold text-slate-900">{comp.domain}</td>
                      <td>{comp.status}</td>
                      <td>
                        {comp.last_analyzed_at
                          ? new Date(comp.last_analyzed_at).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })
                          : "No report yet"}
                      </td>
                      <td>
                        {available ? (
                          <span className="badge badge-green">Available</span>
                        ) : (
                          <span className="badge badge-gray">Unavailable</span>
                        )}
                      </td>
                      <td>
                        <div className="flex items-center gap-3">
                          {available ? (
                            <Link
                              href={`/competitors/compare?websiteId=${activeSite!.id}`}
                              className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-[#145bff]"
                            >
                              Compare
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          ) : (
                            <Link
                              href={`/websites/${comp.id}/crawl`}
                              className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-[#145bff]"
                            >
                              Start crawl
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDelete(comp.id)}
                            aria-label={`Remove ${comp.domain}`}
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="info-banner">
        <div className="text-[13.5px] font-bold text-slate-900">What can be compared?</div>
        <p className="mt-1 text-[13px] text-slate-600">
          Compare reported checks, page-level issue rates, and saved crawl coverage. Different
          crawl sizes or dates can affect the results.
        </p>
      </div>
    </div>
  );
}
