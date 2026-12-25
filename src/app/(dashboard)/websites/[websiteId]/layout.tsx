"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BarChart3,
  Code2,
  FileClock,
  FileText,
  GitBranch,
  Globe2,
  Image,
  Users,
} from "lucide-react";
import { endpoints } from "@/lib/api";
import { ErrorState, LoadingState, StatusBadge } from "@/components/ui";

const detailTabs = [
  { slug: "", label: "Overview", icon: Globe2 },
  { slug: "seo", label: "SEO", icon: BarChart3 },
  { slug: "content", label: "Content", icon: FileText },
  { slug: "structure", label: "Structure", icon: GitBranch },
  { slug: "technologies", label: "Technologies", icon: Code2 },
  { slug: "features", label: "Features", icon: Image },
  { slug: "history", label: "History", icon: FileClock },
  { slug: "competitors", label: "Competitors", icon: Users },
];

export default function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams<{ websiteId: string }>();
  const pathname = usePathname();
  const websiteId = Number(params.websiteId);
  const websiteQuery = useQuery({
    queryKey: ["website", websiteId],
    queryFn: () => endpoints.website(websiteId),
    enabled: Number.isSafeInteger(websiteId) && websiteId > 0,
    retry: false,
  });

  if (!Number.isSafeInteger(websiteId) || websiteId < 1) {
    return <ErrorState message="The website ID is invalid." />;
  }
  if (websiteQuery.isLoading) return <LoadingState label="Loading website workspace…" />;
  if (websiteQuery.isError) {
    return <ErrorState message={websiteQuery.error.message} retry={() => void websiteQuery.refetch()} />;
  }
  if (!websiteQuery.data) {
    return <ErrorState message="The website response did not contain data." retry={() => void websiteQuery.refetch()} />;
  }

  const website = websiteQuery.data;
  const basePath = `/websites/${websiteId}`;
  return (
    <>
      <Link className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600" href="/websites">
        <ArrowLeft className="h-3.5 w-3.5" /> All websites
      </Link>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Globe2 className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight text-slate-900">{website.name || website.domain}</h1>
            <a className="mt-1 block truncate text-xs text-blue-600 hover:underline" href={website.url} rel="noreferrer" target="_blank">{website.url}</a>
          </div>
        </div>
        <StatusBadge value={website.status} />
      </div>
      <nav aria-label="Website sections" className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200 pb-px">
        {detailTabs.map(({ slug, label, icon: Icon }) => {
          const href = slug ? `${basePath}/${slug}` : basePath;
          const active = pathname === href || (slug === "history" && pathname.startsWith(`${href}/`));
          return (
            <Link
              className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-semibold transition ${active ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-800"}`}
              href={href}
              key={slug || "overview"}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </Link>
          );
        })}
      </nav>
      {children}
    </>
  );
}
