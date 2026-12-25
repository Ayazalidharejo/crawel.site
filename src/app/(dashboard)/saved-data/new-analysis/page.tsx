"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints } from "@/lib/api";

function NewAnalysisForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const initialWebsiteId = Number(searchParams.get("websiteId") || 0);

  const websitesQuery = useQuery({
    queryKey: ["websites"],
    queryFn: () => endpoints.websites("limit=50"),
  });

  const websites = websitesQuery.data?.items ?? [];
  const [selectedWebsiteId, setSelectedWebsiteId] = useState<number>(initialWebsiteId);
  const [submitting, setSubmitting] = useState(false);

  const activeWebsite =
    websites.find((w) => w.id === selectedWebsiteId) ??
    websites.find((w) => w.status === "crawled" || w.status === "analyzed") ??
    websites[0] ??
    null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWebsite) {
      toast.error("No website selected.");
      return;
    }
    setSubmitting(true);
    try {
      await endpoints.createJob(activeWebsite.id, "analysis");
      await queryClient.invalidateQueries({ queryKey: ["all-jobs"] });
      toast.success(`Analysis job queued for ${activeWebsite.domain}.`);
      router.push("/jobs");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start analysis.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
      <form onSubmit={(e) => void handleSubmit(e)} className="card p-6 lg:col-span-2">
        <h2 className="text-[16px] font-bold text-slate-900">Analysis source</h2>
        <p className="mt-0.5 text-[12.5px] text-slate-500">
          Confirm the website and saved crawl before starting the job.
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="analysis-website"
              className="mb-1.5 block text-[12.5px] font-semibold text-slate-800"
            >
              Website
            </label>
            <select
              id="analysis-website"
              className="input"
              value={activeWebsite?.id ?? ""}
              onChange={(e) => setSelectedWebsiteId(Number(e.target.value))}
              disabled={websites.length === 0}
            >
              {websites.length === 0 ? (
                <option value="">No websites available</option>
              ) : (
                websites.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.domain} ({w.status})
                  </option>
                ))
              )}
            </select>
            <p className="mt-1.5 text-[11.5px] text-slate-400">
              Analysis runs on the website&apos;s latest saved crawl snapshot.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-5">
          <button
            type="submit"
            disabled={!activeWebsite || submitting}
            className="button-primary"
          >
            {submitting ? "Starting…" : "Start analysis"}
          </button>
          <Link href="/saved-data" className="button-secondary">
            Cancel
          </Link>
        </div>
      </form>

      <aside className="navy-card p-6">
        <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-blue-300/80">
          GET IDEA / FIELD GUIDE
        </div>
        <h3 className="mt-2.5 text-[18px] font-bold text-white">Saved data only</h3>
        <p className="mt-2 text-[13px] leading-relaxed text-slate-300">
          Analysis checks SEO, content, site structure, technologies, and features in the snapshot.
          A historical report is created when the job completes.
        </p>
      </aside>
    </div>
  );
}

export default function NewAnalysisPage() {
  return (
    <div className="space-y-5">
      <div>
        <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
          SAVED DATA / NEW ANALYSIS
        </div>
        <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">
          Run an analysis
        </h1>
        <p className="mt-1 text-[13.5px] text-slate-500">
          Generate a new report from a saved crawl. This won&apos;t start another crawl.
        </p>
      </div>

      <Suspense fallback={<div className="card p-6 text-sm text-slate-500">Loading…</div>}>
        <NewAnalysisForm />
      </Suspense>
    </div>
  );
}
