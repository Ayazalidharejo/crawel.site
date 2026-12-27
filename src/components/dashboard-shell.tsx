"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  BarChart2,
  Bot,
  Database,
  FileText,
  Globe,
  LayoutGrid,
  LogOut,
  Menu,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { API_BASE_URL, ApiError, clearCsrfToken, endpoints } from "@/lib/api";

const workspaceNav = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/websites", label: "Websites", icon: Globe },
  { href: "/saved-data", label: "Saved data", icon: Database },
  { href: "/jobs", label: "Jobs", icon: Activity },
];

const intelligenceNav = [
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/competitors", label: "Competitors", icon: BarChart2 },
  { href: "/auto-discovery", label: "Auto Discovery 24/7", icon: Sparkles },
  { href: "/command-center", label: "Command Center", icon: LayoutGrid },
  { href: "/intelligence", label: "Product & Evidence DB", icon: Database },
  { href: "/opportunities", label: "Opportunity Explorer", icon: BarChart2 },
  { href: "/blueprints", label: "Business Blueprints", icon: FileText },
  { href: "/agent", label: "AI Idea Agent", icon: Bot },
  { href: "/monitoring", label: "System Monitor", icon: ShieldAlert },
];

function getBreadcrumbLabel(pathname: string): string {
  if (pathname === "/dashboard" || pathname === "/") return "Overview";
  if (pathname === "/websites") return "Websites";
  if (pathname === "/websites/new") return "Add website";
  if (pathname.includes("/crawl")) return "New crawl";
  if (pathname === "/saved-data") return "Saved crawl data";
  if (pathname === "/saved-data/new-analysis") return "New analysis";
  if (pathname === "/jobs") return "Background jobs";
  if (pathname === "/reports") return "Reports";
  if (pathname === "/reports/compare") return "Report comparison";
  if (pathname.endsWith("/seo")) return "SEO analysis";
  if (pathname.endsWith("/content")) return "Content analysis";
  if (pathname.endsWith("/structure")) return "Site structure";
  if (pathname.endsWith("/technologies")) return "Technologies";
  if (pathname.endsWith("/features")) return "Detected features";
  if (pathname === "/competitors") return "Competitors";
  if (pathname === "/competitors/compare") return "Competitor comparison";
  if (pathname === "/auto-discovery") return "Auto Discovery 24/7";
  if (pathname === "/command-center") return "Research Command Center";
  if (pathname === "/intelligence") return "Product & Evidence Intelligence";
  if (pathname === "/opportunities") return "Opportunity Explorer";
  if (pathname === "/blueprints") return "Business Blueprints";
  if (pathname === "/agent") return "AI Idea Agent";
  if (pathname === "/monitoring") return "System Monitor";
  return "Overview";
}

function isNavActive(href: string, pathname: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard" || pathname === "/";
  if (href === "/websites") return pathname === "/websites" || pathname.startsWith("/websites/");
  if (href === "/saved-data") return pathname === "/saved-data" || pathname.startsWith("/saved-data/");
  if (href === "/jobs") return pathname === "/jobs" || pathname.startsWith("/jobs/");
  if (href === "/reports") return pathname === "/reports" || pathname.startsWith("/reports/");
  if (href === "/competitors") return pathname === "/competitors" || pathname.startsWith("/competitors/");
  if (href === "/auto-discovery") return pathname === "/auto-discovery";
  if (href === "/agent") return pathname === "/agent";
  if (href === "/monitoring") return pathname === "/monitoring";
  return pathname === href;
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const breadcrumb = getBreadcrumbLabel(pathname);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const userQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: endpoints.me,
    retry: false,
  });

  useEffect(() => {
    if (userQuery.error instanceof ApiError && userQuery.error.status === 401) {
      router.replace("/login");
    }
  }, [router, userQuery.error]);

  async function handleSignOut() {
    try {
      await endpoints.logout();
      clearCsrfToken();
      queryClient.clear();
      router.replace("/login");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out.");
    }
  }

  if (
    userQuery.isLoading ||
    (userQuery.error instanceof ApiError && userQuery.error.status === 401)
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] text-sm text-slate-500">
        Checking your session…
      </div>
    );
  }

  if (userQuery.isError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] p-6">
        <div className="card max-w-md p-6 text-center">
          <div className="text-base font-bold text-slate-900">Could not reach the backend</div>
          <p className="mt-2 text-xs text-slate-500">{userQuery.error.message}</p>
          <p className="mt-1 text-xs text-slate-400">
            Make sure the FastAPI backend is running on{" "}
            <code>{API_BASE_URL}</code>.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => void userQuery.refetch()}
              className="button-primary"
            >
              Retry
            </button>
            <Link href="/login" className="button-secondary">
              Go to Sign in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const email = userQuery.data?.email ?? "user@getidea.app";
  const initial = email.charAt(0).toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/dashboard" className="mb-5 flex items-center gap-2.5 px-1.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#145bff] text-white shadow-sm">
            <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path
                d="M3 6V4.5C3 3.67157 3.67157 3 4.5 3H6M12 3H13.5C14.3284 3 15 3.67157 15 4.5V6M15 12V13.5C15 14.3284 14.3284 15 13.5 15H12M6 15H4.5C3.67157 15 3 14.3284 3 13.5V12"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <circle cx="9" cy="9" r="2" fill="currentColor" />
            </svg>
          </span>
          <span className="text-[16px] font-bold tracking-tight text-slate-900">Get Idea</span>
        </Link>

        <div className="mb-6 flex items-center justify-between rounded-lg border border-slate-200/80 bg-[#f4f7fb] px-3 py-2 text-[12.5px] font-medium text-slate-700">
          <span className="flex items-center gap-2 truncate">
            <Globe className="h-3.5 w-3.5 shrink-0 text-[#145bff]" />
            <span className="truncate">Workspace</span>
          </span>
        </div>

        <div className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-[0.09em] text-slate-400">
          Workspace
        </div>
        <nav className="mb-6 flex flex-col gap-0.5">
          {workspaceNav.map(({ href, label, icon: Icon }) => {
            const active = isNavActive(href, pathname);
            return (
              <Link
                key={href}
                href={href}
                className={`nav-link ${active ? "nav-link-active" : ""}`}
              >
                <Icon className="h-[15px] w-[15px]" strokeWidth={1.9} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-[0.09em] text-slate-400">
          Intelligence
        </div>
        <nav className="flex flex-col gap-0.5">
          {intelligenceNav.map(({ href, label, icon: Icon }) => {
            const active = isNavActive(href, pathname);
            return (
              <Link
                key={href}
                href={href}
                className={`nav-link ${active ? "nav-link-active" : ""}`}
              >
                <Icon className="h-[15px] w-[15px]" strokeWidth={1.9} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-xl border border-slate-200/70 bg-[#f4f7fb] p-3.5">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            Snapshot-based
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
            Reports use saved crawl data.
          </p>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="hidden items-center gap-2 text-[12.5px] text-slate-400 md:flex">
            <Link href="/dashboard" className="hover:text-slate-600">
              Workspace
            </Link>
            <span>/</span>
            <span className="font-semibold text-slate-800">{breadcrumb}</span>
          </div>

          <Link href="/dashboard" className="flex items-center gap-2 md:hidden">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#145bff] text-white">
              <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path
                  d="M3 6V4.5C3 3.67157 3.67157 3 4.5 3H6M12 3H13.5C14.3284 3 15 3.67157 15 4.5V6M15 12V13.5C15 14.3284 14.3284 15 13.5 15H12M6 15H4.5C3.67157 15 3 14.3284 3 13.5V12"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <circle cx="9" cy="9" r="2" fill="currentColor" />
              </svg>
            </span>
            <span className="text-[15px] font-bold tracking-tight text-slate-900">Get Idea</span>
          </Link>

          <div className="hidden items-center gap-3 md:flex">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#e8f0ff] text-[12px] font-bold text-[#145bff]">
              {initial}
            </span>
            <span className="max-w-52 truncate text-[12.5px] font-medium text-slate-700">
              {email}
            </span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="button-quiet px-2.5 py-1.5 text-xs"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {mobileMenuOpen && (
          <div className="border-b border-slate-200 bg-white px-5 py-4 md:hidden">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-slate-400">
              Workspace
            </div>
            <div className="mb-4 flex flex-col gap-1">
              {workspaceNav.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`nav-link ${isNavActive(href, pathname) ? "nav-link-active" : ""}`}
                >
                  <Icon className="h-[15px] w-[15px]" />
                  {label}
                </Link>
              ))}
            </div>
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-slate-400">
              Intelligence
            </div>
            <div className="flex flex-col gap-1">
              {intelligenceNav.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`nav-link ${isNavActive(href, pathname) ? "nav-link-active" : ""}`}
                >
                  <Icon className="h-[15px] w-[15px]" />
                  {label}
                </Link>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="button-secondary mt-4 w-full text-xs"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out ({email})
            </button>
          </div>
        )}

        <main className="page-content">{children}</main>
      </div>

      <nav className="mobile-nav">
        {[...workspaceNav, intelligenceNav[0]].map(({ href, label, icon: Icon }) => {
          const active = isNavActive(href, pathname);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-1 py-1 text-[10px] font-semibold ${
                active ? "text-[#145bff]" : "text-slate-500"
              }`}
            >
              <Icon className="h-[17px] w-[17px]" />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
