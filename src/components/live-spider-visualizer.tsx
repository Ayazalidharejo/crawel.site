"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";

interface LiveSpiderVisualizerProps {
  domain: string;
  progress: number;
  discovered: number;
  processed: number;
  failed: number;
  activeMessage: string;
  recentPages?: string[];
  liveSnippets?: string[];
}

export function LiveSpiderVisualizer({
  domain,
  progress,
  discovered,
  processed,
  failed,
  activeMessage,
  recentPages = [],
}: LiveSpiderVisualizerProps) {
  const pct = Math.max(5, Math.min(100, Math.round(progress)));
  const pageList = recentPages.length > 0 ? recentPages : [`https://${domain}/`];
  const [pageIdx, setPageIdx] = useState(0);
  const [lockedUrl, setLockedUrl] = useState(`https://${domain}/`);

  const [frameSrc, setFrameSrc] = useState<string | null>(null);
  const [wsStatus, setWsStatus] = useState<string>("Connecting to live Chromium browser…");
  const wsRef = useRef<WebSocket | null>(null);

  // Only switch WebSocket when domain changes or auto-cycle every 22s to the next crawled subpage
  useEffect(() => {
    setPageIdx(0);
    setLockedUrl(`https://${domain}/`);
  }, [domain]);

  useEffect(() => {
    if (pageList.length <= 1) return;
    const timer = setInterval(() => {
      setPageIdx((prev) => {
        const next = (prev + 1) % pageList.length;
        setLockedUrl(pageList[next] || `https://${domain}/`);
        return next;
      });
    }, 22000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [domain, pageList.length]);

  const currentUrl = lockedUrl;

  useEffect(() => {
    const apiBase = (
      process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000"
    ).replace(/\/+$/, "");
    const wsBase = apiBase.replace(/^http/, "ws");
    const wsUrl = `${wsBase}/api/v1/ws/live-crawler?url=${encodeURIComponent(currentUrl)}`;

    setFrameSrc(null);
    setWsStatus(`Opening ${currentUrl} in live Chromium…`);

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "frame" && msg.data) {
          setFrameSrc(`data:image/jpeg;base64,${msg.data}`);
          setWsStatus(
            msg.touched
              ? `READING: ${msg.touched}`
              : "LIVE CHROMIUM · REAL DOM SPIDER"
          );
        } else if (msg.type === "status" && msg.message) {
          setWsStatus(msg.message);
        } else if (msg.type === "error" && msg.message) {
          setWsStatus(msg.message);
        }
      } catch {
        // ignore malformed frames
      }
    };

    ws.onerror = () => {
      setWsStatus("Waiting for backend live Chromium WebSocket…");
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [currentUrl]);

  return (
    <div className="space-y-4">
      {/* FULL-WIDTH CINEMATIC LIVE CHROMIUM VIEWPORT WITH REAL DOM SPIDER */}
      <div className="overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#05070a] shadow-[0_12px_40px_rgba(6,182,212,0.14)]">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-[#0b1322] via-[#0e192d] to-[#0b1322] px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-400/90" />
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400/90" />
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400/90" />
            <span className="ml-2 truncate rounded-md border border-white/10 bg-black/40 px-2.5 py-0.5 font-mono text-[11.5px] text-cyan-200">
              {currentUrl}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {pageList.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const next = (pageIdx + 1) % pageList.length;
                  setPageIdx(next);
                  setLockedUrl(pageList[next] || `https://${domain}/`);
                }}
                className="rounded-md border border-cyan-400/30 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 transition hover:bg-cyan-500/30"
              >
                Next Page ({(pageIdx % pageList.length) + 1}/{pageList.length})
              </button>
            )}
            <a
              href={currentUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/20"
            >
              Open Site
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div className="relative flex h-[520px] w-full items-center justify-center overflow-hidden bg-[#05070a]">
          {frameSrc ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={frameSrc}
              alt={`Live Chromium crawl of ${currentUrl}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-2.5 text-center text-xs text-slate-300">
              <Loader2 className="h-7 w-7 animate-spin text-cyan-400" />
              <span>{wsStatus}</span>
            </div>
          )}

          <div className="pointer-events-none absolute right-3.5 bottom-3.5 flex items-center gap-2 rounded-full border border-emerald-400/35 bg-black/80 px-3.5 py-1.5 text-[11px] font-bold text-emerald-300 shadow-lg backdrop-blur-md">
            <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
            {wsStatus}
          </div>
        </div>
      </div>

      {/* SLEEK 3-COLUMN TELEMETRY STRIP BELOW THE LIVE VIEWPORT */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/15 to-[#060d1a] p-4 shadow-sm">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-emerald-300">
            PAGES CRAWLED OK
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-mono text-[28px] font-bold text-emerald-400">{processed}</span>
            <span className="text-[12px] text-slate-400">of {discovered} discovered</span>
          </div>
        </div>

        <div className="rounded-xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/15 to-[#060d1a] p-4 shadow-sm">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-cyan-300">
            LIVE PROGRESS
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-[28px] font-bold text-cyan-300">{pct}%</span>
            <span className="truncate text-[12px] text-slate-400">{activeMessage}</span>
          </div>
        </div>

        <div className="rounded-xl border border-rose-500/30 bg-gradient-to-br from-rose-500/15 to-[#060d1a] p-4 shadow-sm">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-rose-300">
            FAILED / BLOCKED
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-mono text-[28px] font-bold text-rose-400">{failed}</span>
            <span className="text-[12px] text-slate-400">logged in System Monitor</span>
          </div>
        </div>
      </div>
    </div>
  );
}
