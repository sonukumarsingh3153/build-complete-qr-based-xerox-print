import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Printer as PrinterIcon, QrCode, Wallet } from "lucide-react";
import { requireShop } from "@/lib/auth";
import {
  dailySeries, effortTotals, getStats, listOrders, listPayments, listPrinters, printerLoad,
} from "@/lib/queries";
import { inr } from "@/lib/pricing";
import { Kpi, MiniBars, PageHead, Panel } from "@/components/admin/ui";
import { OrdersTable } from "@/components/admin/OrdersTable";
import AutoRefresh from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function DeskPage() {
  const user = await requireShop();
  const stats = getStats(user.shop_id);
  const active = listOrders(user.shop_id, { status: "active", limit: 25 });
  const printers = listPrinters(user.shop_id);
  const load = new Map(printerLoad(user.shop_id).map((r) => [r.printer_id, r.n]));
  const series = dailySeries(user.shop_id, 7);
  const services = effortTotals(user.shop_id).slice(0, 5);
  const unpaid = listPayments(user.shop_id, { status: "unpaid" }).slice(0, 4);
  const maxService = Math.max(...services.map((s) => s.n), 1);
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div>
      <PageHead eyebrow="Live print queue" title={`Desk · ${today}`}>
        <AutoRefresh seconds={15} />
        <Link href="/admin/qr" className="btn btn-sm"><QrCode size={13} /> QR poster</Link>
        <Link href="/admin/orders" className="btn btn-sm btn-primary">All orders <ArrowUpRight size={13} /></Link>
      </PageHead>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <Kpi label="Revenue today" value={inr(stats.todayRevenue)} hint={`${stats.todayOrders} orders · ${stats.todaySheets} sheets`} tone="good" />
        <Kpi label="In the queue" value={String(stats.activeQueue)} hint="Queued, printing, ready" href="/admin/queue" />
        <Kpi label="Collected this week" value={inr(stats.weekRevenue)} hint="Paid orders, last 7 days" href="/admin/reports" />
        <Kpi
          label="Unpaid"
          value={inr(stats.unpaidAmount)}
          hint={`${stats.unpaidCount} open ${stats.unpaidCount === 1 ? "bill" : "bills"}`}
          tone={stats.unpaidAmount > 0 ? "warn" : "default"}
          href="/admin/payments"
        />
      </div>

      {(stats.unpaidCount > 0 || stats.printerOnline < stats.printerTotal) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-warn/25 bg-warn/[0.045] px-4 py-3 text-[12.5px]">
          <span className="flex items-center gap-1.5 font-medium text-warn"><AlertTriangle size={14} /> Needs you</span>
          {stats.unpaidCount > 0 && (
            <Link href="/admin/payments" className="flex items-center gap-1.5 text-muted hover:text-text">
              <Wallet size={13} className="text-faint" /> {stats.unpaidCount} unpaid {inr(stats.unpaidAmount)} — settle at counter
            </Link>
          )}
          {stats.printerOnline < stats.printerTotal && (
            <Link href="/admin/printers" className="flex items-center gap-1.5 text-muted hover:text-text">
              <PrinterIcon size={13} className="text-faint" /> {stats.printerTotal - stats.printerOnline} printers offline
            </Link>
          )}
          <span className="ml-auto text-faint">No print agent connected</span>
        </div>
      )}

      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <Panel
          title="Needs action"
          className="xl:col-span-2"
          action={<Link href="/admin/queue" className="text-[11.5px] text-accent hover:underline">Open queue</Link>}
        >
          <OrdersTable orders={active} />
        </Panel>

        <div className="grid content-start gap-3">
          <Panel title="Printer health" action={<Link href="/admin/printers" className="text-[11.5px] text-accent hover:underline">Manage</Link>}>
            <ul className="divide-y divide-line-soft">
              {printers.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span
                    className={`dot ${
                      p.status === "offline" ? "text-bad" : p.status === "printing" ? "text-info dot-pulse" : "text-accent"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px]">{p.name}</p>
                    <p className="truncate text-[11px] text-faint">{p.brand} {p.model} · {p.connection}</p>
                  </div>
                  <span className="num text-[11px] text-faint">{load.get(p.id) ?? 0} jobs</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-4 py-2 text-[10.5px] text-faint">
              Agent heartbeat required for auto-print · Phase 2
            </div>
          </Panel>

          <Panel title="Collected · last 7 days">
            <div className="px-4 pb-4 pt-3">
              <MiniBars points={series.map((d) => ({
                label: new Date(d.day).toLocaleDateString("en-IN", { weekday: "narrow" }),
                value: Math.round(d.revenue),
              }))} />
              <p className="mt-2 text-[11px] text-faint">
                {inr(series.reduce((a, b) => a + b.revenue, 0))} across {series.reduce((a, b) => a + b.orders, 0)} orders
              </p>
            </div>
          </Panel>

          <Panel title="Service mix" action={<Link href="/admin/reports" className="text-[11.5px] text-accent hover:underline">Reports</Link>}>
            <ul className="space-y-2.5 px-4 py-3">
              {services.map((s) => (
                <li key={s.service_key}>
                  <div className="flex justify-between text-[12px]">
                    <span>{s.service_label}</span>
                    <span className="num text-faint">{s.n}</span>
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-raised">
                    <div className="h-full rounded-full bg-accent/70" style={{ width: `${(s.n / maxService) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Waiting on payment" action={<Link href="/admin/payments" className="text-[11.5px] text-accent hover:underline">Ledger</Link>}>
            <ul className="divide-y divide-line-soft">
              {unpaid.length === 0 && <li className="px-4 py-4 text-[12px] text-faint">Nothing outstanding.</li>}
              {unpaid.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-[12px]">
                  <span className="min-w-0">
                    <span className="block truncate">{p.customer_name}</span>
                    <span className="num text-[10.5px] text-faint">{p.code} · {p.method === "upi" ? "UPI" : "Counter"}</span>
                  </span>
                  <span className="num text-warn">{inr(p.amount)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
