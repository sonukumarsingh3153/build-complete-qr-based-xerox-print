"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  ArrowRight, Check, FileText, IdCard, Images, Loader2, Lock, Minus, Plus, ScanLine, Store, Upload, X,
} from "lucide-react";
import { calcPrice, inr } from "@/lib/pricing";
import { placeOrder } from "@/app/s/[slug]/actions";

type Service = {
  key: string;
  label: string;
  description: string;
  price_mono: number;
  price_colour: number;
  arrange: string;
};

const ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number }>> = {
  id_card: IdCard,
  document: FileText,
  aadhaar: ScanLine,
  pan: IdCard,
  voter: IdCard,
  photo: Images,
};

const STEPS = ["Service", "Files", "Options", "Confirm"];

export default function OrderWizard({ slug, shopName, services }: { slug: string; shopName: string; services: Service[] }) {
  const [step, setStep] = useState(0);
  const [serviceKey, setServiceKey] = useState(services[0]?.key ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [pages, setPages] = useState(0);
  const [mode, setMode] = useState<"mono" | "colour">("mono");
  const [sides, setSides] = useState<"single" | "double">("single");
  const [copies, setCopies] = useState(1);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [payment, setPayment] = useState<"upi" | "counter">("counter");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const service = services.find((s) => s.key === serviceKey) ?? services[0];

  const estimatePages = useMemo(() => {
    const images = files.filter((f) => !f.name.toLowerCase().endsWith(".pdf")).length;
    const pdfPages = pages - images;
    if (!service) return 0;
    const sheets = service.arrange === "pair" ? Math.ceil(images / 2) : service.arrange === "photo" ? Math.ceil(images / 4) : images;
    return sheets + Math.max(0, pdfPages);
  }, [files, pages, service]);

  const price = service
    ? calcPrice(service, { mode, sides, copies, pages: estimatePages })
    : { sheets: 0, amount: 0, rate: 0 };

  useEffect(() => {
    let alive = true;
    (async () => {
      let total = 0;
      for (const file of files) {
        if (file.name.toLowerCase().endsWith(".pdf")) {
          try {
            const { PDFDocument } = await import("pdf-lib");
            const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
            total += doc.getPageCount();
          } catch {
            total += 1;
          }
        } else {
          total += 1;
        }
      }
      if (alive) setPages(total);
    })();
    return () => { alive = false; };
  }, [files]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    setError(null);
    const incoming = Array.from(list);
    const accepted = incoming.filter((f) =>
      /\.(jpe?g|png|webp|pdf)$/i.test(f.name) && f.size <= 8 * 1024 * 1024,
    );
    if (accepted.length !== incoming.length) {
      setError("Some files were skipped — use JPG, PNG, WebP or PDF under 8 MB.");
    }
    setFiles((prev) => [...prev, ...accepted].slice(0, 8));
  }

  function submit() {
    setError(null);
    if (!service) return setError("Choose a service first.");
    if (files.length === 0) return setError("Attach at least one photo or PDF.");
    if (name.trim().length < 2) return setError("Add your name so the shop can call you.");
    if (!/^[6-9]\d{9}$/.test(phone.trim())) return setError("Enter a valid 10-digit mobile number.");

    const fd = new FormData();
    fd.set("serviceKey", service.key);
    fd.set("mode", mode);
    fd.set("sides", sides);
    fd.set("copies", String(copies));
    fd.set("name", name.trim());
    fd.set("phone", phone.trim());
    fd.set("payment", payment);
    fd.set("notes", notes);
    files.forEach((f) => fd.append("files", f));

    startTransition(async () => {
      const result = await placeOrder(slug, null, fd);
      if (result?.error) setError(result.error);
    });
  }

  const canNext = step === 0 ? Boolean(serviceKey) : step === 1 ? files.length > 0 : true;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-5 sm:px-6">
      <header className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-accent text-ink">
            <Store size={18} strokeWidth={2.2} />
          </span>
          <div className="leading-tight">
            <p className="text-[15px] font-semibold">{shopName}</p>
            <p className="eyebrow">Scan · print · collect</p>
          </div>
        </div>
        <span className="badge badge-good"><span className="dot dot-pulse" />Shop online</span>
      </header>

      <div className="mb-6 grid grid-cols-4 gap-1.5" aria-label="Order progress">
        {STEPS.map((label, i) => (
          <div key={label}>
            <div className={`h-[3px] rounded-full transition-colors ${i <= step ? "bg-accent" : "bg-line"}`} />
            <p className={`mt-2 text-[11px] tracking-wide ${i === step ? "text-text" : "text-faint"}`}>
              {i + 1}. {label}
            </p>
          </div>
        ))}
      </div>

      <div className={step === 0 ? "rise" : "hidden"}>
        <h1 className="display text-[26px] sm:text-[32px]">What are we printing?</h1>
        <p className="mt-1.5 text-sm text-muted">Pick a service — the shop charges per A4 sheet.</p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {services.map((s) => {
            const Icon = ICONS[s.key] ?? FileText;
            const active = serviceKey === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => setServiceKey(s.key)}
                aria-pressed={active}
                className={`card flex min-h-[92px] flex-col items-start gap-2 p-3.5 text-left transition-colors ${
                  active ? "border-accent/60 bg-accent/[0.07]" : "hover:border-line"
                }`}
              >
                <span className={`grid h-8 w-8 place-items-center rounded-md ${active ? "bg-accent text-ink" : "bg-raised text-muted"}`}>
                  <Icon size={16} strokeWidth={2} />
                </span>
                <span className="text-[13.5px] font-medium leading-tight">{s.label}</span>
                <span className="num text-[11.5px] text-faint">
                  from {inr(Math.min(s.price_mono, s.price_colour))} / sheet
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={step === 1 ? "rise" : "hidden"}>
        <h1 className="display text-[26px] sm:text-[32px]">Upload the pages</h1>
        <p className="mt-1.5 text-sm text-muted">
          {service?.arrange === "pair"
            ? "Add front first, then back. We crop both and lay them on one A4 sheet."
            : "Photos are straightened and cropped automatically. PDFs keep their layout on A4."}
        </p>

        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-surface/60 px-4 py-9 text-center transition-colors hover:border-accent/50 hover:bg-surface">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-raised text-accent">
            <Upload size={19} strokeWidth={2} />
          </span>
          <span className="text-sm font-medium">Take a photo or choose files</span>
          <span className="text-xs text-faint">JPG, PNG, WebP or PDF · up to 8 files · 8 MB each</span>
          <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        </label>

        {files.length > 0 && (
          <ul className="mt-3 divide-y divide-line-soft rounded-lg border border-line bg-surface">
            {files.map((file, i) => (
              <li key={`${file.name}-${file.size}-${i}`} className="flex items-center gap-3 px-3 py-2.5">
                <span className="grid h-8 w-8 flex-none place-items-center rounded border border-line bg-raised text-muted">
                  {file.name.toLowerCase().endsWith(".pdf") ? <FileText size={15} /> : <Images size={15} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px]">{file.name}</span>
                  <span className="num text-[11px] text-faint">
                    {(file.size / 1024 / 1024).toFixed(1)} MB
                    {service?.arrange === "pair" && i < 2 ? (i === 0 ? " · front" : " · back") : ""}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                  className="btn btn-sm btn-ghost h-8 min-h-0 w-8 p-0 text-faint hover:text-bad"
                  aria-label={`Remove ${file.name}`}
                >
                  <X size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={step === 2 ? "rise" : "hidden"}>
        <h1 className="display text-[26px] sm:text-[32px]">Print options</h1>
        <p className="mt-1.5 text-sm text-muted">The price updates as you change settings.</p>

        <div className="mt-4 grid gap-3">
          <div>
            <p className="label">Colour</p>
            <div className="grid grid-cols-2 gap-2">
              {(["mono", "colour"] as const).map((m) => (
                <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
                  className={`btn justify-start ${mode === m ? "border-accent/60 bg-accent/[0.08] text-text" : ""}`}>
                  <span className={`h-3 w-3 rounded-full border ${m === "mono" ? "border-white/50 bg-white/80" : "border-transparent bg-[conic-gradient(#f87171,#fbbf24,#4ade80,#60a5fa,#f87171)]"}`} />
                  {m === "mono" ? "Black & white" : "Colour"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="label">Sides</p>
            <div className="grid grid-cols-2 gap-2">
              {(["single", "double"] as const).map((s) => (
                <button key={s} type="button" onClick={() => setSides(s)} aria-pressed={sides === s}
                  className={`btn justify-start ${sides === s ? "border-accent/60 bg-accent/[0.08] text-text" : ""}`}>
                  {s === "single" ? "Single side" : "Double side"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="label">Copies</p>
            <div className="flex items-center gap-3">
              <button type="button" className="btn h-10 w-10 min-h-10 p-0" onClick={() => setCopies((c) => Math.max(1, c - 1))} aria-label="Fewer copies">
                <Minus size={15} />
              </button>
              <span className="num w-8 text-center text-lg">{copies}</span>
              <button type="button" className="btn h-10 w-10 min-h-10 p-0" onClick={() => setCopies((c) => Math.min(20, c + 1))} aria-label="More copies">
                <Plus size={15} />
              </button>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="notes">Note for the shop (optional)</label>
            <input id="notes" className="input" value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Aadhaar both sides on one sheet" />
          </div>
        </div>
      </div>

      <div className={step === 3 ? "rise" : "hidden"}>
        <h1 className="display text-[26px] sm:text-[32px]">Confirm order</h1>
        <p className="mt-1.5 text-sm text-muted">You will get a code to show at the counter.</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="name">Name</label>
            <input id="name" className="input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" />
          </div>
          <div>
            <label className="label" htmlFor="phone">Mobile number</label>
            <input id="phone" className="input num" value={phone} inputMode="numeric" maxLength={10} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder="10-digit number" autoComplete="tel" />
          </div>
        </div>

        <div className="mt-3">
          <p className="label">Payment</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setPayment("upi")} aria-pressed={payment === "upi"}
              className={`btn h-auto flex-col items-start gap-0.5 py-2.5 ${payment === "upi" ? "border-accent/60 bg-accent/[0.08]" : ""}`}>
              <span className="text-[13.5px]">UPI</span>
              <span className="text-[11px] font-normal text-faint">Pay from your phone</span>
            </button>
            <button type="button" onClick={() => setPayment("counter")} aria-pressed={payment === "counter"}
              className={`btn h-auto flex-col items-start gap-0.5 py-2.5 ${payment === "counter" ? "border-accent/60 bg-accent/[0.08]" : ""}`}>
              <span className="text-[13.5px]">At counter</span>
              <span className="text-[11px] font-normal text-faint">Cash or UPI on pickup</span>
            </button>
          </div>
        </div>

        <div className="card mt-4 p-4">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <p className="eyebrow">Order total</p>
              <p className="stat-value mt-1">{inr(price.amount)}</p>
            </div>
            <span className="badge badge-muted">Pay {payment === "upi" ? "by UPI" : "at counter"}</span>
          </div>
          <p className="mt-2 text-[12px] text-faint">
            {estimatePages} {estimatePages === 1 ? "page" : "pages"} · {price.sheets} {price.sheets === 1 ? "sheet" : "sheets"} ·{" "}
            {mode === "mono" ? "B&W" : "Colour"} · {sides === "single" ? "single side" : "double side"} · {copies} {copies === 1 ? "copy" : "copies"} · {service?.label}
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-md border border-bad/40 bg-bad-dim px-3 py-2 text-[13px] text-red-200">{error}</p>
      )}

      <div className={`${step === 3 ? "" : "hidden"} mt-5`}>
        <div className="sticky bottom-3">
          <button type="button" onClick={submit} disabled={pending} className="btn btn-primary h-12 w-full text-[15px] shadow-[0_10px_30px_-12px_rgba(74,222,128,0.6)]">
            {pending ? <><Loader2 size={16} className="animate-spin" /> Building your A4 sheet…</> : <>Confirm order · {inr(price.amount)} <ArrowRight size={16} /></>}
          </button>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-faint">
            <Lock size={11} /> Documents are used for this order only and stay inside the shop.
          </p>
        </div>
      </div>

      {step < 3 && (
        <div className="mt-6 flex items-center gap-2">
          {step > 0 && (
            <button type="button" onClick={() => setStep((s) => s - 1)} className="btn">Back</button>
          )}
          <button
            type="button"
            disabled={!canNext}
            onClick={() => {
              if (step === 1 && files.length === 0) return setError("Attach at least one photo or PDF.");
              setError(null);
              setStep((s) => Math.min(3, s + 1));
            }}
            className="btn btn-primary flex-1"
          >
            Continue <ArrowRight size={16} />
          </button>
        </div>
      )}

      {step > 0 && step < 3 && (
        <p className="mt-3 text-center text-[11px] text-faint">
          {files.length > 0 ? `${files.length} file${files.length === 1 ? "" : "s"} attached` : "No files yet"} · {estimatePages} pages
        </p>
      )}

      {step === 0 && (
        <div className="mt-8 flex items-center gap-2 text-[11.5px] text-faint">
          <Check size={13} className="text-accent" />
          Auto-crop, front &amp; back arrangement and A4 layout are included in every order.
        </div>
      )}
    </div>
  );
}
