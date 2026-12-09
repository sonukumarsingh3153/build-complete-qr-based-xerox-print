import fs from "node:fs/promises";
import path from "node:path";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { getShopBySlug, getService, nextQueueNo } from "./queries";
import { get, run, UPLOAD_DIR } from "./db";
import { calcPrice } from "./pricing";
import { buildPrintPdf, savePrintPdf, type SourceFile } from "./pdf";
import { logEvent } from "./orders";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const EXT_OK = /\.(jpe?g|png|webp|pdf)$/i;
const MAX_FILES = 8;
const MAX_BYTES = 8 * 1024 * 1024;

const fields = z.object({
  serviceKey: z.string().min(1, "Choose a print service."),
  mode: z.enum(["mono", "colour"]),
  sides: z.enum(["single", "double"]),
  copies: z.coerce.number().int().min(1).max(20),
  name: z.string().trim().min(2, "Add your name so the shop can call you.").max(60),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number."),
  payment: z.enum(["upi", "counter"]),
  notes: z.string().trim().max(200).optional().default(""),
});

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeCode() {
  let s = "";
  for (let i = 0; i < 5; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `PD-${s}`;
}

function safeName(name: string, index: number) {
  const ext = (path.extname(name) || ".bin").toLowerCase().replace(/[^.a-z0-9]/g, "");
  return `src-${index + 1}${ext}`;
}

export type CreateOrderResult =
  | { ok: true; code: string; orderId: number; amount: number; pages: number; sheets: number }
  | { ok: false; error: string };

/** Validate and persist a customer order, build its A4 sheet and create the payment row. */
export async function createOrder(slug: string, formData: FormData): Promise<CreateOrderResult> {
  const shop = getShopBySlug(slug);
  if (!shop) return { ok: false, error: "This shop is not available right now." };

  const parsed = fields.safeParse({
    serviceKey: formData.get("serviceKey"),
    mode: formData.get("mode"),
    sides: formData.get("sides"),
    copies: formData.get("copies"),
    name: formData.get("name"),
    phone: formData.get("phone"),
    payment: formData.get("payment"),
    notes: formData.get("notes") ?? "",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }
  const input = parsed.data;
  const service = getService(shop.id, input.serviceKey);
  if (!service) return { ok: false, error: "That service is not offered by this shop." };

  const uploads = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (uploads.length === 0) return { ok: false, error: "Attach at least one photo or PDF." };
  if (uploads.length > MAX_FILES) return { ok: false, error: `Upload up to ${MAX_FILES} pages at a time.` };
  for (const file of uploads) {
    const typeOk = ALLOWED.has(file.type) || (file.type === "" && EXT_OK.test(file.name));
    if (!typeOk) return { ok: false, error: `${file.name}: upload a JPG, PNG, WebP or PDF.` };
    if (file.size > MAX_BYTES) return { ok: false, error: `${file.name} is larger than 8 MB.` };
  }

  const queueNo = nextQueueNo(shop.id);
  let code = makeCode();
  for (let i = 0; i < 6 && get("SELECT id FROM orders WHERE code = ?", code); i++) code = makeCode();

  const order = run(
    `INSERT INTO orders (shop_id, code, queue_no, service_key, service_label, customer_name, customer_phone,
       mode, sides, copies, pages, sheets, amount, payment_method, payment_status, status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, 'unpaid', 'queued', ?)`,
    shop.id, code, queueNo, service.key, service.label, input.name, input.phone,
    input.mode, input.sides, input.copies, input.payment, input.notes,
  );
  const orderId = Number(order.lastInsertRowid);
  const dir = path.join(UPLOAD_DIR, String(orderId));

  try {
    await fs.mkdir(dir, { recursive: true });
    const sources: SourceFile[] = [];
    for (let i = 0; i < uploads.length; i++) {
      const file = uploads[i];
      const stored = path.join(dir, safeName(file.name, i));
      await fs.writeFile(stored, Buffer.from(await file.arrayBuffer()));
      run(
        `INSERT INTO order_files (order_id, kind, original_name, mime, size_bytes, stored_path, sort)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        orderId,
        service.arrange === "pair" && i < 2 ? (i === 0 ? "front" : "back") : "doc",
        file.name,
        file.type || "application/octet-stream",
        file.size,
        stored,
        i,
      );
      sources.push({
        path: stored,
        mime: file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg"),
        name: file.name,
      });
    }

    const pdf = await buildPrintPdf({ files: sources, mode: input.mode, arrange: service.arrange });
    const pdfPath = await savePrintPdf(dir, pdf.bytes);
    const price = calcPrice(service, {
      mode: input.mode, sides: input.sides, copies: input.copies, pages: pdf.pages,
    });

    run(
      `UPDATE orders SET pages = ?, sheets = ?, amount = ?, pdf_path = ?, updated_at = datetime('now')
        WHERE id = ?`,
      pdf.pages, price.sheets, price.amount, pdfPath, orderId,
    );
    run(
      `INSERT INTO payments (shop_id, order_id, amount, method, status)
       VALUES (?, ?, ?, ?, 'unpaid')`,
      shop.id, orderId, price.amount, input.payment,
    );
    logEvent(orderId, null, "queued", "Customer");

    return { ok: true, code, orderId, amount: price.amount, pages: pdf.pages, sheets: price.sheets };
  } catch (err) {
    run("DELETE FROM orders WHERE id = ?", orderId);
    await fs.rm(dir, { recursive: true, force: true });
    console.error("Order processing failed", err);
    return {
      ok: false,
      error:
        "We could not read one of those files. If the PDF is password-protected, remove the password or upload photos instead.",
    };
  }
}
