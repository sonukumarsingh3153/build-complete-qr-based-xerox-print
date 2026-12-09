import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ScanLine, ShieldCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in · PrintDesk" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getSession();
  if (user?.shop_id) redirect("/admin");

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden border-r border-line p-10 lg:flex lg:flex-col lg:justify-between">
        <div className="hash-grid absolute inset-0 opacity-70" />
        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-1.5 text-[12px] text-faint hover:text-text">
            <ArrowLeft size={13} /> Back to PrintDesk
          </Link>
          <p className="eyebrow mt-10">Shop console</p>
          <h1 className="display mt-3 max-w-[15ch] text-[52px] text-white">
            Every job accounted for, from scan to sheet.
          </h1>
          <p className="mt-4 max-w-[38ch] text-[14px] leading-relaxed text-muted">
            QR orders, document checks, payment status and printer assignment in one queue. Catch a failed A4
            render before the customer reaches the counter.
          </p>
        </div>

        <div className="relative grid gap-3">
          {[
            ["Live queue", "Needs action, printing, collected — split at a glance"],
            ["ID documents", "Aadhaar, PAN and ID jobs with front–back status"],
            ["Money and machines", "Printer health beside payment reconciliation"],
          ].map(([title, body], i) => (
            <div key={title} className="flex items-start gap-3 rounded-lg border border-line bg-surface/80 p-3.5">
              <span className="num mt-0.5 text-[11px] text-faint">0{i + 1}</span>
              <div>
                <p className="text-[13px] font-medium">{title}</p>
                <p className="text-[12px] text-faint">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-md bg-accent text-ink">
              <ScanLine size={18} strokeWidth={2.4} />
            </span>
            <div>
              <p className="display text-[17px] leading-none">PrintDesk</p>
              <p className="text-[11px] text-faint">Print automation for Xerox shops</p>
            </div>
          </div>

          <h2 className="display mt-8 text-[30px]">Open shop console</h2>
          <p className="mt-1.5 text-sm text-muted">Sign in with the account your shop was set up with.</p>

          <LoginForm />

          <div className="mt-6 rounded-lg border border-line bg-surface/60 p-3">
            <p className="eyebrow">Demo logins</p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
              Owner <span className="text-text">admin@printdesk.in</span> · printdesk123<br />
              Staff <span className="text-text">pooja@printdesk.in</span> · staff1234
            </p>
          </div>

          <p className="mt-6 flex items-start gap-1.5 text-[11px] leading-relaxed text-faint">
            <ShieldCheck size={13} className="mt-px flex-none text-accent/70" />
            Tenant isolation: every query is scoped to the signed-in shop. No customer document ever leaves
            this shop's storage.
          </p>
        </div>
      </section>
    </main>
  );
}
