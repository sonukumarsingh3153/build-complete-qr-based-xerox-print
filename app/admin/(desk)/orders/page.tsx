import Link from "next/link";
import { requireShop } from "@/lib/auth";
import { listOrders, type OrderStatus } from "@/lib/queries";
import { inr } from "@/lib/pricing";
import { OrdersTable } from "@/components/admin/OrdersTable";
import { PageHead, Panel } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

const TABS: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "queued", label: "Queued" },
  { key: "printing", label: "Printing" },
  { key: "ready", label: "Ready" },
  { key: "collected", label: "Collected" },
  { key: "cancelled", label: "Cancelled" },
];

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const user = await requireShop();
  const sp = await searchParams;
  const status = TABS.some((t) => t.key === sp.status) && sp.status !== "all" ? (sp.status as OrderStatus | "active") : undefined;
  const q = (sp.q ?? "").trim();
  const orders = listOrders(user.shop_id, { status, q, limit: 200 });
  const total = orders.reduce((a, o) => a + (o.status === "cancelled" ? 0 : o.amount), 0);

  return (
    <div>
      <PageHead eyebrow="Orders" title="Every job, every customer">
        <span className="num text-[11.5px] text-faint">{orders.length} shown · {inr(total)}</span>
        <Link href="/admin/queue" className="btn btn-sm">Queue board</Link>
      </PageHead>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1">
          {TABS.map((t) => {
            const active = (sp.status ?? "all") === t.key;
            const href = t.key === "all" ? "/admin/orders" : `/admin/orders?status=${t.key}`;
            return (
              <Link key={t.key} href={href} className={`btn btn-sm ${active ? "border-accent/50 bg-accent/10 text-text" : "btn-ghost"}`}>
                {t.label}
              </Link>
            );
          })}
        </div>
        <form method="get" className="ml-auto flex items-center gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} className="input h-9 w-52" placeholder="Code, name or phone" aria-label="Search orders" />
          <button className="btn btn-sm h-9">Search</button>
        </form>
      </div>

      <Panel title="Orders" action={<span className="text-[11px] text-faint">Newest first</span>}>
        <OrdersTable orders={orders} />
      </Panel>
    </div>
  );
}
