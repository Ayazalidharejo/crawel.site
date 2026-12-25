"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints } from "@/lib/api";

export default function StartCrawlPage() {
  const params = useParams<{ websiteId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const numericId = Number(params.websiteId);
  const [submitting, setSubmitting] = useState(false);

  const websiteQuery = useQuery({
    queryKey: ["website", numericId],
    enabled: Number.isFinite(numericId) && numericId > 0,
    queryFn: () => endpoints.website(numericId),
  });

  const website = websiteQuery.data;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!website) return;
    setSubmitting(true);
    try {
      await endpoints.createJob(website.id, "crawl");
      await queryClient.invalidateQueries({ queryKey: ["websites"] });
      await queryClient.invalidateQueries({ queryKey: ["all-jobs"] });
      toast.success(`Crawl started for ${website.domain}.`);
      router.push("/jobs");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start crawl.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
          WEBSITES / {(website?.domain || "CRAWL").toUpperCase()}
        </div>
        <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">
          Start a website crawl
        </h1>
        <p className="mt-1 text-[13.5px] text-slate-500">
          Collect a new snapshot of this website&apos;s public pages and internal links.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <form onSubmit={(e) => void handleSubmit(e)} className="card p-6 lg:col-span-2">
          <h2 className="text-[16px] font-bold text-slate-900">Crawl details</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            Confirm the website and starting URL.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="crawl-website"
                className="mb-1.5 block text-[12.5px] font-semibold text-slate-800"
              >
                Website
              </label>
              <input
                id="crawl-website"
                type="text"
                className="input"
                value={website?.domain ?? (websiteQuery.isLoading ? "Loading…" : "Not found")}
                readOnly
              />
              <p className="mt-1.5 text-[11.5px] text-slate-400">Tracked in your workspace</p>
            </div>

            <div>
              <label
                htmlFor="starting-url"
                className="mb-1.5 block text-[12.5px] font-semibold text-slate-800"
              >
                Starting URL
              </label>
              <input
                id="starting-url"
                type="url"
                className="input"
                value={website?.url ?? ""}
                readOnly
              />
              <p className="mt-1.5 text-[11.5px] text-slate-400">
                The crawler discovers internal links from this starting page.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-5">
            <button
              type="submit"
              disabled={!website || submitting}
              className="button-primary"
            >
              {submitting ? "Starting…" : "Start crawl"}
            </button>
            <Link href="/websites" className="button-secondary">
              Cancel
            </Link>
          </div>
        </form>

        <aside className="navy-card p-6">
          <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-blue-300/80">
            GET IDEA / FIELD GUIDE
          </div>
          <h3 className="mt-2.5 text-[18px] font-bold text-white">A crawl collects data</h3>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-300">
            You can watch progress in Background jobs. When the crawl finishes, its snapshot appears
            in Saved data. No analysis runs automatically.
          </p>
        </aside>
      </div>
    </div>
  );
}
