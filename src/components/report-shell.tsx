"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/lib/api";

interface ReportShellProps {
  reportId: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const REPORT_TABS = [
  { key: "seo", label: "SEO" },
  { key: "content", label: "Content" },
  { key: "structure", label: "Site structure" },
  { key: "technologies", label: "Technologies" },
  { key: "features", label: "Detected features" },
];

export function ReportShell({ reportId, title, subtitle, children }: ReportShellProps) {
  const pathname = usePathname();
  const websiteId = Number(reportId);

  const websiteQuery = useQuery({
    queryKey: ["website", websiteId],
    enabled: Number.isFinite(websiteId) && websiteId > 0,
    queryFn: () => endpoints.website(websiteId),
  });

  const historyQuery = useQuery({
    queryKey: ["analysis-history", websiteId],
    enabled: Number.isFinite(websiteId) && websiteId > 0,
    queryFn: () => endpoints.analysisHistory(websiteId, 1, 5),
    retry: false,
  });

  const website = websiteQuery.data;
  const latest = historyQuery.data?.analyses?.[0] ?? null;

  return (
    <div className="space-y-5">
      <div>
        <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
          REPORTS / {(website?.domain || "AUDIT").toUpperCase()}
        </div>
        <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-1 text-[13.5px] text-slate-500">{subtitle}</p>
      </div>

      <div className="navy-card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-[12.5px]">
        <div className="font-semibold text-white">
          {latest ? `R-${latest.analysis_id}` : `Site #${reportId}`}{" "}
          <span className="mx-1.5 text-slate-500">/</span>{" "}
          {website?.domain ?? (websiteQuery.isLoading ? "Loading…" : "Unknown website")}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-slate-300">
          <span>
            {latest
              ? `Version v${latest.version} · Captured ${new Date(latest.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
              : `Status: ${website?.status ?? "—"}`}
          </span>
          <span className="rounded-md border border-blue-400/30 bg-blue-500/20 px-2.5 py-0.5 text-[11px] font-medium text-blue-200">
            Historical report
          </span>
        </div>
      </div>

      <div className="card flex flex-wrap items-center gap-1.5 p-2">
        {REPORT_TABS.map((tab) => {
          const href = `/reports/${reportId}/${tab.key}`;
          const active = pathname.endsWith(`/${tab.key}`);
          return (
            <Link
              key={tab.key}
              href={href}
              className={`rounded-lg px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
                active
                  ? "bg-[#eaf1ff] font-semibold text-[#145bff]"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {children}
    </div>
  );
}
