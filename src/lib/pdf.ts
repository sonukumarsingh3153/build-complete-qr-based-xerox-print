import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";

const A4 = { w: 595.28, h: 841.89 };
const MARGIN = 26;

export type SourceFile = { path: string; mime: string; name: string };

type ImageUnit = { kind: "image"; jpeg: Buffer; width: number; height: number; source: string };
type PdfUnit = { kind: "pdf"; doc: PDFDocument; source: string };
type Unit = ImageUnit | PdfUnit;

/** Rotate by EXIF, trim flat scan borders, flatten to sRGB JPEG (grayscale when asked). */
async function prepareImage(file: SourceFile, mode: "mono" | "colour"): Promise<ImageUnit> {
  const base = sharp(file.path, { failOn: "none" }).rotate();
  let pipeline = base;
  try {
    // Trim only when there is a real, near-uniform border (scans, screenshots).
    const trimmed = await base.clone().trim({ threshold: 14 }).toBuffer({ resolveWithObject: true });
    if (trimmed.info.width >= 120 && trimmed.info.height >= 120) {
      pipeline = sharp(trimmed.data).rotate();
    }
  } catch {
    pipeline = base;
  }
  let out = pipeline.flatten({ background: "#ffffff" }).jpeg({ quality: 88, mozjpeg: true });
  if (mode === "mono") out = out.grayscale().jpeg({ quality: 90, mozjpeg: true });
  const { data, info } = await out
    .resize({ width: 2400, withoutEnlargement: true })
    .toBuffer({ resolveWithObject: true });
  return { kind: "image", jpeg: data, width: info.width, height: info.height, source: file.name };
}

async function readPdf(file: SourceFile): Promise<PdfUnit[]> {
  const bytes = await fs.readFile(file.path);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPageIndices().map(() => ({ kind: "pdf" as const, doc, source: file.name }));
}

function cellFor(index: number, count: number) {
  const availW = A4.w - MARGIN * 2;
  const availH = A4.h - MARGIN * 2;
  if (count <= 1) return { x: MARGIN, y: MARGIN, w: availW, h: availH };
  if (count === 2) {
    const h = (availH - 16) / 2;
    return { x: MARGIN, y: MARGIN + (index === 0 ? h + 16 : 0), w: availW, h };
  }
  // photo grid: 2 columns
  const cols = 2;
  const rows = Math.ceil(count / cols);
  const gap = 12;
  const w = (availW - gap) / cols;
  const h = (availH - gap * (rows - 1)) / rows;
  const col = index % cols;
  const row = Math.floor(index / cols);
  return {
    x: MARGIN + col * (w + gap),
    y: A4.h - MARGIN - (row + 1) * h - row * gap,
    w,
    h,
  };
}

export async function buildPrintPdf(options: {
  files: SourceFile[];
  mode: "mono" | "colour";
  arrange: string;
}): Promise<{ bytes: Uint8Array; pages: number }> {
  const out = await PDFDocument.create();
  const perSheet = options.arrange === "pair" ? 2 : options.arrange === "photo" ? 4 : 1;

  // Preserve upload order; PDFs become their own sheets, images fill a sheet at a time.
  const units: Unit[] = [];
  for (const file of options.files) {
    if (file.mime === "application/pdf") {
      units.push(...(await readPdf(file)));
    } else {
      units.push(await prepareImage(file, options.mode));
    }
  }

  if (units.length === 0) throw new Error("No printable pages");

  if (perSheet === 1) {
    for (const unit of units) {
      const page = out.addPage([A4.w, A4.h]);
      const cell = cellFor(0, 1);
      if (unit.kind === "image") {
        const img = await out.embedJpg(unit.jpeg);
        const scale = Math.min(cell.w / img.width, cell.h / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        page.drawImage(img, { x: cell.x + (cell.w - w) / 2, y: cell.y + (cell.h - h) / 2, width: w, height: h });
      } else {
        const [embedded] = await out.embedPages([unit.doc.getPage(0)]);
        const scale = Math.min(cell.w / embedded.width, cell.h / embedded.height);
        const w = embedded.width * scale;
        const h = embedded.height * scale;
        page.drawPage(embedded, { x: cell.x + (cell.w - w) / 2, y: cell.y + (cell.h - h) / 2, width: w, height: h });
      }
    }
  } else {
    const imageUnits = units.filter((u): u is ImageUnit => u.kind === "image");
    const pdfUnits = units.filter((u): u is PdfUnit => u.kind === "pdf");
    for (let i = 0; i < imageUnits.length; i += perSheet) {
      const group = imageUnits.slice(i, i + perSheet);
      const page = out.addPage([A4.w, A4.h]);
      for (let j = 0; j < group.length; j++) {
        const unit = group[j];
        const cell = cellFor(j, Math.min(perSheet, imageUnits.length - i));
        const img = await out.embedJpg(unit.jpeg);
        const scale = Math.min(cell.w / img.width, cell.h / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        page.drawImage(img, { x: cell.x + (cell.w - w) / 2, y: cell.y + (cell.h - h) / 2, width: w, height: h });
      }
    }
    for (const unit of pdfUnits) {
      const page = out.addPage([A4.w, A4.h]);
      const cell = cellFor(0, 1);
      const [embedded] = await out.embedPages([unit.doc.getPage(0)]);
      const scale = Math.min(cell.w / embedded.width, cell.h / embedded.height);
      const w = embedded.width * scale;
      const h = embedded.height * scale;
      page.drawPage(embedded, { x: cell.x + (cell.w - w) / 2, y: cell.y + (cell.h - h) / 2, width: w, height: h });
    }
  }

  out.setTitle("PrintDesk print-ready order");
  out.setProducer("PrintDesk");
  const bytes = await out.save();
  return { bytes, pages: out.getPageCount() };
}

export async function savePrintPdf(dir: string, bytes: Uint8Array) {
  await fs.mkdir(dir, { recursive: true });
  const target = path.join(dir, "print-ready.pdf");
  await fs.writeFile(target, bytes);
  return target;
}

export async function countSourcePages(files: SourceFile[]): Promise<number> {
  let n = 0;
  for (const f of files) {
    if (f.mime === "application/pdf") {
      try {
        const doc = await PDFDocument.load(await fs.readFile(f.path), { ignoreEncryption: true });
        n += doc.getPageCount();
      } catch {
        n += 1;
      }
    } else {
      n += 1;
    }
  }
  return n;
}
