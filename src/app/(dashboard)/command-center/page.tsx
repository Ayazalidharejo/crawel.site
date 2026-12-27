"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart2,
  Bot,
  Building2,
  Database,
  FileText,
  Globe,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/lib/api";

export default function ResearchCommandCenterPage() {
  const metricsQuery = useQuery({
    queryKey: ["command-center-metrics"],
    queryFn: endpoints.commandCenterMetrics,
    refetchInterval: 30000,
  });

  const m = metricsQuery.data;

  const cards = [
    { label: "Discovered Websites", val: m?.websites, href: "/auto-discovery", icon: Globe },
    { label: "Crawled Pages", val: m?.crawled_pages, href: "/saved-data", icon: Database },
    { label: "Companies", val: m?.companies, href: "/intelligence", icon: Building2 },
    { label: "Products", val: m?.products, href: "/intelligence", icon: Layers },
    { label: "Pricing Observations", val: m?.pricing_plans, href: "/intelligence", icon: Activity },
    { label: "Customer Pain Points", val: m?.pain_points, href: "/intelligence", icon: Sparkles },
    { label: "Competitor Links", val: m?.competitor_relationships, href: "/competitors", icon: BarChart2 },
    { label: "Demand Signals", val: m?.demand_signals, href: "/intelligence", icon: Activity },
    { label: "Opportunities Detected", val: m?.opportunities_total, href: "/opportunities", icon: BarChart2 },
    { label: "Under Validation", val: m?.opportunities_validating, href: "/opportunities", icon: ShieldCheck },
    { label: "Validated Opportunities", val: m?.opportunities_validated, href: "/opportunities", icon: ShieldCheck },
    { label: "Active Experiments", val: m?.active_experiments, href: "/opportunities", icon: Activity },
    { label: "Generated Blueprints", val: m?.generated_blueprints, href: "/blueprints", icon: FileText },
    { label: "Evidence Sources", val: m?.evidence_sources, href: "/intelligence", icon: ShieldCheck },
    { label: "Research Claims", val: m?.research_claims, href: "/intelligence", icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            PHASE 6 / RESEARCH COMMAND CENTER
          </div>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">
            Global Business Intelligence Command Center
          </h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Live database metrics across discovery, product intelligence, customer pain points, full-spectrum opportunities, validation experiments, and business blueprints.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/opportunities" className="button-primary min-h-0 py-2 text-xs">
            Opportunity Explorer <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link href="/agent" className="button-secondary min-h-0 py-2 text-xs">
            <Bot className="h-3.5 w-3.5" /> AI Research Agent
          </Link>
        </div>
      </div>

      {metricsQuery.isError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-700">
          Could not load live Command Center metrics from the backend.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} href={c.href} className="card p-4 transition hover:border-blue-300">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-semibold uppercase tracking-wide">{c.label}</span>
                <Icon className="h-4 w-4 text-[#145bff]" />
              </div>
              <div className="mt-2 text-[24px] font-bold text-slate-900">
                {metricsQuery.isLoading ? "…" : c.val !== undefined ? c.val.toLocaleString() : "N/A"}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
