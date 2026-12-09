import Link from "next/link";
import type { OrderStatus } from "@/lib/queries";
import { ORDER_STATUS } from "@/lib/queries";

const STATUS_CLASS: Record<OrderStatus, string> = {
  queued: "badge-warn",
  printing: "badge-live",
  ready: "badge-good",
  collected: "badge-muted",
  cancelled: "badge-bad",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`badge ${STATUS_CLASS[status] ?? "badge-muted"}`}>
      {status === "printing" && <span className="dot dot-pulse" />}
      {ORDER_STATUS[status]?.label ?? status}
    </span>
  );
}

export function PayBadge({ status }: { status: "paid" | "unpaid" | string }) {
  return (
    <span className={`badge ${status === "paid" ? "badge-good" : "badge-warn"}`}>
      {status === "paid" ? "Paid" : "Unpaid"}
    </span>
  );
}

export function PageHead({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display mt-1 text-[26px] sm:text-[30px]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Kpi({
  label,
  value,
  hint,
  tone = "default",
  href,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "good" | "warn";
  href?: string;
}) {
  const body = (
    <>
      <p className="eyebrow">{label}</p>
      <p className={`stat-value mt-2 ${tone === "good" ? "text-accent" : tone === "warn" ? "text-warn" : ""}`}>{value}</p>
      {hint && <p className="mt-1.5 text-[11.5px] text-faint">{hint}</p>}
    </>
  );
  if (href) {
    return (
      <Link href={href} className="card row-hover block p-4">
        {body}
      </Link>
    );
  }
  return <div className="card p-4">{body}</div>;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <p className="text-sm font-medium">{title}</p>
      <p className="max-w-sm text-[13px] text-faint">{body}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function MiniBars({
  points,
  height = 56,
}: {
  points: { label: string; value: number }[];
  height?: number;
}) {
  const max = Math.max(...points.map((p) => p.value), 1);
  return (
    <div className="flex items-end gap-1.5" style={{ height }}>
      {points.map((p, i) => (
        <div key={i} className="group relative flex flex-1 flex-col items-center justify-end gap-1">
          <span className="pointer-events-none absolute -top-6 hidden whitespace-nowrap rounded border border-line bg-raised px-1.5 py-0.5 text-[10px] text-text group-hover:block">
            {p.value}
          </span>
          <div
            className="w-full rounded-sm bg-accent/25 transition-colors group-hover:bg-accent/60"
            style={{ height: `${Math.max(3, (p.value / max) * 100)}%` }}
          />
          <span className="text-[9px] text-faint">{p.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 className="text-[13px] font-medium">{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}
