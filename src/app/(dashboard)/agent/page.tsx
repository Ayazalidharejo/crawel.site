"use client";

import { useState } from "react";
import { Bot, Database, Loader2, Send, ShieldCheck, Trash2, User } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints } from "@/lib/api";

const QUICK_PROMPTS = [
  "Database ki saari sites analyze karo aur mujhe #1 best SaaS/tool idea do jo main bana sakoon",
  "Database ke saare columns check karo aur batao kahan kahan data gaps missing hain",
  "Sab se kam competition (low DA / weak SEO) aur high monetization wali top 5 niches nikalo",
  "Mera budget $0 hai aur main solo developer hoon — mere liye sab se realistic project kya rahega?",
];

export default function AgentPage() {
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const historyQuery = useQuery({
    queryKey: ["agent-history"],
    queryFn: endpoints.agentHistory,
  });

  const history = historyQuery.data?.history ?? [];
  const overnight = historyQuery.data?.overnight;

  async function toggleOvernight() {
    try {
      const next = !overnight?.enabled;
      await endpoints.agentOvernight(next, 6);
      await queryClient.invalidateQueries({ queryKey: ["agent-history"] });
      toast.success(
        next
          ? "Overnight Auto-Briefing ON (har 6 ghante khud detailed report save karega)!"
          : "Overnight Auto-Briefing OFF."
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update overnight mode.");
    }
  }

  async function sendMessage(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;
    setSending(true);
    setInput("");
    try {
      const res = await endpoints.agentChat(clean);
      queryClient.setQueryData(["agent-history"], { history: res.history });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Agent request failed.");
    } finally {
      setSending(false);
    }
  }

  async function handleClear() {
    if (!window.confirm("Clear saved agent conversation history?")) return;
    try {
      await endpoints.agentClear();
      queryClient.setQueryData(["agent-history"], { history: [] });
      toast.success("Agent memory cleared.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not clear history.");
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            INTELLIGENCE / HUMAN-IN-THE-LOOP AI AGENT
          </div>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">
            AI Idea Strategist Agent
          </h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Poora database read karke Roman Urdu me best startup ideas, market gaps, aur missing
            data columns batata hai — sirf aap ke kehne par chalta hai (No Auto-Loop).
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void toggleOvernight()}
            className={
              overnight?.enabled
                ? "button-secondary border-emerald-300 bg-emerald-50 text-emerald-700"
                : "button-primary"
            }
          >
            {overnight?.enabled
              ? "Overnight Auto-Briefing: ON (6h)"
              : "Enable Overnight Auto-Briefing (6h)"}
          </button>
          <button type="button" onClick={() => void handleClear()} className="button-secondary">
            <Trash2 className="h-4 w-4" />
            Clear History
          </button>
        </div>
      </div>

      {/* Guardrails & Tools Banner */}
      <div className="navy-card flex flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/25 text-cyan-300">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <div className="text-[12px] font-bold text-white">
              Active Guardrails: Read-Only DB · Human-in-the-Loop · Roman Urdu · Persistent Memory
            </div>
            <div className="mt-0.5 text-[11.5px] text-slate-300">
              Tools: <code>get_database_overview</code> · <code>get_top_opportunities</code> ·{" "}
              <code>get_data_gaps</code> · <code>search_sites_by_category</code>
            </div>
          </div>
        </div>
        <span className="rounded-full border border-emerald-400/30 bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-300">
          Ready on Your Command
        </span>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={sending}
            onClick={() => void sendMessage(q)}
            className="rounded-lg border border-blue-200 bg-[#eaf1ff] px-3 py-1.5 text-left text-[12px] font-semibold text-[#145bff] transition hover:bg-blue-100 disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Conversation Window */}
      <section className="card flex min-h-[420px] flex-col justify-between overflow-hidden">
        <div className="max-h-[540px] space-y-4 overflow-y-auto p-6">
          {historyQuery.isLoading ? (
            <p className="text-center text-sm text-slate-400">Loading saved agent memory…</p>
          ) : history.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
              <Bot className="mx-auto h-8 w-8 text-[#145bff]" />
              <div className="mt-2 text-[15px] font-bold text-slate-900">
                Agent Ready Hai — Aap Command Dein
              </div>
              <p className="mt-1 text-[13px] text-slate-500">
                Upar kisi quick button par click karein ya neeche apna sawal / instructions likhein.
                Agent poora database read karke Roman Urdu me jawab dega aur memory me save rakhega.
              </p>
            </div>
          ) : (
            history.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "assistant" && (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#145bff] text-white">
                    <Bot className="h-4 w-4" />
                  </span>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#145bff] text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-800"
                  }`}
                >
                  {msg.tools_used && msg.tools_used.length > 0 && (
                    <div className="mb-2 flex flex-wrap items-center gap-1.5">
                      <Database className="h-3 w-3 text-[#145bff]" />
                      {msg.tools_used.map((t) => (
                        <span
                          key={t}
                          className="rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#145bff]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                </div>

                {msg.role === "user" && (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700">
                    <User className="h-4 w-4" />
                  </span>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#145bff]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Agent database read kar raha hai aur analysis bana raha hai…
            </div>
          )}
        </div>

        {/* Human-in-the-Loop Input Box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex items-center gap-2.5 border-t border-slate-200 bg-white p-4"
        >
          <input
            type="text"
            className="input flex-1"
            placeholder="Agent ko instructions dein ya uske sawal ka jawab likhein (Roman Urdu / English)…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
          />
          <button type="submit" disabled={sending || !input.trim()} className="button-primary">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send
          </button>
        </form>
      </section>
    </div>
  );
}
