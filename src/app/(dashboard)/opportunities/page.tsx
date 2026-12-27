"use client";

import { useState } from "react";
import { BarChart2, Play, RefreshCw, Sparkles } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints } from "@/lib/api";

export default function OpportunityExplorerPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sizeFilter, setSizeFilter] = useState("ALL");
  const [complexityFilter, setComplexityFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const listQuery = useQuery({
    queryKey: ["opportunities", page, search, sizeFilter, complexityFilter],
    queryFn: () =>
      endpoints.opportunitiesList({
        page,
        limit: 20,
        search,
        size: sizeFilter,
        complexity: complexityFilter,
      }),
  });

  const detailQuery = useQuery({
    queryKey: ["opportunity-detail", selectedId],
    queryFn: () => endpoints.opportunityDetail(selectedId!),
    enabled: selectedId !== null,
  });

  async function handleDiscover() {
    setBusy(true);
    try {
      const res = await endpoints.opportunitiesDiscover(25);
      toast.success(
        `Scanned ${res.pain_points_scanned} pain points (+${res.opportunities_created} new, ${res.opportunities_updated} updated).`
      );
      await queryClient.invalidateQueries({ queryKey: ["opportunities"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Opportunity discovery failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleEvaluate(id: number) {
    setBusy(true);
    try {
      await endpoints.opportunityEvaluate(id);
      toast.success("Explainable 100-point evaluation completed.");
      await queryClient.invalidateQueries({ queryKey: ["opportunities"] });
      await queryClient.invalidateQueries({ queryKey: ["opportunity-detail", id] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Evaluation failed.");
    } finally {
      setBusy(false);
    }
  }

  const detail = detailQuery.data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            PHASE 4 / FULL-SPECTRUM OPPORTUNITY ENGINE
          </div>
          <h1 className="mt-1 text-[26px] font-bold tracking-tight text-slate-900">
            Opportunity Explorer &amp; Explainable Scoring
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Evidence-backed opportunities from tiny solo micro-tools to global enterprises — scored fairly with transparent confidence and missing-evidence tracking.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleDiscover()}
          className="button-primary min-h-0 py-2 text-xs"
        >
          {busy ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          Detect Opportunities From Evidence
        </button>
      </div>

      {/* Filters */}
      <div className="card flex flex-wrap items-center gap-2.5 p-4">
        <input
          type="text"
          className="input w-56 py-1.5 text-xs"
          placeholder="Search opportunity or problem…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="Filter by opportunity size"
          className="input w-auto py-1.5 text-xs"
          value={sizeFilter}
          onChange={(e) => {
            setSizeFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="ALL">All Sizes (Full Spectrum)</option>
          <option value="tiny_micro">Tiny / Micro Project</option>
          <option value="small_niche">Small Niche</option>
          <option value="medium">Medium Business</option>
          <option value="large_enterprise">Large / Enterprise</option>
          <option value="unknown">Unknown Size</option>
        </select>
        <select
          aria-label="Filter by complexity"
          className="input w-auto py-1.5 text-xs"
          value={complexityFilter}
          onChange={(e) => {
            setComplexityFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="ALL">All Complexities</option>
          <option value="low">Low Complexity</option>
          <option value="medium">Medium Complexity</option>
          <option value="high">High Complexity</option>
          <option value="unknown">Unknown</option>
        </select>
      </div>

      {/* Opportunities Table */}
      <div className="card overflow-hidden">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Opportunity</th>
                <th>Size</th>
                <th>Industry</th>
                <th>Complexity / Solo</th>
                <th>Score (Evaluated)</th>
                <th>Evidence Confidence</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {listQuery.isLoading ? (
                <tr><td colSpan={7} className="text-center text-slate-400">Loading opportunities…</td></tr>
              ) : !listQuery.data?.items.length ? (
                <tr>
                  <td colSpan={7} className="text-center text-slate-500">
                    No evidence-backed opportunities yet. Collect pain points in Phase 3, then click &ldquo;Detect Opportunities From Evidence&rdquo;.
                  </td>
                </tr>
              ) : (
                listQuery.data.items.map((o) => (
                  <tr key={o.id} className={selectedId === o.id ? "bg-blue-50/50" : ""}>
                    <td className="font-semibold text-slate-900">
                      <div>{o.name}</div>
                      <div className="max-w-md truncate text-[11px] font-normal text-slate-500">{o.business_model}</div>
                    </td>
                    <td><span className="badge badge-blue">{o.opportunity_size}</span></td>
                    <td className="text-[12px] text-slate-600">{o.industry}</td>
                    <td className="text-[12px] text-slate-600">
                      {o.development_complexity} · {o.solo_founder_feasible === true ? "Solo OK" : o.solo_founder_feasible === false ? "Team" : "Unknown"}
                    </td>
                    <td className="font-semibold text-slate-900">
                      {o.latest_score !== null ? `${o.latest_score} / ${o.max_evaluated_score}` : "Not Evaluated"}
                    </td>
                    <td className="text-[12px] text-slate-600">
                      {Math.round(o.confidence * 100)}% ({Math.round(o.evidence_completeness * 100)}% complete)
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleEvaluate(o.id)}
                          disabled={busy}
                          className="button-secondary min-h-0 px-2.5 py-1 text-xs"
                        >
                          <Play className="h-3 w-3" /> Score
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedId(o.id)}
                          className="text-xs font-semibold text-[#145bff] hover:underline"
                        >
                          Inspect
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Opportunity Detail & 8-Criterion Explainable Score Breakdown */}
      {selectedId !== null && detail && (
        <div className="card space-y-4 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#145bff]">
                <BarChart2 className="h-4 w-4" />
                OPPORTUNITY DETAIL &amp; EXPLAINABLE SCORING
              </div>
              <h2 className="mt-1 text-[20px] font-bold text-slate-900">{detail.name}</h2>
              <p className="mt-1 text-[13px] text-slate-600">{detail.problem_statement}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="button-secondary min-h-0 px-3 py-1 text-xs"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-[12.5px]">
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="font-semibold text-slate-900">Proposed Solution</div>
              <div className="mt-1 text-slate-600">{detail.proposed_solution}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="font-semibold text-slate-900">Budget &amp; Effort</div>
              <div className="mt-1 text-slate-600">
                Investment: {detail.initial_investment_range} · Effort: {detail.estimated_effort}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="font-semibold text-slate-900">Revenue Assumptions</div>
              <div className="mt-1 text-slate-600">{detail.revenue_potential_notes}</div>
            </div>
          </div>

          {detail.latest_evaluation && (
            <div className="space-y-2">
              <div className="text-[13px] font-bold text-slate-900">
                Evaluation ({detail.latest_evaluation.algorithm_version}): {detail.latest_evaluation.summary_explanation}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {detail.latest_evaluation.criteria.map((c) => (
                  <div key={c.criterion_key} className="rounded-lg border border-slate-200 p-3 text-[12px]">
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span className="capitalize">{c.criterion_key.replace(/_/g, " ")}</span>
                      <span>{c.is_unknown ? "UNKNOWN" : `${c.score} / ${c.max_score}`}</span>
                    </div>
                    <p className="mt-1 text-[11.5px] text-slate-600">{c.explanation}</p>
                    {c.missing_information && (
                      <p className="mt-1 text-[11px] text-amber-700">Missing: {c.missing_information}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
