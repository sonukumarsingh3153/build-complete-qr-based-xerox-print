import Link from "next/link";
import { ArrowRight, Printer } from "lucide-react";
import type { Order, OrderStatus } from "@/lib/queries";
import { ORDER_STATUS } from "@/lib/queries";
import { inr } from "@/lib/pricing";
import { advanceOrder, collectAndSettle } from "@/app/admin/actions";
import { PayBadge, StatusBadge } from "./ui";

function time(ts: string) {
  return new Date(ts.replace(" ", "T") + "Z").toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function QuickAction({ order, compact = false }: { order: Order; compact?: boolean }) {
  if (order.status === "collected" || order.status === "cancelled") {
    return (
      <Link href={`/admin/orders/${order.id}`} className="btn btn-sm btn-ghost">
        Open <ArrowRight size={12} />
      </Link>
    );
  }
  if (order.status === "ready") {
    return (
      <form action={collectAndSettle}>
        <input type="hidden" name="orderId" value={order.id} />
        <button className="btn btn-sm btn-primary">{compact ? "Collect" : "Collected + paid"}</button>
      </form>
    );
  }
  const next = ORDER_STATUS[order.status].next!;
  return (
    <form action={advanceOrder}>
      <input type="hidden" name="orderId" value={order.id} />
      <input type="hidden" name="next" value={next} />
      <button className="btn btn-sm">
        {next === "printing" ? "Start printing" : "Mark ready"}
      </button>
    </form>
  );
}

export function OrdersTable({ orders, showPrinter = true }: { orders: Order[]; showPrinter?: boolean }) {
  if (orders.length === 0) {
    return (
      <div className="px-6 py-12 text-center">
        <p className="text-sm font-medium">Queue is clear.</p>
        <p className="mt-1 text-[13px] text-faint">New QR orders appear here within seconds.</p>
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="data-table">
          <thead>
            <tr>
              <th className="w-12">#</th>
              <th>Customer</th>
              <th>Job</th>
              <th className="text-right">Amount</th>
              <th>Payment</th>
              {showPrinter && <th>Printer</th>}
              <th>Status</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="row-hover">
                <td className="num text-faint">{String(o.queue_no).padStart(2, "0")}</td>
                <td>
                  <Link href={`/admin/orders/${o.id}`} className="block font-medium hover:text-accent">
                    {o.customer_name}
                  </Link>
                  <span className="num text-[11.5px] text-faint">{o.code} · {time(o.created_at)}</span>
                </td>
                <td>
                  <span className="block text-[13px]">{o.service_label}</span>
                  <span className="text-[11.5px] text-faint">
                    {o.mode === "mono" ? "B&W" : "Colour"} · {o.sides === "double" ? "duplex" : "single"} · {o.pages}p × {o.copies}
                  </span>
                </td>
                <td className="num text-right">{inr(o.amount)}</td>
                <td><PayBadge status={o.payment_status} /></td>
                {showPrinter && (
                  <td>
                    <span className="flex items-center gap-1.5 text-[12px] text-muted">
                      <Printer size={12} className="text-faint" />
                      {o.printer_name ?? <span className="text-faint">Unassigned</span>}
                    </span>
                  </td>
                )}
                <td><StatusBadge status={o.status} /></td>
                <td className="text-right"><div className="flex justify-end"><QuickAction order={o} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line-soft md:hidden">
        {orders.map((o) => (
          <li key={o.id} className="px-3.5 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/admin/orders/${o.id}`} className="block truncate text-[13.5px] font-medium">
                  <span className="num mr-1.5 text-faint">{String(o.queue_no).padStart(2, "0")}</span>
                  {o.customer_name}
                </Link>
                <p className="mt-0.5 truncate text-[12px] text-muted">
                  {o.service_label} · {o.mode === "mono" ? "B&W" : "Colour"} · {o.sheets} sh × {o.copies}
                </p>
                <p className="num mt-1 text-[11px] text-faint">{o.code} · {time(o.created_at)}</p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className="num text-[13.5px]">{inr(o.amount)}</span>
                <StatusBadge status={o.status} />
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <PayBadge status={o.payment_status} />
                {showPrinter && o.printer_name && (
                  <span className="badge badge-muted !px-1.5"><Printer size={10} /> {o.printer_name}</span>
                )}
              </div>
              <QuickAction order={o} compact />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function statusLabel(status: OrderStatus) {
  return ORDER_STATUS[status].label;
}
