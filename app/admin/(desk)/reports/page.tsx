import { requireShop } from "@/lib/auth";
import { dailySeries, effortTotals, listCustomers, modeSplit, paymentTotals } from "@/lib/queries";
import { inr } from "@/lib/pricing";
import { Kpi, PageHead, Panel } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const user = await requireShop();
  const series = dailySeries(user.shop_id, 14);
  const services = effortTotals(user.shop_id);
  const modes = modeSplit(user.shop_id);
  const payments = paymentTotals(user.shop_id);
  const customers = listCustomers(user.shop_id).slice(0, 6);

  const revenue = series.reduce((a, d) => a + d.revenue, 0);
  const orders = series.reduce((a, d) => a + d.orders, 0);
  const sheets = series.reduce((a, d) => a + d.sheets, 0);
  const maxRevenue = Math.max(...series.map((d) => d.revenue), 1);
  const mono = modes.find((m) => m.mode === "mono")?.n ?? 0;
  const colour = modes.find((m) => m.mode === "colour")?.n ?? 0;
  const modeTotal = Math.max(mono + colour, 1);
  const serviceTotal = Math.max(services.reduce((a, s) => a + s.n, 0), 1);

  return (
    <div>
      <PageHead eyebrow="Reports" title="Last 14 days">
        <span className="text-[11.5px] text-faint">Generated {new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
      </PageHead>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Kpi label="Revenue" value={inr(revenue)} hint={`${orders} orders`} tone="good" />
        <Kpi label="Sheets printed" value={String(sheets)} hint={`${(sheets / Math.max(orders, 1)).toFixed(1)} per order`} />
        <Kpi label="Average order" value={inr(orders ? Math.round(revenue / orders) : 0)} hint="Paid + unpaid mix" />
        <Kpi
          label="Colour orders"
          value={`${Math.round((colour / modeTotal) * 100)}%`}
          hint={`${colour} colour · ${mono} B&W`}
        />
      </div>

      <Panel title="Collected per day" className="mt-3" action={<span className="text-[11px] text-faint">₹ · last 14 days</span>}>
        <div className="px-4 pb-4 pt-4">
          <div className="flex h-44 items-end gap-1.5">
            {series.map((d) => (
              <div key={d.day} className="group relative flex flex-1 flex-col items-center justify-end gap-1.5">
                <span className="pointer-events-none absolute -top-7 hidden whitespace-nowrap rounded border border-line bg-raised px-2 py-0.5 text-[10.5px] text-text group-hover:block">
                  {inr(d.revenue)} · {d.orders} orders
                </span>
                <div
                  className={`w-full rounded-t-sm transition-colors ${d.revenue > 0 ? "bg-accent/45 group-hover:bg-accent" : "bg-line"}`}
                  style={{ height: `${Math.max(2, (d.revenue / maxRevenue) * 100)}%` }}
                />
                <span className="num text-[9px] text-faint">
                  {new Date(d.day).toLocaleDateString("en-IN", { day: "numeric" })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Panel>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel title="By service">
          <table className="data-table">
            <thead>
              <tr><th>Service</th><th className="text-right">Orders</th><th className="text-right">Sheets</th><th className="text-right">Value</th></tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.service_key}>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="block text-[13px]">{s.service_label}</span>
                      <span className="num text-[10.5px] text-faint">{Math.round((s.n / serviceTotal) * 100)}%</span>
                    </div>
                    <div className="mt-1.5 h-1 w-full max-w-[160px] overflow-hidden rounded-full bg-raised">
                      <div className="h-full rounded-full bg-accent/60" style={{ width: `${(s.n / serviceTotal) * 100}%` }} />
                    </div>
                  </td>
                  <td className="num text-right">{s.n}</td>
                  <td className="num text-right text-muted">{s.sheets}</td>
                  <td className="num text-right">{inr(s.amount ?? 0)}</td>
                </tr>
              ))}
              {services.length === 0 && <tr><td colSpan={4} className="py-8 text-center text-faint">No orders yet.</td></tr>}
            </tbody>
          </table>
        </Panel>

        <div className="grid content-start gap-3">
          <Panel title="Colour vs B&W">
            <div className="px-4 py-4">
              <div className="flex h-2.5 overflow-hidden rounded-full bg-raised">
                <div className="bg-accent/70" style={{ width: `${(mono / modeTotal) * 100}%` }} />
                <div className="bg-info/60" style={{ width: `${(colour / modeTotal) * 100}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-[11.5px] text-muted">
                <span>B&W · {mono}</span>
                <span>Colour · {colour}</span>
              </div>
            </div>
          </Panel>

          <Panel title="Payments">
            <dl className="grid grid-cols-2 divide-x divide-line-soft px-1 py-3 text-center">
              <div>
                <dt className="eyebrow">UPI settled</dt>
                <dd className="num mt-1 text-[18px]">{inr(payments.upi)}</dd>
              </div>
              <div>
                <dt className="eyebrow">Counter settled</dt>
                <dd className="num mt-1 text-[18px]">{inr(payments.counter)}</dd>
              </div>
            </dl>
            <p className="border-t border-line px-4 py-2.5 text-[11.5px] text-faint">
              Outstanding {inr(payments.unpaid)} — collect before pickup.
            </p>
          </Panel>

          <Panel title="Top customers">
            <ul className="divide-y divide-line-soft">
              {customers.map((c, i) => (
                <li key={`${c.phone}-${c.name}`} className="flex items-center gap-3 px-4 py-2">
                  <span className="num text-[10.5px] text-faint">0{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-[12.5px]">{c.name}</span>
                  <span className="num text-[11.5px] text-faint">{c.orders} orders</span>
                  <span className="num text-[12px]">{inr(c.spend)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
