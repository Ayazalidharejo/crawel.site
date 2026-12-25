"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints } from "@/lib/api";

export default function AddWebsitePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [url, setUrl] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      toast.error("Please enter a website URL.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await endpoints.createWebsite(trimmedUrl);
      if (displayName.trim()) {
        await endpoints.updateWebsite(created.id, { name: displayName.trim() });
      }
      await queryClient.invalidateQueries({ queryKey: ["websites"] });
      toast.success(`${displayName.trim() || created.domain} added to your workspace.`);
      router.push("/websites");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add website.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
          WEBSITES / NEW WEBSITE
        </div>
        <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">
          Add a website
        </h1>
        <p className="mt-1 text-[13.5px] text-slate-500">
          Add a website to this workspace before starting a crawl.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <form onSubmit={(e) => void handleSubmit(e)} className="card p-6 lg:col-span-2">
          <h2 className="text-[16px] font-bold text-slate-900">Website details</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            Enter the public website you want to track.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="website-url"
                className="mb-1.5 block text-[12.5px] font-semibold text-slate-800"
              >
                Website URL
              </label>
              <input
                id="website-url"
                type="url"
                className="input"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                required
              />
              <p className="mt-1.5 text-[11.5px] text-slate-400">
                Use the full URL, including https://.
              </p>
            </div>

            <div>
              <label
                htmlFor="display-name"
                className="mb-1.5 block text-[12.5px] font-semibold text-slate-800"
              >
                Display name · Optional
              </label>
              <input
                id="display-name"
                type="text"
                className="input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Optional display name"
              />
              <p className="mt-1.5 text-[11.5px] text-slate-400">
                This name is only used in your workspace.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-5">
            <button type="submit" disabled={submitting} className="button-primary">
              {submitting ? "Adding…" : "Add website"}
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
          <h3 className="mt-2.5 text-[18px] font-bold text-white">What happens next?</h3>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-300">
            Adding a website does not crawl it or generate a report. Start a crawl from the website
            list when you&apos;re ready.
          </p>
        </aside>
      </div>
    </div>
  );
}
