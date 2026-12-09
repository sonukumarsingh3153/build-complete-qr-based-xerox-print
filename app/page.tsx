import Link from "next/link";
import { ArrowRight, Check, FileCheck2, Printer, QrCode, ScanLine, ShieldCheck, Smartphone } from "lucide-react";
import { getShopBySlug, getStats, listOrders, listServices } from "@/lib/queries";
import { inr } from "@/lib/pricing";

export const dynamic = "force-dynamic";

const STEPS = [
  { n: "01", title: "Scan the shop QR", body: "Opens this shop's print page. No app, no login for the customer." },
  { n: "02", title: "Pick a service", body: "ID card, Aadhaar, PAN, voter ID, documents or photos." },
  { n: "03", title: "Upload, we arrange", body: "Auto crop, straighten, front–back and A4 layout before anyone touches a printer." },
  { n: "04", title: "Pay and collect", body: "UPI from the phone or cash at the counter. Live status until pickup." },
];

export default async function Home() {
  const shop = getShopBySlug("sharma-xerox");
  const stats = shop ? getStats(shop.id) : null;
  const services = shop ? listServices(shop.id) : [];
  const recent = shop ? listOrders(shop.id, { limit: 4 }) : [];

  return (
    <main className="min-h-dvh">
      <header className="border-b border-line/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-accent text-ink">
              <ScanLine size={17} strokeWidth={2.4} />
            </span>
            <div className="leading-none">
              <p className="display text-[16px]">PrintDesk</p>
              <p className="mt-1 text-[10.5px] uppercase tracking-[0.15em] text-faint">Queue desk for Xerox shops</p>
            </div>
          </div>
          <nav className="flex items-center gap-2">
            <Link href="/s/sharma-xerox" className="btn btn-sm btn-ghost hidden sm:inline-flex">
              <Smartphone size={13} /> Customer view
            </Link>
            <Link href="/admin/login" className="btn btn-sm btn-primary">Open shop console</Link>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-line/70">
        <div className="hash-grid absolute inset-0 opacity-60" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-5 py-14 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:py-20">
          <div>
            <p className="eyebrow flex items-center gap-2">
              <span className="dot dot-pulse text-accent" /> Live print queue · demo shop
            </p>
            <h1 className="display mt-4 text-[42px] leading-[0.98] sm:text-[58px] lg:text-[64px]">
              Every job accounted for,
              <br />
              from scan to sheet.
            </h1>
            <p className="mt-5 max-w-[52ch] text-[14.5px] leading-relaxed text-muted">
              One console for QR orders, document checks, payment status and printer assignment. Customers scan,
              upload and get an auto-cropped A4 PDF — your counter only prints what is already arranged.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <Link href="/s/sharma-xerox" className="btn btn-primary h-11 px-5">
                Place a test order <ArrowRight size={15} />
              </Link>
              <Link href="/admin/login" className="btn h-11 px-5">Sign in as the shop</Link>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-faint">
              <ShieldCheck size={12} className="text-accent/70" /> Tenant-isolated · every file stays with its shop
            </p>
          </div>

          <div className="card relative overflow-hidden p-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <p className="eyebrow">Sharma Xerox &amp; Digital</p>
                <p className="mt-1 text-[15px] font-medium">Queue live</p>
              </div>
              <span className="badge badge-good"><span className="dot dot-pulse" /> {stats?.activeQueue ?? 0} active</span>
            </div>
            <div className="grid grid-cols-3 divide-x divide-line border-b border-line py-3 text-center">
              <div>
                <p className="num text-[19px]">{stats?.todayOrders ?? 0}</p>
                <p className="text-[10px] uppercase tracking-wider text-faint">Orders today</p>
              </div>
              <div>
                <p className="num text-[19px] text-accent">{inr(stats?.todayRevenue ?? 0)}</p>
                <p className="text-[10px] uppercase tracking-wider text-faint">Collected</p>
              </div>
              <div>
                <p className="num text-[19px]">{stats?.todaySheets ?? 0}</p>
                <p className="text-[10px] uppercase tracking-wider text-faint">Sheets</p>
              </div>
            </div>
            <ul className="divide-y divide-line-soft">
              {recent.map((o) => (
                <li key={o.id} className="flex items-center gap-3 py-2.5">
                  <span className="num w-6 text-[11px] text-faint">{String(o.queue_no).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px]">{o.customer_name}</span>
                    <span className="text-[10.5px] text-faint">{o.service_label} · {o.mode === "mono" ? "B&W" : "Colour"}</span>
                  </span>
                  <span className="num text-[11.5px] text-muted">{inr(o.amount)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center justify-between rounded-md bg-bg/60 px-3 py-2 text-[11px] text-faint">
              <span className="flex items-center gap-1.5"><Printer size={12} /> {stats?.printerOnline ?? 0}/{stats?.printerTotal ?? 0} printers</span>
              <span>{services.length} services live</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="flex items-end justify-between gap-4">
          <h2 className="display max-w-[22ch] text-[28px] sm:text-[34px]">The counter stops being the bottleneck.</h2>
          <p className="hidden max-w-[30ch] text-[12.5px] text-faint sm:block">Four steps, no manual cropping, no paper flipping.</p>
        </div>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.n} className="card p-4">
              <p className="num text-[11px] text-accent">{s.n}</p>
              <p className="mt-2 text-[14px] font-medium">{s.title}</p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-faint">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-line/70 bg-surface/30">
        <div className="mx-auto grid max-w-6xl gap-3 px-5 py-12 md:grid-cols-3">
          {[
            { icon: QrCode, title: "QR ordering", body: "One poster per shop. Orders arrive with name, number and the sheet already built." },
            { icon: FileCheck2, title: "Document handling", body: "Aadhaar, PAN and ID jobs cropped to the card, front and back on one A4." },
            { icon: Printer, title: "Printers in one row", body: "HP, Canon, Epson and Brother queues with payment state beside machine state." },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <article key={f.title} className="card p-5">
                <span className="grid h-9 w-9 place-items-center rounded-md bg-raised text-accent"><Icon size={17} /></span>
                <h3 className="mt-3 text-[15px] font-medium">{f.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{f.body}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-gradient-to-r from-surface to-bg p-6">
          <div>
            <p className="eyebrow">Try it end to end</p>
            <p className="display mt-1.5 text-[24px]">Scan, upload, print — the demo shop is live.</p>
            <p className="mt-1.5 flex items-center gap-2 text-[12px] text-faint">
              <Check size={12} className="text-accent" /> Demo owner admin@printdesk.in · printdesk123
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/s/sharma-xerox" className="btn">Customer ordering</Link>
            <Link href="/admin" className="btn btn-primary">Shop console <ArrowRight size={14} /></Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line/70 px-5 py-6 text-[11px] text-faint">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <span>PrintDesk · print automation for Xerox, DTP and stationery shops</span>
          <span>Built for busy counters · A4 · B&amp;W and colour</span>
        </div>
      </footer>
    </main>
  );
}
