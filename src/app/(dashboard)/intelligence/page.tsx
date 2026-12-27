"use client";

import { useState } from "react";
import { Building2, Database, DollarSign, Layers, Play, RefreshCw, ShieldCheck } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints } from "@/lib/api";

type TabKey = "products" | "companies" | "pricing" | "evidence" | "claims";

export default function ProductIntelligencePage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabKey>("products");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [enrichOffset, setEnrichOffset] = useState(0);
  const [enrichBusy, setEnrichBusy] = useState(false);

  const summaryQuery = useQuery({
    queryKey: ["intelligence-summary"],
    queryFn: endpoints.intelligenceSummary,
  });

  const productsQuery = useQuery({
    queryKey: ["intelligence-products", page, search],
    queryFn: () => endpoints.intelligenceProducts(page, 20, search),
    enabled: tab === "products",
  });

  const companiesQuery = useQuery({
    queryKey: ["intelligence-companies", page, search],
    queryFn: () => endpoints.intelligenceCompanies(page, 20, search),
    enabled: tab === "companies",
  });

  const pricingQuery = useQuery({
    queryKey: ["intelligence-pricing", page],
    queryFn: () => endpoints.intelligencePricingPlans(page, 20),
    enabled: tab === "pricing",
  });

  const evidenceQuery = useQuery({
    queryKey: ["intelligence-evidence", page],
    queryFn: () => endpoints.intelligenceEvidence(page, 20),
    enabled: tab === "evidence",
  });

  const claimsQuery = useQuery({
    queryKey: ["intelligence-claims", page],
    queryFn: () => endpoints.intelligenceClaims(page, 20),
    enabled: tab === "claims",
  });

  async function handleRunBatch() {
    setEnrichBusy(true);
    try {
      const res = await endpoints.intelligenceEnrichBatch({ offset: enrichOffset, limit: 25 });
      setEnrichOffset(res.next_offset ?? 0);
      toast.success(
        `Processed ${res.processed_in_batch} saved sites (+${res.companies_created} companies, +${res.products_created} products, +${res.pricing_plans_created} pricing plans, +${res.evidence_created} evidence).`
      );
      await queryClient.invalidateQueries({ queryKey: ["intelligence-summary"] });
      await queryClient.invalidateQueries({ queryKey: ["intelligence-products"] });
      await queryClient.invalidateQueries({ queryKey: ["intelligence-companies"] });
      await queryClient.invalidateQueries({ queryKey: ["intelligence-pricing"] });
      await queryClient.invalidateQueries({ queryKey: ["intelligence-evidence"] });
      await queryClient.invalidateQueries({ queryKey: ["intelligence-claims"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Enrichment batch failed.");
    } finally {
      setEnrichBusy(false);
    }
  }

  const s = summaryQuery.data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            PHASE 2 / GLOBAL PRODUCT INTELLIGENCE &amp; EVIDENCE CENTER
          </div>
          <h1 className="mt-1 text-[26px] font-bold tracking-tight text-slate-900">
            Product Intelligence &amp; Evidence Database
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Structured companies, products, pricing observations, and prompt-injection-safe evidence extracted from existing saved crawl data (zero recrawling).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={enrichBusy}
            onClick={() => void handleRunBatch()}
            className="button-primary min-h-0 py-2 text-xs"
          >
            {enrichBusy ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            Enrich Next 25 Saved Sites (Offset {enrichOffset})
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Companies", val: s?.companies ?? 0, icon: Building2 },
          { label: "Products", val: s?.products ?? 0, icon: Layers },
          { label: "Pricing Plans", val: s?.pricing_plans ?? 0, icon: DollarSign },
          { label: "Segments", val: s?.customer_segments ?? 0, icon: Database },
          { label: "Evidence Sources", val: s?.evidence_sources ?? 0, icon: ShieldCheck },
          { label: "Research Claims", val: s?.research_claims ?? 0, icon: ShieldCheck },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="card p-4">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-semibold uppercase tracking-wide">{k.label}</span>
                <Icon className="h-4 w-4 text-[#145bff]" />
              </div>
              <div className="mt-2 text-[22px] font-bold text-slate-900">{k.val}</div>
            </div>
          );
        })}
      </div>

      {/* Tabs + Search */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["products", "Products"],
                ["companies", "Companies"],
                ["pricing", "Pricing Plans"],
                ["evidence", "Evidence Sources"],
                ["claims", "Research Claims"],
              ] as [TabKey, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTab(key);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tab === key
                    ? "bg-[#145bff] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {(tab === "products" || tab === "companies") && (
            <input
              type="text"
              className="input w-56 py-1.5 text-xs"
              placeholder={`Search ${tab}…`}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          )}
        </div>

        <div className="table-scroll p-4">
          {tab === "products" && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Monetization</th>
                  <th>Technologies</th>
                  <th>Status / Confidence</th>
                </tr>
              </thead>
              <tbody>
                {productsQuery.isLoading ? (
                  <tr><td colSpan={5} className="text-center text-slate-400">Loading products…</td></tr>
                ) : !productsQuery.data?.items.length ? (
                  <tr><td colSpan={5} className="text-center text-slate-500">No products enriched yet. Click &ldquo;Enrich Next 25 Saved Sites&rdquo; above.</td></tr>
                ) : (
                  productsQuery.data.items.map((p) => (
                    <tr key={p.id}>
                      <td className="font-semibold text-slate-900">
                        <div>{p.name}</div>
                        {p.description && <div className="max-w-md truncate text-[11px] font-normal text-slate-500">{p.description}</div>}
                      </td>
                      <td><span className="badge badge-blue">{p.category || "Unknown"}</span></td>
                      <td><span className="badge badge-green">{p.monetization_model || "Unknown"}</span></td>
                      <td className="text-[12px] text-slate-600">{p.technologies.slice(0, 4).join(", ") || "—"}</td>
                      <td className="text-[12px] text-slate-600">{p.verification_status} ({Math.round(p.confidence * 100)}%)</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {tab === "companies" && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Primary Domain</th>
                  <th>Industry / Category</th>
                  <th>Status / Confidence</th>
                  <th>Provenance</th>
                </tr>
              </thead>
              <tbody>
                {companiesQuery.isLoading ? (
                  <tr><td colSpan={5} className="text-center text-slate-400">Loading companies…</td></tr>
                ) : !companiesQuery.data?.items.length ? (
                  <tr><td colSpan={5} className="text-center text-slate-500">No companies enriched yet.</td></tr>
                ) : (
                  companiesQuery.data.items.map((c) => (
                    <tr key={c.id}>
                      <td className="font-semibold text-slate-900">{c.name}</td>
                      <td className="text-[12px] text-slate-600">{c.primary_domain || "—"}</td>
                      <td><span className="badge badge-blue">{c.category || "Unknown"}</span></td>
                      <td className="text-[12px] text-slate-600">{c.verification_status} ({Math.round(c.confidence * 100)}%)</td>
                      <td className="text-[11px] text-slate-500">{c.source_provenance || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {tab === "pricing" && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Observed Price Text</th>
                  <th>Normalized</th>
                  <th>Cycle</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pricingQuery.isLoading ? (
                  <tr><td colSpan={5} className="text-center text-slate-400">Loading pricing observations…</td></tr>
                ) : !pricingQuery.data?.items.length ? (
                  <tr><td colSpan={5} className="text-center text-slate-500">No explicit pricing observations recorded yet.</td></tr>
                ) : (
                  pricingQuery.data.items.map((pl) => (
                    <tr key={pl.id}>
                      <td className="font-semibold text-slate-900">{pl.product_name}</td>
                      <td className="font-mono text-[12px] text-emerald-700">{pl.price_text}</td>
                      <td className="text-[12px] text-slate-600">{pl.normalized_price !== null ? `${pl.currency || ""} ${pl.normalized_price}` : "Unknown"}</td>
                      <td className="text-[12px] text-slate-600">{pl.billing_cycle || "Unknown"}</td>
                      <td className="text-[12px] text-slate-600">{pl.verification_status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {tab === "evidence" && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Source</th>
                  <th>Type</th>
                  <th>Sanitized Excerpt</th>
                  <th>Safety</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {evidenceQuery.isLoading ? (
                  <tr><td colSpan={5} className="text-center text-slate-400">Loading evidence…</td></tr>
                ) : !evidenceQuery.data?.items.length ? (
                  <tr><td colSpan={5} className="text-center text-slate-500">No evidence sources recorded yet.</td></tr>
                ) : (
                  evidenceQuery.data.items.map((ev) => (
                    <tr key={ev.id}>
                      <td className="font-semibold text-slate-900">{ev.source_name}</td>
                      <td className="text-[12px] text-slate-600">{ev.source_type}</td>
                      <td className="max-w-md truncate text-[12px] text-slate-600">{ev.sanitized_excerpt}</td>
                      <td>
                        <span className={`badge ${ev.contains_untrusted_instructions ? "badge-amber" : "badge-green"}`}>
                          {ev.contains_untrusted_instructions ? "Untrusted Flagged" : "Clean"}
                        </span>
                      </td>
                      <td className="text-[12px] text-slate-600">{ev.verification_status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {tab === "claims" && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Claim</th>
                  <th>Classification</th>
                  <th>Confidence</th>
                  <th>Contradiction</th>
                </tr>
              </thead>
              <tbody>
                {claimsQuery.isLoading ? (
                  <tr><td colSpan={4} className="text-center text-slate-400">Loading claims…</td></tr>
                ) : !claimsQuery.data?.items.length ? (
                  <tr><td colSpan={4} className="text-center text-slate-500">No research claims recorded yet.</td></tr>
                ) : (
                  claimsQuery.data.items.map((cl) => (
                    <tr key={cl.id}>
                      <td className="max-w-lg text-[12.5px] text-slate-800">{cl.claim_text}</td>
                      <td><span className="badge badge-blue">{cl.classification}</span></td>
                      <td className="text-[12px] text-slate-600">{Math.round(cl.confidence * 100)}%</td>
                      <td className="text-[12px] text-slate-500">{cl.contradicting_summary || "None"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
