"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3, CreditCard, LayoutDashboard, ListOrdered, Printer, QrCode, ScanLine, Users, Wallet,
} from "lucide-react";

const GROUPS = [
  {
    label: "Desk",
    items: [
      { href: "/admin", label: "Live desk", icon: LayoutDashboard },
      { href: "/admin/queue", label: "Print queue", icon: ListOrdered },
      { href: "/admin/orders", label: "Orders", icon: ScanLine },
    ],
  },
  {
    label: "Ledger",
    items: [
      { href: "/admin/payments", label: "Payments", icon: Wallet },
      { href: "/admin/customers", label: "Customers", icon: Users },
      { href: "/admin/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    label: "Setup",
    items: [
      { href: "/admin/printers", label: "Printers", icon: Printer },
      { href: "/admin/qr", label: "QR poster", icon: QrCode },
      { href: "/admin/staff", label: "Staff", icon: Users },
    ],
  },
];

export const FLAT_NAV = GROUPS.flatMap((g) => g.items);

export default function Nav({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  if (mobile) {
    return (
      <nav className="flex gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none]" aria-label="Shop sections">
        {FLAT_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className="nav-link flex-none whitespace-nowrap py-2"
            >
              <Icon size={15} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="flex flex-col gap-5" aria-label="Shop sections">
      {GROUPS.map((group) => (
        <div key={group.label}>
          <p className="eyebrow mb-1.5 px-2.5">{group.label}</p>
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="nav-link"
                >
                  <Icon size={15} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function CreditLine() {
  return (
    <span className="badge badge-muted"><CreditCard size={11} /> Billing · phase 3</span>
  );
}
