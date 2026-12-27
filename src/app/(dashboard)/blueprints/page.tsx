"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, FileText } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { API_BASE_URL, endpoints } from "@/lib/api";

function extractSafeFilename(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const match = header.match(/filename\*?=(?:UTF-8''|")?([^";\r\n]+)"?/i);
  if (!match?.[1]) return fallback;
  const cleaned = match[1].replace(/[\\/:*?"<>|]+/g, "").trim();
  return cleaned || fallback;
}

export default function BusinessBlueprintsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [exportBusy, setExportBusy] = useState<"markdown" | "json" | null>(null);

  const listQuery = useQuery({
    queryKey: ["blueprints-list"],
    queryFn: () => endpoints.blueprintsList(1, 20),
  });

  const detailQuery = useQuery({
    queryKey: ["blueprint-detail", selectedId],
    queryFn: () => endpoints.blueprintDetail(selectedId!),
    enabled: selectedId !== null,
  });

  async function handleToggleMilestone(bpId: number, msId: number, currentStatus: string) {
    const next = currentStatus === "completed" ? "planned" : "completed";
    try {
      await endpoints.blueprintUpdateMilestone(bpId, msId, next);
      toast.success(`Milestone marked ${next}.`);
      await queryClient.invalidateQueries({ queryKey: ["blueprint-detail", bpId] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update milestone.");
    }
  }

  async function handleExportBlueprint(blueprintId: number, format: "markdown" | "json") {
    setExportBusy(format);
    let objectUrl: string | null = null;
    try {
      const resp = await fetch(
        `${API_BASE_URL}/blueprints/${blueprintId}/export?format=${format}`,
        {
          method: "GET",
          credentials: "include",
        }
      );
      if (resp.status === 401) {
        toast.error("Session expired. Please sign in again.");
        router.push("/login");
        return;
      }
      if (!resp.ok) {
        throw new Error(`Export failed (HTTP ${resp.status}).`);
      }

      const blob = await resp.blob();
      const fallback = `blueprint-${blueprintId}.${format === "json" ? "json" : "md"}`;
      const filename = extractSafeFilename(resp.headers.get("Content-Disposition"), fallback);

      objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success(`Exported ${filename}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not export blueprint.");
    } finally {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
      setExportBusy(null);
    }
  }

  const detail = detailQuery.data;

  return (
    <div className="space-y-5">
      <div>
        <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
          PHASE 6 / EVIDENCE-BACKED EXECUTION PLANNING
        </div>
        <h1 className="mt-1 text-[26px] font-bold tracking-tight text-slate-900">
          Business Blueprints &amp; Execution Roadmaps
        </h1>
        <p className="mt-1 text-[13px] text-slate-500">
          Industry- and size-adaptive blueprints with explicit financial assumptions, version history, roadmap milestones, and Markdown/JSON export.
        </p>
      </div>

      <div className="card overflow-hidden">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Blueprint</th>
                <th>Industry</th>
                <th>Size</th>
                <th>Version</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {listQuery.isLoading ? (
                <tr><td colSpan={6} className="text-center text-slate-400">Loading blueprints…</td></tr>
              ) : !listQuery.data?.items.length ? (
                <tr>
                  <td colSpan={6} className="text-center text-slate-500">
                    No business blueprints generated yet. Generate one from an evaluated opportunity via the API or Opportunity Explorer.
                  </td>
                </tr>
              ) : (
                listQuery.data.items.map((b) => (
                  <tr key={b.id} className={selectedId === b.id ? "bg-blue-50/50" : ""}>
                    <td className="font-semibold text-slate-900">{b.title}</td>
                    <td className="text-[12px] text-slate-600">{b.industry}</td>
                    <td><span className="badge badge-blue">{b.opportunity_size}</span></td>
                    <td className="text-[12px] text-slate-600">v{b.version}</td>
                    <td><span className="badge badge-green">{b.status}</span></td>
                    <td>
                      <button
                        type="button"
                        onClick={() => setSelectedId(b.id)}
                        className="text-xs font-semibold text-[#145bff] hover:underline"
                      >
                        Open Blueprint
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedId !== null && detail && (
        <div className="card space-y-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#145bff]">
                <FileText className="h-4 w-4" />
                BLUEPRINT v{detail.version} · {detail.status.toUpperCase()}
              </div>
              <h2 className="mt-1 text-[20px] font-bold text-slate-900">{detail.title}</h2>
              <p className="mt-1 text-[13px] text-slate-600">{detail.executive_summary}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={exportBusy !== null}
                onClick={() => void handleExportBlueprint(detail.id, "markdown")}
                className="button-secondary min-h-0 px-3 py-1.5 text-xs disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />{" "}
                {exportBusy === "markdown" ? "Exporting…" : "Markdown"}
              </button>
              <button
                type="button"
                disabled={exportBusy !== null}
                onClick={() => void handleExportBlueprint(detail.id, "json")}
                className="button-secondary min-h-0 px-3 py-1.5 text-xs disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />{" "}
                {exportBusy === "json" ? "Exporting…" : "JSON"}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-[14px] font-bold text-slate-900">Execution Roadmap Milestones</h3>
            <div className="space-y-2">
              {detail.milestones.map((ms) => (
                <div
                  key={ms.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-[12.5px]"
                >
                  <div>
                    <span className="badge badge-blue mr-2">{ms.horizon}</span>
                    <span className="font-semibold text-slate-900">{ms.task}</span>
                    <div className="mt-1 text-[11.5px] text-slate-500">
                      Success: {ms.success_criteria} · Effort: {ms.estimated_effort}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleMilestone(detail.id, ms.id, ms.status)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      ms.status === "completed"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {ms.status}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
