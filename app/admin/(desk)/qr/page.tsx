import { headers } from "next/headers";
import Link from "next/link";
import QRCode from "qrcode";
import { ExternalLink, QrCode, ScanLine } from "lucide-react";
import { requireShop } from "@/lib/auth";
import { getShopById, listServices } from "@/lib/queries";
import { PageHead, Panel } from "@/components/admin/ui";
import PrintButton from "@/components/admin/PrintButton";

export const dynamic = "force-dynamic";

export default async function QrPage() {
  const user = await requireShop();
  const shop = getShopById(user.shop_id)!;
  const services = listServices(user.shop_id);
  const fromRate = services.length ? Math.min(...services.map((s) => s.price_mono)) : 0;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  const url = `${proto}://${host}/s/${shop.slug}`;

  const svg = await QRCode.toString(url, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#0e1518", light: "#ffffff" },
  });

  return (
    <div>
      <PageHead eyebrow="QR poster" title="Put the counter to work">
        <Link href={`/s/${shop.slug}`} target="_blank" className="btn btn-sm">
          <ExternalLink size={13} /> Open customer page
        </Link>
        <PrintButton className="btn btn-sm btn-primary" />
      </PageHead>

      <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
        <div className="print-poster rounded-lg border border-line bg-white p-6 text-[#0e1518] shadow-[0_20px_60px_-30px_rgba(0,0,0,0.8)]">
          <div className="flex items-center justify-between border-b border-[#e3e8e9] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-md bg-[#0e1518] text-[#4ade80]">
                <ScanLine size={18} strokeWidth={2.4} />
              </span>
              <div>
                <p className="text-[15px] font-semibold leading-none">{shop.name}</p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#63787e]">Self-service print desk</p>
              </div>
            </div>
            <span className="rounded-full bg-[#0e1518] px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-[#4ade80]">
              PrintDesk
            </span>
          </div>

          <div className="mt-5 grid items-center gap-6 sm:grid-cols-[1fr_190px]">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#63787e]">Scan &amp; print</p>
              <h2 className="mt-2 text-[34px] font-semibold leading-[1.02] tracking-[-0.03em]">
                ID cards and
                <br />
                documents in
                <br />
                <span className="bg-[#4ade80] px-1.5">30 seconds.</span>
              </h2>
              <ol className="mt-4 space-y-1.5 text-[12.5px] text-[#24343b]">
                <li><span className="mr-2 font-semibold">1</span>Scan the QR with your phone camera</li>
                <li><span className="mr-2 font-semibold">2</span>Pick a service and upload photos</li>
                <li><span className="mr-2 font-semibold">3</span>Pay by UPI or at the counter and collect</li>
              </ol>
            </div>
            <div>
              <div className="mx-auto w-full max-w-[190px] rounded-md border-4 border-[#0e1518] p-1.5 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
              <p className="num mt-2 break-all text-center text-[9px] text-[#63787e]">{url}</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-1.5 border-t border-[#e3e8e9] pt-4">
            {["ID Card", "Aadhaar", "PAN", "Voter ID", "Documents", "Photos"].map((s) => (
              <span key={s} className="rounded-full border border-[#d7dedf] px-2.5 py-1 text-[10.5px] text-[#24343b]">{s}</span>
            ))}
          </div>
          <p className="mt-3 text-[10px] text-[#63787e]">
            B&amp;W from ₹{fromRate} / sheet · Colour available · Auto crop and front–back arrangement included
          </p>
        </div>

        <div className="no-print grid content-start gap-3">
          <Panel title="How it prints">
            <div className="space-y-2.5 px-4 py-3.5 text-[12.5px] text-muted">
              <p className="flex items-center gap-2 text-text"><QrCode size={14} className="text-faint" /> One code, one shop</p>
              <p>
                Scanning opens this shop's ordering page. Orders land in your queue with the customer's name, mobile
                number and the generated A4 sheet already attached.
              </p>
              <p className="text-faint">Printed code is 190 px — large enough for a table stand at arm's length.</p>
            </div>
          </Panel>
          <Panel title="Share link">
            <div className="px-4 py-3.5">
              <p className="break-all rounded border border-line bg-bg/70 px-2.5 py-2 font-mono text-[11px] text-muted">{url}</p>
              <p className="mt-2 text-[11px] text-faint">
                Put this on WhatsApp, Google Maps listing or the shop board.
              </p>
            </div>
          </Panel>
          <Panel title="Where to place it">
            <ul className="space-y-1.5 px-4 py-3.5 text-[12px] text-muted">
              <li>· Counter top, 1 m from eye level</li>
              <li>· Beside the printer where people wait</li>
              <li>· Laminated A5 stand for walk-ins</li>
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
