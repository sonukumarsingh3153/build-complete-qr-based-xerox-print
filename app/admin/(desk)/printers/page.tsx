import { Printer as PrinterIcon, WifiOff } from "lucide-react";
import { requireShop } from "@/lib/auth";
import { listPrinters, listServices, printerLoad } from "@/lib/queries";
import { inr } from "@/lib/pricing";
import { makeDefaultPrinter, savePrinter, saveServicePricing } from "@/app/admin/actions";
import { PageHead, Panel } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/ConfirmButton";

export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<string, string> = {
  idle: "text-accent",
  printing: "text-info",
  offline: "text-bad",
};

export default async function PrintersPage() {
  const user = await requireShop();
  const printers = listPrinters(user.shop_id);
  const load = new Map(printerLoad(user.shop_id).map((r) => [r.printer_id, r.n]));
  const services = listServices(user.shop_id);
  const isOwner = user.role === "owner";

  return (
    <div>
      <PageHead eyebrow="Printer settings" title="Machines and rates">
        <span className="badge badge-muted"><WifiOff size={10} /> No agent connected</span>
      </PageHead>

      <div className="grid gap-3 lg:grid-cols-2">
        {printers.map((p) => (
          <Panel
            key={p.id}
            title={`${p.brand} ${p.model}`}
            action={
              <div className="flex items-center gap-2">
                {p.is_default ? (
                  <span className="badge badge-good">Default</span>
                ) : (
                  <form action={makeDefaultPrinter}>
                    <input type="hidden" name="printerId" value={p.id} />
                    <SubmitButton className="btn btn-sm btn-ghost h-7 min-h-0">Make default</SubmitButton>
                  </form>
                )}
                <span className="num text-[11px] text-faint">{load.get(p.id) ?? 0} jobs</span>
              </div>
            }
          >
            <form action={savePrinter} className="space-y-3 px-4 py-3.5">
              <input type="hidden" name="printerId" value={p.id} />
              <div className="flex items-center gap-2 text-[12px]">
                <span className={`dot ${STATUS_STYLE[p.status] ?? "text-faint"}`} />
                <span className="capitalize">{p.status}</span>
                <span className="text-faint">· {p.last_seen_at ? `seen ${p.last_seen_at}` : "never reported"}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label" htmlFor={`name-${p.id}`}>Name</label>
                  <input id={`name-${p.id}`} name="name" defaultValue={p.name} className="input h-9" maxLength={40} />
                </div>
                <div>
                  <label className="label" htmlFor={`model-${p.id}`}>Model</label>
                  <input id={`model-${p.id}`} name="model" defaultValue={p.model} className="input h-9" maxLength={60} />
                </div>
                <div>
                  <label className="label" htmlFor={`conn-${p.id}`}>Connection</label>
                  <select id={`conn-${p.id}`} name="connection" defaultValue={p.connection} className="select h-9">
                    {["USB", "Network", "Wi-Fi", "Shared"].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor={`status-${p.id}`}>Status</label>
                  <select id={`status-${p.id}`} name="status" defaultValue={p.status} className="select h-9">
                    <option value="idle">Idle</option>
                    <option value="printing">Printing</option>
                    <option value="offline">Offline</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-[12px] text-muted">
                <input type="checkbox" name="autoPrint" defaultChecked={Boolean(p.auto_print)} className="h-4 w-4 accent-[#4ade80]" />
                Auto-print new orders on this printer once the agent is connected
              </label>

              <div className="flex items-center justify-between">
                <span className="font-mono text-[10.5px] text-faint">
                  Agent token {p.agent_token ? `${p.agent_token.slice(0, 4)}••••${p.agent_token.slice(-4)}` : "not issued"}
                </span>
                <SubmitButton>Save printer</SubmitButton>
              </div>
            </form>
          </Panel>
        ))}
      </div>

      <Panel
        title="Service rates"
        className="mt-3"
        action={<span className="text-[11px] text-faint">{isOwner ? "Per A4 sheet, single side" : "Owner only"}</span>}
      >
        <div className="overflow-x-auto">
          <table className="data-table min-w-[620px]">
            <thead>
              <tr>
                <th>Service</th>
                <th>Layout</th>
                <th className="text-right">B&W / sheet</th>
                <th className="text-right">Colour / sheet</th>
                <th>Live</th>
                <th className="text-right">Save</th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => {
                const formId = `svc-${s.id}`;
                return (
                  <tr key={s.id} className="row-hover">
                    <td className="font-medium">
                      <form id={formId} action={saveServicePricing} className="contents">
                        <input type="hidden" name="serviceId" value={s.id} />
                      </form>
                      {s.label}
                    </td>
                    <td className="text-[12px] capitalize text-muted">
                      {s.arrange === "pair" ? "2 per sheet (front/back)" : s.arrange === "photo" ? "4 per sheet" : "1 per sheet"}
                    </td>
                    <td className="text-right">
                      <input form={formId} name="priceMono" defaultValue={s.price_mono} type="number" step="1" min="0" disabled={!isOwner}
                        className="input num ml-auto h-8 w-20 text-right disabled:opacity-60" aria-label={`${s.label} B&W price`} />
                    </td>
                    <td className="text-right">
                      <input form={formId} name="priceColour" defaultValue={s.price_colour} type="number" step="1" min="0" disabled={!isOwner}
                        className="input num ml-auto h-8 w-20 text-right disabled:opacity-60" aria-label={`${s.label} colour price`} />
                    </td>
                    <td>
                      <label className="flex items-center gap-1.5 text-[11px] text-muted">
                        <input form={formId} type="checkbox" name="active" defaultChecked={Boolean(s.active)} disabled={!isOwner} className="h-3.5 w-3.5 accent-[#4ade80]" />
                        on
                      </label>
                    </td>
                    <td className="text-right">
                      {isOwner && (
                        <button form={formId} type="submit" className="btn btn-sm h-8">Save</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel title="Print agent (Windows PC)">
          <div className="space-y-2 px-4 py-3.5 text-[12.5px] text-muted">
            <p className="flex items-center gap-2 text-text"><PrinterIcon size={14} className="text-faint" /> Runs on the shop PC beside the printer</p>
            <p>
              The agent polls this shop's queue, pulls the print-ready PDF and sends it to the selected Windows
              printer with <code className="rounded bg-raised px-1 font-mono text-[11px]">Start-Process -Verb PrintTo</code>.
              Works with HP, Canon, Epson and Brother drivers already installed on the PC.
            </p>
            <p className="text-faint">Status: not connected. Agent installation ships in Phase 2 of this build.</p>
          </div>
        </Panel>
        <Panel title="Rates in the customer app">
          <div className="space-y-2 px-4 py-3.5 text-[12.5px] text-muted">
            <p>Prices here are what the QR ordering page charges. Changes apply to the next order.</p>
            <p>Duplex halves the sheet count for post-priced jobs, and copies multiply the sheet total.</p>
            <p className="text-faint">Current cheapest sheet: {inr(Math.min(...services.map((s) => s.price_mono)))} B&W.</p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
