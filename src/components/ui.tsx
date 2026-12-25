import Link from "next/link";
import { AlertCircle, ArrowRight, LoaderCircle, SearchX } from "lucide-react";
import type { ReactNode } from "react";
import type { JsonObject } from "@/lib/types";
import { asObject, asString, titleCase } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-blue-600">
            {eyebrow}
          </div>
        )}
        <h1 className="text-[26px] font-bold tracking-[-0.035em] text-[#18212f]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  icon,
  tone = "blue",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  tone?: "blue" | "green" | "amber" | "violet";
}) {
  const tones = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-50 text-violet-600",
  };
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="text-[12px] font-semibold text-slate-500">{label}</div>
        {icon && (
          <div className={`rounded-lg p-2 ${tones[tone]}`}>{icon}</div>
        )}
      </div>
      <div className="mt-3 text-[27px] font-bold tracking-tight text-slate-900">
        {value}
      </div>
      {hint && <div className="mt-1 text-[11px] text-slate-400">{hint}</div>}
    </div>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const classes =
    value === "completed" || value === "analyzed" || value === "crawled"
      ? "bg-emerald-50 text-emerald-700"
      : value === "failed" || value === "inactive" || value === "cancelled"
        ? "bg-rose-50 text-rose-700"
        : value === "running" || value === "queued" || value === "crawling"
          ? "bg-amber-50 text-amber-700"
          : "bg-slate-100 text-slate-600";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${classes}`}>
      {titleCase(value || "unknown")}
    </span>
  );
}

export function LoadingState({ label = "Loading data…" }: { label?: string }) {
  return (
    <div className="card flex min-h-44 items-center justify-center gap-3 p-8 text-sm text-slate-500">
      <LoaderCircle className="h-5 w-5 animate-spin text-blue-600" />
      {label}
    </div>
  );
}

export function ErrorState({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="card flex items-start gap-3 border-rose-100 p-5">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-slate-800">
          We couldn’t load this data
        </div>
        <p className="mt-1 break-words text-sm text-slate-500">{message}</p>
        {retry && (
          <button className="button-secondary mt-3" onClick={retry} type="button">
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  href,
  action,
}: {
  title: string;
  description: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="card flex min-h-52 flex-col items-center justify-center px-6 py-10 text-center">
      <div className="mb-3 rounded-full bg-slate-100 p-3 text-slate-500">
        <SearchX className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-bold text-slate-800">{title}</h3>
      <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>
      {href && action && (
        <Link className="button-secondary mt-4" href={href}>
          {action} <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

export function JsonDetails({
  value,
  title = "Response details",
}: {
  value: unknown;
  title?: string;
}) {
  const entries = Object.entries(asObject(value));
  if (!entries.length) return null;
  return (
    <details className="card group">
      <summary className="cursor-pointer list-none px-5 py-4 text-sm font-semibold text-slate-700">
        {title}
        <span className="ml-2 text-xs font-normal text-slate-400">
          Expand raw API fields
        </span>
      </summary>
      <div className="border-t border-slate-100 px-5 py-4">
        <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap break-words text-xs leading-5 text-slate-600">
          {JSON.stringify(value, null, 2)}
        </pre>
      </div>
    </details>
  );
}

export function DataTable({
  rows,
  columns,
  emptyMessage = "No records available.",
}: {
  rows: unknown[];
  columns: { key: string; label: string; render?: (row: JsonObject) => ReactNode }[];
  emptyMessage?: string;
}) {
  if (!rows.length) {
    return <div className="p-6 text-sm text-slate-500">{emptyMessage}</div>;
  }
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((entry, index) => {
            const row = asObject(entry);
            return (
              <tr key={asString(row.url, asString(row.id, String(index)))}>
                {columns.map((column) => (
                  <td key={column.key}>
                    {column.render
                      ? column.render(row)
                      : displayValue(row[column.key])}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function displayValue(value: unknown): ReactNode {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number" || typeof value === "string") return String(value);
  if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
  if (typeof value === "object") {
    const object = asObject(value);
    const description = asString(object.description);
    return description || JSON.stringify(value);
  }
  return String(value);
}

export function JsonList({
  rows,
  emptyMessage,
}: {
  rows: unknown[];
  emptyMessage: string;
}) {
  if (!rows.length) {
    return <p className="px-5 py-4 text-sm text-slate-500">{emptyMessage}</p>;
  }
  return (
    <div className="divide-y divide-slate-100">
      {rows.map((item, index) => {
        const record = asObject(item);
        const title =
          asString(record.issue_code) ||
          asString(record.code) ||
          asString(record.title) ||
          `Finding ${index + 1}`;
        const text =
          asString(record.description) ||
          asString(record.recommendation) ||
          asString(record.message);
        return (
          <div className="px-5 py-4" key={`${title}-${index}`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-800">{titleCase(title)}</span>
              {typeof record.severity === "string" && (
                <StatusBadge value={record.severity} />
              )}
            </div>
            {text && <p className="mt-1 text-sm leading-6 text-slate-500">{text}</p>}
            {(typeof record.url === "string" || typeof record.affected_url === "string") && (
              <p className="mt-2 break-all text-xs text-blue-700">
                {asString(record.url) || asString(record.affected_url)}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
