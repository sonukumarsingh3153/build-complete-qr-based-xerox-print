import Link from "next/link";
import { ArrowRight, Printer } from "lucide-react";
import { requireShop } from "@/lib/auth";
import { listOrders, type Order } from "@/lib/queries";
import { inr } from "@/lib/pricing";
import { advanceOrder, collectAndSettle } from "@/app/admin/actions";
import { PageHead, PayBadge, StatusBadge } from "@/components/admin/ui";
import AutoRefresh from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

const COLUMNS = [
  { key: "queued", title: "Needs action", hint: "Waiting to start" },
  { key: "printing", title: "Printing", hint: "On the machine" },
  { key: "ready", title: "Ready to collect", hint: "Call the customer" },
] as const;

function time(ts: string) {
  return new Date(ts.replace(" ", "T") + "Z").toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function Card({ order }: { order: Order }) {
  return (
    <div className="card p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="eyebrow">Queue {String(order.queue_no).padStart(2, "0")}</p>
          <Link href={`/admin/orders/${order.id}`} className="mt-0.5 block text-[14px] font-medium hover:text-accent">
            {order.customer_name}
          </Link>
        </div>
        <span className="num text-[13px]">{inr(order.amount)}</span>
      </div>

      <p className="mt-2 text-[12.5px] text-muted">{order.service_label}</p>
      <p className="mt-0.5 text-[11.5px] text-faint">
        {order.mode === "mono" ? "B&W" : "Colour"} · {order.sides === "double" ? "duplex" : "single"} · {order.pages}p × {order.copies}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <PayBadge status={order.payment_status} />
        <span className="badge badge-muted"><Printer size={10} /> {order.printer_name ?? "Unassigned"}</span>
        <span className="num text-[10.5px] text-faint">{order.code} · {time(order.created_at)}</span>
      </div>

      <div className="mt-3 flex items-center gap-2">
        {order.status === "ready" ? (
          <form action={collectAndSettle} className="flex-1">
            <input type="hidden" name="orderId" value={order.id} />
            <button className="btn btn-sm btn-primary w-full">Collected + paid</button>
          </form>
        ) : (
          <form action={advanceOrder} className="flex-1">
            <input type="hidden" name="orderId" value={order.id} />
            <input type="hidden" name="next" value={order.status === "queued" ? "printing" : "ready"} />
            <button className="btn btn-sm w-full">{order.status === "queued" ? "Start printing" : "Mark ready"}</button>
          </form>
        )}
        <Link href={`/admin/orders/${order.id}`} className="btn btn-sm btn-ghost h-8 min-h-0 w-8 p-0" aria-label={`Open ${order.code}`}>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

export default async function QueuePage() {
  const user = await requireShop();
  const orders = listOrders(user.shop_id, { status: "active", limit: 100 });
  const sheets = orders.reduce((a, o) => a + o.sheets, 0);
  const value = orders.reduce((a, o) => a + o.amount, 0);

  return (
    <div>
      <PageHead eyebrow="Print queue" title="Jobs on the floor">
        <span className="text-[11.5px] text-faint">{orders.length} jobs · {sheets} sheets · {inr(value)}</span>
        <AutoRefresh seconds={15} />
      </PageHead>

      <div className="grid gap-3 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const list = orders.filter((o) => o.status === col.key);
          return (
            <section key={col.key} className="flex flex-col gap-2">
              <header className="flex items-center justify-between rounded-md border border-line bg-surface/60 px-3 py-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status={col.key} />
                  <span className="num text-[12px] text-faint">{list.length}</span>
                </div>
                <span className="text-[11px] text-faint">{col.hint}</span>
              </header>
              {list.length === 0 ? (
                <p className="rounded-md border border-dashed border-line px-3 py-6 text-center text-[12px] text-faint">
                  Nothing here.
                </p>
              ) : (
                list.map((o) => <Card key={o.id} order={o} />)
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
