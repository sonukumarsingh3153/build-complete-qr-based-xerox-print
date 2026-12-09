import Link from "next/link";
import { ExternalLink, LogOut, ScanLine, Store } from "lucide-react";
import { requireShop } from "@/lib/auth";
import { getShopById, getStats } from "@/lib/queries";
import Nav, { CreditLine } from "@/components/admin/Nav";
import AutoRefresh from "@/components/AutoRefresh";
import { signOut } from "../actions";

export const dynamic = "force-dynamic";

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const user = await requireShop();
  const shop = getShopById(user.shop_id);
  const stats = getStats(user.shop_id);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-[#0b1114]/70 px-3 py-4 lg:flex">
        <div className="flex items-center gap-2.5 px-2">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-accent text-ink">
            <ScanLine size={17} strokeWidth={2.4} />
          </span>
          <div className="min-w-0">
            <p className="display text-[15px] leading-none">PrintDesk</p>
            <p className="truncate text-[11px] text-faint">{shop?.name}</p>
          </div>
        </div>

        <div className="mt-4 rounded-md border border-line bg-surface/70 px-2.5 py-2">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Queue live</span>
            <span className="badge badge-good !px-1.5 !py-0 text-[10px]">
              <span className="dot dot-pulse" /> {stats.activeQueue}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-faint">
            {stats.printerOnline}/{stats.printerTotal} printers online · {shop?.plan}
          </p>
        </div>

        <div className="mt-5 flex-1 overflow-y-auto">
          <Nav />
        </div>

        <div className="mt-3 border-t border-line pt-3">
          <div className="flex items-center gap-2 px-1.5">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-raised text-[11px] font-medium text-muted">
              {user.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px]">{user.name}</p>
              <p className="text-[10.5px] capitalize text-faint">{user.role === "owner" ? "Owner" : "Staff"}</p>
            </div>
            <form action={signOut}>
              <button type="submit" className="btn btn-sm btn-ghost h-7 min-h-0 w-7 p-0 text-faint hover:text-text" aria-label="Sign out">
                <LogOut size={14} />
              </button>
            </form>
          </div>
          <Link href={`/s/${shop?.slug}`} target="_blank" className="nav-link mt-1 text-[12px]">
            <ExternalLink size={13} /> Customer view
          </Link>
          <div className="mt-2 px-1.5"><CreditLine /></div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-accent text-ink">
                <ScanLine size={15} strokeWidth={2.4} />
              </span>
              <div className="leading-tight">
                <p className="text-[13px] font-medium">{shop?.name}</p>
                <p className="text-[10.5px] text-faint">{stats.activeQueue} in queue · {shop?.plan}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <AutoRefresh seconds={15} />
              <form action={signOut}>
                <button type="submit" className="btn btn-sm h-8 min-h-0 w-8 p-0" aria-label="Sign out">
                  <LogOut size={14} />
                </button>
              </form>
            </div>
          </div>
          <div className="border-t border-line-soft">
            <Nav mobile />
          </div>
        </header>

        <main className="px-4 py-5 pb-16 sm:px-6 lg:px-8 lg:py-7">{children}</main>

        <footer className="hidden items-center justify-between border-t border-line px-8 py-3 text-[11px] text-faint lg:flex">
          <span className="flex items-center gap-1.5"><Store size={12} /> {shop?.address}</span>
          <span>{shop?.phone} · UPI {shop?.upi_id}</span>
        </footer>
      </div>
    </div>
  );
}
