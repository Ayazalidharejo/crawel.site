"use client";

import Link from "next/link";

const WORKFLOW_STEPS = [
  { num: "01", title: "Crawl", desc: "Discover public pages" },
  { num: "02", title: "Snapshot", desc: "Save the captured data" },
  { num: "03", title: "Analyze", desc: "Run checks on the snapshot" },
  { num: "04", title: "Report", desc: "Review or compare historical findings" },
];

export function AuthSplitShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Left White Form Column */}
      <div className="flex flex-col bg-white px-8 py-8 sm:px-14 lg:px-16">
        <Link href="/dashboard" className="flex items-center gap-2.5">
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

        <div className="my-auto w-full max-w-[380px] py-12">{children}</div>
      </div>

      {/* Right Dark Navy Marketing Column */}
      <div className="hidden flex-col justify-center bg-[#0b162c] px-12 py-16 text-white lg:flex xl:px-20">
        <div className="max-w-[460px]">
          <span className="inline-block rounded-md border border-blue-400/20 bg-blue-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-blue-300">
            GET IDEA / WEBSITE INTELLIGENCE
          </span>

          <h2 className="mt-6 text-[42px] font-bold leading-[1.12] tracking-tight text-white">
            A clearer view
            <br />
            of any website.
          </h2>

          <p className="mt-4 text-[14.5px] leading-relaxed text-slate-300">
            Crawl a website, save what you find, and turn that snapshot into an audit you can
            compare over time.
          </p>

          <div className="mt-8 overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] divide-y divide-white/10">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.num}
                className="flex items-center justify-between gap-4 px-5 py-3.5 text-[13px]"
              >
                <div className="flex items-center gap-3.5">
                  <span className="font-mono text-[11px] font-semibold text-blue-400">
                    {step.num}
                  </span>
                  <span className="font-semibold text-white">{step.title}</span>
                </div>
                <span className="text-[12.5px] text-slate-400">{step.desc}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 text-[10px] font-bold uppercase tracking-[0.1em] text-blue-300/70">
            POINT-IN-TIME DATA / TRACEABLE REPORTS
          </div>
        </div>
      </div>
    </div>
  );
}
