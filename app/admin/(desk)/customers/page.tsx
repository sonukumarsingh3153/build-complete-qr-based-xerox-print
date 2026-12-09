import Link from "next/link";
import { Phone } from "lucide-react";
import { requireShop } from "@/lib/auth";
import { listCustomers } from "@/lib/queries";
import { inr } from "@/lib/pricing";
import { Kpi, PageHead, Panel } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireShop();
  const { q = "" } = await searchParams;
  const customers = listCustomers(user.shop_id, q.trim());
  const repeat = customers.filter((c) => c.orders > 1).length;
  const spend = customers.reduce((a, c) => a + c.spend, 0);

  return (
    <div>
      <PageHead eyebrow="Customers" title="Who prints with you">
        <form method="get" className="flex items-center gap-2">
          <input name="q" defaultValue={q} className="input h-9 w-48" placeholder="Name or phone" aria-label="Search customers" />
          <button className="btn btn-sm h-9">Search</button>
        </form>
      </PageHead>

      <div className="grid grid-cols-3 gap-2.5">
        <Kpi label="Customers" value={String(customers.length)} hint="Distinct phone numbers" />
        <Kpi label="Repeat" value={String(repeat)} hint="More than one order" tone="good" />
        <Kpi label="Lifetime value" value={inr(spend)} hint="All completed orders" />
      </div>

      <Panel title="Customer book" className="mt-3">
        <div className="overflow-x-auto">
          <table className="data-table min-w-[640px]">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th className="text-right">Orders</th>
                <th className="text-right">Last 30 days</th>
                <th className="text-right">Spend</th>
                <th>Last visit</th>
              </tr>
            </thead>
            <tbody>
              {customers.length === 0 && (
                <tr><td colSpan={6} className="py-10 text-center text-[13px] text-faint">No customers match that search.</td></tr>
              )}
              {customers.map((c) => (
                <tr key={`${c.phone}-${c.name}`} className="row-hover">
                  <td>
                    <Link href={`/admin/orders?q=${encodeURIComponent(c.phone || c.name)}`} className="font-medium hover:text-accent">
                      {c.name}
                    </Link>
                  </td>
                  <td className="num text-[12.5px] text-muted">
                    {c.phone ? (
                      <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1.5 hover:text-text">
                        <Phone size={11} className="text-faint" /> {c.phone}
                      </a>
                    ) : "—"}
                  </td>
                  <td className="num text-right">{c.orders}</td>
                  <td className="num text-right text-muted">{c.visits_30d}</td>
                  <td className="num text-right">{inr(c.spend)}</td>
                  <td className="num text-[12px] text-faint">
                    {new Date(c.last_order.replace(" ", "T") + "Z").toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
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
