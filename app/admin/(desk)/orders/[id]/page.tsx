import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, FileText, Printer, StickyNote } from "lucide-react";
import { requireShop } from "@/lib/auth";
import { getOrder, listOrderEvents, listOrderFiles, listPrinters, ORDER_STATUS } from "@/lib/queries";
import { inr } from "@/lib/pricing";
import {
  advanceOrder, cancelOrder, collectAndSettle, markPaid, setOrderPrinter,
} from "@/app/admin/actions";
import { PageHead, Panel, PayBadge, StatusBadge } from "@/components/admin/ui";
import ConfirmButton, { SubmitButton } from "@/components/admin/ConfirmButton";

export const dynamic = "force-dynamic";

export default async function OrderDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireShop();
  const { id } = await params;
  const order = getOrder(user.shop_id, Number(id));
  if (!order) notFound();
  const files = listOrderFiles(order.id);
  const events = listOrderEvents(order.id);
  const printers = listPrinters(user.shop_id);
  const next = ORDER_STATUS[order.status].next;
  const created = new Date(order.created_at.replace(" ", "T") + "Z");

  return (
    <div>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-faint hover:text-text">
        <ArrowLeft size={13} /> Orders
      </Link>

      <PageHead eyebrow={`Order ${order.code} · queue ${String(order.queue_no).padStart(2, "0")}`} title={order.customer_name}>
        <StatusBadge status={order.status} />
        <PayBadge status={order.payment_status} />
      </PageHead>

      <div className="grid gap-3 lg:grid-cols-[1.25fr_1fr]">
        <div className="grid content-start gap-3">
          <Panel
            title="Print-ready sheet"
            action={
              order.pdf_path ? (
                <a href={`/api/admin/orders/${order.id}/pdf`} target="_blank" rel="noreferrer" className="btn btn-sm">
                  <Download size={13} /> PDF
                </a>
              ) : (
                <span className="text-[11px] text-faint">No sheet generated</span>
              )
            }
          >
            <div className="p-3">
              <div className="aspect-[210/297] w-full overflow-hidden rounded-md border border-line bg-white/95">
                {order.pdf_path ? (
                  <iframe
                    title="Print-ready sheet"
                    src={`/api/admin/orders/${order.id}/pdf#toolbar=0&navpanes=0&view=FitH`}
                    className="h-full w-full"
                  />
                ) : (
                  <div className="grid h-full place-items-center p-6 text-center text-[12px] text-slate-500">
                    This order has no source file attached.
                  </div>
                )}
              </div>
            </div>
          </Panel>

          <Panel title={`Source files (${files.length})`}>
            <ul className="divide-y divide-line-soft">
              {files.length === 0 && <li className="px-4 py-4 text-[12px] text-faint">No files.</li>}
              {files.map((f) => (
                <li key={f.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="grid h-7 w-7 place-items-center rounded border border-line bg-raised text-faint">
                    <FileText size={13} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px]">{f.original_name}</p>
                    <p className="text-[10.5px] text-faint">
                      {f.kind === "front" ? "front" : f.kind === "back" ? "back" : "document"} · {(f.size_bytes / 1024).toFixed(0)} KB · {f.mime}
                    </p>
                  </div>
                  <a href={`/api/admin/files/${f.id}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-ghost">Open</a>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="History">
            <ol className="px-4 py-3">
              {events.map((e, i) => (
                <li key={e.id} className="flex gap-3 pb-2.5 last:pb-0">
                  <div className="flex flex-col items-center">
                    <span className={`mt-1 h-1.5 w-1.5 rounded-full ${i === events.length - 1 ? "bg-accent" : "bg-line"}`} />
                    {i < events.length - 1 && <span className="w-px flex-1 bg-line" />}
                  </div>
                  <div className="flex-1 text-[12px]">
                    <span className="capitalize">{e.to_status.replace("payment:", "payment ")}</span>
                    <span className="text-faint"> · {e.by_user}</span>
                  </div>
                  <span className="num text-[10.5px] text-faint">
                    {new Date(e.created_at.replace(" ", "T") + "Z").toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="grid content-start gap-3">
          <Panel title="Job summary">
            <dl className="divide-y divide-line-soft px-4 text-[13px]">
              {[
                ["Service", order.service_label],
                ["Mode", `${order.mode === "mono" ? "Black & white" : "Colour"} · ${order.sides === "double" ? "double side" : "single side"}`],
                ["Pages", `${order.pages} pages · ${order.sheets} sheets × ${order.copies}`],
                ["Amount", inr(order.amount)],
                ["Payment", `${order.payment_method === "upi" ? "UPI" : "Counter"} · ${order.payment_status}`],
                ["Placed", created.toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })],
                ["Phone", order.customer_phone || "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
            {order.notes && (
              <p className="flex gap-2 border-t border-line px-4 py-3 text-[12px] text-muted">
                <StickyNote size={13} className="mt-0.5 flex-none text-faint" /> {order.notes}
              </p>
            )}
          </Panel>

          <Panel title="Move the job">
            <div className="space-y-2.5 p-4">
              {order.status !== "collected" && order.status !== "cancelled" && next && (
                <form action={advanceOrder}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="next" value={next} />
                  <SubmitButton className="btn btn-primary w-full">
                    {next === "printing" ? "Start printing" : next === "ready" ? "Mark ready for pickup" : "Mark collected"}
                  </SubmitButton>
                </form>
              )}
              {order.status === "ready" && (
                <form action={collectAndSettle}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <SubmitButton className="btn w-full">Collected + settle payment</SubmitButton>
                </form>
              )}
              {order.payment_status === "unpaid" && (
                <form action={markPaid} className="flex gap-2">
                  <input type="hidden" name="orderId" value={order.id} />
                  <input name="reference" className="input h-9 flex-1" placeholder="UPI ref / cash note" />
                  <SubmitButton className="btn btn-sm h-9">Mark paid</SubmitButton>
                </form>
              )}
              <form action={setOrderPrinter} className="flex gap-2">
                <input type="hidden" name="orderId" value={order.id} />
                <select name="printerId" defaultValue={order.printer_id ?? ""} className="select h-9 flex-1" aria-label="Printer">
                  <option value="">Unassigned</option>
                  {printers.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} · {p.status}</option>
                  ))}
                </select>
                <SubmitButton className="btn btn-sm h-9">Assign</SubmitButton>
              </form>
              {order.status !== "cancelled" && order.status !== "collected" && (
                <form action={cancelOrder}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <ConfirmButton confirm={`Cancel order ${order.code}? The customer will see it as cancelled.`}>
                    Cancel order
                  </ConfirmButton>
                </form>
              )}
            </div>
          </Panel>

          <Panel title="Print route">
            <div className="flex items-start gap-3 p-4 text-[12px] text-muted">
              <Printer size={14} className="mt-0.5 flex-none text-faint" />
              <p>
                {order.printer_name ? `Assigned to ${order.printer_name}.` : "No printer assigned yet."} Auto-print runs
                through the local print agent on the shop PC — connect it in Phase 2.
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
