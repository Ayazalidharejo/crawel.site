"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, GitCompare, LoaderCircle, Plus, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { endpoints } from "@/lib/api";
import { asObject, asString, formatDate } from "@/lib/utils";
import { DataTable, EmptyState, ErrorState, JsonDetails, LoadingState, PageHeader, StatusBadge } from "@/components/ui";

const competitorSchema = z.object({
  url: z.string().trim().min(4, "Enter a competitor website URL.").max(2048),
  name: z.string().max(255).optional(),
  description: z.string().optional(),
});

export default function CompetitorsPage() {
  const { websiteId: rawId } = useParams<{ websiteId: string }>();
  const websiteId = Number(rawId);
  const [showComparison, setShowComparison] = useState(false);
  const queryClient = useQueryClient();
  const competitorsQuery = useQuery({
    queryKey: ["competitors", websiteId],
    queryFn: () => endpoints.competitors(websiteId, 1, 100),
  });
  const compareQuery = useQuery({
    queryKey: ["competitor-comparison", websiteId],
    queryFn: () => endpoints.compareCompetitors(websiteId),
    enabled: showComparison,
  });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<z.infer<typeof competitorSchema>>({ resolver: zodResolver(competitorSchema) });

  const add = useMutation({
    mutationFn: (values: z.infer<typeof competitorSchema>) =>
      endpoints.addCompetitor(websiteId, {
        url: values.url,
        ...(values.name?.trim() ? { name: values.name.trim() } : {}),
        ...(values.description?.trim() ? { description: values.description.trim() } : {}),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["competitors", websiteId] });
      reset();
      toast.success("Competitor association saved.");
    },
    onError: (error) => setError("root.server", { message: error instanceof Error ? error.message : "Could not add competitor." }),
  });
  const remove = useMutation({
    mutationFn: (competitorId: number) => endpoints.deleteCompetitor(websiteId, competitorId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["competitors", websiteId] });
      queryClient.removeQueries({ queryKey: ["competitor-comparison", websiteId] });
      toast.success("Competitor association removed.");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not remove competitor."),
  });

  if (competitorsQuery.isLoading) return <LoadingState label="Loading competitor profiles…" />;
  if (competitorsQuery.isError) return <ErrorState message={competitorsQuery.error.message} retry={() => void competitorsQuery.refetch()} />;
  if (!competitorsQuery.data) return <ErrorState message="The competitor response did not contain data." retry={() => void competitorsQuery.refetch()} />;
  const competitors = competitorsQuery.data.items;
  const comparison = asObject(compareQuery.data);

  return (
    <>
      <PageHeader
        eyebrow="Saved profiles"
        title="Competitors"
        description="Associate competitor websites and compare only the data available in saved analyses. Competitor sites are not crawled automatically."
        action={competitors.length > 0 ? (
          <button className="button-secondary" onClick={() => setShowComparison(true)} type="button">
            <GitCompare className="h-4 w-4" /> Compare saved data
          </button>
        ) : undefined}
      />
      <form className="card mb-5 p-5" onSubmit={handleSubmit((values) => add.mutate(values))} noValidate>
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
          <Plus className="h-4 w-4 text-blue-600" /> Add competitor
        </div>
        <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_1.2fr_auto]">
          <label>
            <span className="mb-1.5 block text-[11px] font-semibold text-slate-600">Website URL *</span>
            <input className="input" placeholder="https://competitor.example" {...register("url")} />
            {errors.url && <span className="mt-1 block text-xs text-rose-600">{errors.url.message}</span>}
          </label>
          <label>
            <span className="mb-1.5 block text-[11px] font-semibold text-slate-600">Display name</span>
            <input className="input" placeholder="Optional" {...register("name")} />
          </label>
          <label>
            <span className="mb-1.5 block text-[11px] font-semibold text-slate-600">Description</span>
            <input className="input" placeholder="Optional" {...register("description")} />
          </label>
          <button className="button-primary self-end" disabled={add.isPending} type="submit">
            {add.isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
          </button>
        </div>
        {errors.root?.server && <p role="alert" className="mt-2 text-xs text-rose-600">{errors.root.server.message}</p>}
      </form>

      <section className="card mb-5 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <Users className="h-4 w-4 text-blue-600" />
          <h2 className="text-sm font-bold text-slate-800">Associated competitors</h2>
        </div>
        {competitors.length ? (
          <DataTable
            rows={competitors}
            columns={[
              { key: "domain", label: "Website", render: (row) => <Link className="font-semibold text-blue-600 hover:underline" href={`/websites/${websiteId}/competitors/${Number(row.id)}`}>{asString(row.name) || asString(row.domain)}</Link> },
              { key: "url", label: "URL", render: (row) => <span className="block max-w-[300px] break-all">{asString(row.url)}</span> },
              { key: "status", label: "Status", render: (row) => <StatusBadge value={asString(row.status, "unknown")} /> },
              { key: "associated_at", label: "Associated", render: (row) => formatDate(asString(row.associated_at)) },
              { key: "actions", label: "", render: (row) => (
                <button
                  aria-label={`Remove ${asString(row.domain)} competitor`}
                  className="button-quiet text-rose-600"
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm(`Remove ${asString(row.domain)} from competitors? This only removes the association.`)) {
                      remove.mutate(Number(row.id));
                    }
                  }}
                  type="button"
                >
                  <Trash2 className="h-4 w-4" /> Remove
                </button>
              ) },
            ]}
          />
        ) : (
          <div className="p-5">
            <EmptyState title="No competitors associated" description="Add a competitor URL above. Reports are shown when their saved analysis data is available." />
          </div>
        )}
      </section>

      {showComparison && (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800"><GitCompare className="h-4 w-4 text-blue-600" /> Saved-data comparison</div>
            <button className="button-quiet" onClick={() => setShowComparison(false)} type="button">Close</button>
          </div>
          {compareQuery.isLoading ? (
            <div className="flex items-center gap-2 p-5 text-sm text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" /> Comparing saved reports…</div>
          ) : compareQuery.isError ? (
            <div className="p-5"><ErrorState message={compareQuery.error.message} retry={() => void compareQuery.refetch()} /></div>
          ) : (
            <div className="p-5">
              <p className="mb-4 text-xs leading-5 text-slate-500">{asString(comparison.score_note, "Only saved analysis data is compared. Missing analysis data is reported as unavailable.")}</p>
              <div className="grid gap-4 lg:grid-cols-2">
                <JsonDetails title="Primary website snapshot" value={comparison.primary} />
                <JsonDetails title="Competitor snapshots" value={comparison.competitors} />
                <JsonDetails title="Metric comparisons" value={comparison.comparisons} />
                <JsonDetails title="Comparison findings and limitations" value={{ findings: comparison.findings, data_limitations: comparison.data_limitations }} />
              </div>
              <p className="mt-4 flex items-center gap-1 text-[11px] text-slate-400"><ArrowRight className="h-3 w-3" /> SEO values are Get Idea audit health measures, not search ranking scores.</p>
            </div>
          )}
        </section>
      )}
    </>
  );
}
