import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Clock, Download, MapPin, Phone, Printer, ShieldCheck } from "lucide-react";
import { getOrderByCode, getShopById, listOrderEvents, listOrderFiles } from "@/lib/queries";
import { inr } from "@/lib/pricing";
import AutoRefresh from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Your print order" };

const FLOW = [
  { key: "queued", label: "Received", hint: "Shop has your file" },
  { key: "printing", label: "Printing", hint: "On the printer now" },
  { key: "ready", label: "Ready", hint: "Collect at the counter" },
  { key: "collected", label: "Collected", hint: "All done" },
];

export default async function OrderTrackPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const order = getOrderByCode(code.toUpperCase());
  if (!order) notFound();
  const shop = getShopById(order.shop_id)!;
  const files = listOrderFiles(order.id);
  const events = listOrderEvents(order.id);
  const stepIndex = FLOW.findIndex((s) => s.key === order.status);
  const cancelled = order.status === "cancelled";

  const upiLink = `upi://pay?pa=${encodeURIComponent(shop.upi_id)}&pn=${encodeURIComponent(shop.name)}&am=${order.amount}&cu=INR&tn=${encodeURIComponent(order.code)}`;

  return (
    <main className="min-h-dvh px-4 pb-16 pt-6 sm:px-6">
      <div className="mx-auto max-w-xl">
        <div className="flex items-center justify-between">
          <Link href={`/s/${shop.slug}`} className="text-[12px] text-faint hover:text-text">← {shop.name}</Link>
          <AutoRefresh seconds={12} />
        </div>

        <div className="mt-5 flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Order code</p>
            <h1 className="display mt-1 text-[38px] tracking-tight">{order.code}</h1>
            <p className="mt-1 text-sm text-muted">
              {order.customer_name} · {order.service_label}
            </p>
          </div>
          <div className="text-right">
            <p className="eyebrow">Queue</p>
            <p className="display num mt-1 text-[38px] text-accent">{String(order.queue_no).padStart(2, "0")}</p>
          </div>
        </div>

        {cancelled ? (
          <div className="mt-5 rounded-lg border border-bad/40 bg-bad-dim px-4 py-3 text-sm text-red-200">
            This order was cancelled by the shop. Please speak to the counter.
          </div>
        ) : (
          <ol className="mt-6 grid gap-0">
            {FLOW.map((s, i) => {
              const done = i < stepIndex;
              const current = i === stepIndex;
              return (
                <li key={s.key} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className={`grid h-8 w-8 flex-none place-items-center rounded-full border text-[12px] ${
                        done ? "border-accent bg-accent text-ink" : current ? "border-accent text-accent" : "border-line text-faint"
                      }`}
                    >
                      {done ? <Check size={14} strokeWidth={3} /> : current ? <span className="dot dot-pulse h-2 w-2" /> : i + 1}
                    </span>
                    {i < FLOW.length - 1 && <span className={`w-px flex-1 ${done ? "bg-accent/50" : "bg-line"}`} />}
                  </div>
                  <div className={`pb-5 ${i <= stepIndex ? "" : "opacity-55"}`}>
                    <p className="text-sm font-medium leading-tight">{s.label}</p>
                    <p className="text-[12px] text-faint">{s.hint}</p>
                    {current && (
                      <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] text-accent">
                        <Clock size={11} /> happening now
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <section className="card mt-2 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Your sheet</p>
            <a href={`/api/orders/${order.code}/pdf`} target="_blank" rel="noreferrer" className="btn btn-sm">
              <Download size={13} /> View A4 PDF
            </a>
          </div>
          <div className="mt-3 aspect-[210/297] w-full overflow-hidden rounded-md border border-line bg-white/95">
            {order.pdf_path ? (
              <iframe
                title={`Print-ready sheet for ${order.code}`}
                src={`/api/orders/${order.code}/pdf#toolbar=0&navpanes=0&view=FitH`}
                className="h-full w-full"
              />
            ) : (
              <div className="grid h-full place-items-center text-center text-[12px] text-slate-500">
                Preview is prepared at the shop.
              </div>
            )}
          </div>
          <p className="mt-2 text-[11px] text-faint">
            Auto-cropped, straightened and laid out on A4 by PrintDesk. Print size is 100%.
          </p>
        </section>

        <section className="card mt-3 p-4">
          <dl className="divide-y divide-line-soft text-[13px]">
            <div className="flex justify-between py-2">
              <dt className="text-muted">Service</dt>
              <dd>{order.service_label}</dd>
            </div>
            <div className="flex justify-between py-2">
              <dt className="text-muted">Mode</dt>
              <dd>{order.mode === "mono" ? "Black & white" : "Colour"} · {order.sides === "single" ? "single side" : "double side"}</dd>
            </div>
            <div className="flex justify-between py-2">
              <dt className="text-muted">Pages / sheets</dt>
              <dd className="num">
                {order.pages} {order.pages === 1 ? "page" : "pages"} · {order.sheets}{" "}
                {order.sheets === 1 ? "sheet" : "sheets"} × {order.copies}
              </dd>
            </div>
            <div className="flex justify-between py-2">
              <dt className="text-muted">Files</dt>
              <dd className="max-w-[60%] truncate text-right">{files.map((f) => f.original_name).join(", ") || "—"}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted">Total</dt>
              <dd className="num text-base font-semibold">{inr(order.amount)}</dd>
            </div>
          </dl>

          <div className="mt-3 rounded-md border border-line bg-bg/60 p-3">
            {order.payment_status === "paid" ? (
              <p className="flex items-center gap-2 text-[13px] text-accent">
                <ShieldCheck size={15} /> Payment received · {order.payment_method === "upi" ? "UPI" : "Counter"}
              </p>
            ) : (
              <>
                <p className="text-[13px]">
                  Pay {inr(order.amount)} {order.payment_method === "upi" ? "by UPI" : "at the counter"}.
                </p>
                {order.payment_method === "upi" && (
                  <a href={upiLink} className="btn btn-primary btn-sm mt-2 w-full">
                    Open UPI app · {inr(order.amount)}
                  </a>
                )}
                <p className="mt-1.5 text-[11px] text-faint">
                  {order.payment_method === "upi"
                    ? `Pay from the UPI app, then show this page to the shop. Order ${order.code} is marked paid when the transfer lands.`
                    : `Show code ${order.code} at the counter and pay by cash or counter UPI. It is marked paid at pickup.`}
                </p>
              </>
            )}
          </div>
        </section>

        <section className="card mt-3 flex items-start gap-3 p-4 text-[13px]">
          <MapPin size={15} className="mt-0.5 flex-none text-faint" />
          <div>
            <p>{shop.name}</p>
            <p className="text-faint">{shop.address}</p>
            <a href={`tel:${shop.phone.replace(/\s/g, "")}`} className="mt-1 inline-flex items-center gap-1.5 text-accent">
              <Phone size={12} /> {shop.phone}
            </a>
          </div>
        </section>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-faint">
          <Printer size={12} /> Keep this page open — it updates as the shop prints.
        </p>

        {events.length > 0 && (
          <details className="mt-4 text-[12px] text-faint">
            <summary className="cursor-pointer">Order history ({events.length})</summary>
            <ul className="mt-2 space-y-1">
              {events.map((e) => (
                <li key={e.id} className="flex justify-between gap-3">
                  <span>{e.to_status.replace("payment:", "payment ")} · {e.by_user}</span>
                  <span className="num">{new Date(e.created_at + "Z").toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </main>
  );
}
