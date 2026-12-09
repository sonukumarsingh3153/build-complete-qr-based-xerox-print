import Link from "next/link";
import { requireShop } from "@/lib/auth";
import { listPayments, paymentTotals } from "@/lib/queries";
import { inr } from "@/lib/pricing";
import { markPaid } from "@/app/admin/actions";
import { Kpi, PageHead, Panel } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/ConfirmButton";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "all", label: "All" },
  { key: "unpaid", label: "Outstanding" },
  { key: "paid", label: "Settled" },
];

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await requireShop();
  const sp = await searchParams;
  const status = sp.status === "paid" || sp.status === "unpaid" ? sp.status : undefined;
  const rows = listPayments(user.shop_id, { status });
  const totals = paymentTotals(user.shop_id);
  const share = (n: number) => (totals.paid > 0 ? Math.round((n / totals.paid) * 100) : 0);

  return (
    <div>
      <PageHead eyebrow="Payment records" title="Money in, money owed">
        <div className="flex gap-1">
          {TABS.map((t) => {
            const active = (sp.status ?? "all") === t.key;
            return (
              <Link key={t.key} href={t.key === "all" ? "/admin/payments" : `/admin/payments?status=${t.key}`}
                className={`btn btn-sm ${active ? "border-accent/50 bg-accent/10" : "btn-ghost"}`}>
                {t.label}
              </Link>
            );
          })}
        </div>
      </PageHead>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Kpi label="Collected" value={inr(totals.paid)} hint="All settled orders" tone="good" />
        <Kpi label="Outstanding" value={inr(totals.unpaid)} hint="Unpaid, not cancelled" tone={totals.unpaid > 0 ? "warn" : "default"} />
        <Kpi label="UPI share" value={`${share(totals.upi)}%`} hint={`${inr(totals.upi)} collected by UPI`} />
        <Kpi label="Counter share" value={`${share(totals.counter)}%`} hint={`${inr(totals.counter)} in cash or counter UPI`} />
      </div>

      <Panel title={`${rows.length} payments`} className="mt-3">
        <div className="overflow-x-auto">
          <table className="data-table min-w-[720px]">
            <thead>
              <tr>
                <th>When</th>
                <th>Order</th>
                <th>Customer</th>
                <th>Method</th>
                <th>Reference</th>
                <th className="text-right">Amount</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={8} className="py-10 text-center text-[13px] text-faint">No payments in this filter.</td></tr>
              )}
              {rows.map((p) => (
                <tr key={p.id} className="row-hover">
                  <td className="num whitespace-nowrap text-[12px] text-muted">
                    {new Date(p.created_at.replace(" ", "T") + "Z").toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </td>
                  <td>
                    <Link href={`/admin/orders/${p.order_id}`} className="num text-[12.5px] text-accent hover:underline">{p.code}</Link>
                    <span className="block text-[11px] text-faint">{p.service_label}</span>
                  </td>
                  <td className="text-[13px]">{p.customer_name}</td>
                  <td className="text-[12.5px] capitalize">{p.method === "upi" ? "UPI" : "Counter"}</td>
                  <td className="text-[11.5px] text-faint">{p.reference || "—"}</td>
                  <td className="num text-right">{inr(p.amount)}</td>
                  <td>
                    <span className={`badge ${p.status === "paid" ? "badge-good" : "badge-warn"}`}>
                      {p.status === "paid" ? "Paid" : "Unpaid"}
                    </span>
                  </td>
                  <td className="text-right">
                    {p.status === "paid" ? (
                      <span className="text-[11px] text-faint">{p.collected_by || "—"}</span>
                    ) : (
                      <form action={markPaid} className="flex justify-end">
                        <input type="hidden" name="orderId" value={p.order_id} />
                        <SubmitButton className="btn btn-sm">Mark paid</SubmitButton>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
