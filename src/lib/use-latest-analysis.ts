"use client";

import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/lib/api";

export function useLatestAnalysis(websiteId: number) {
  const historyQuery = useQuery({
    queryKey: ["analysis-history", websiteId, 1],
    queryFn: () => endpoints.analysisHistory(websiteId, 1, 1),
  });
  const latest = historyQuery.data?.analyses[0];
  const analysisQuery = useQuery({
    queryKey: ["analysis", websiteId, latest?.analysis_id],
    queryFn: () => endpoints.analysis(websiteId, latest!.analysis_id),
    enabled: latest !== undefined,
  });
  return { historyQuery, latest, analysisQuery };
}
