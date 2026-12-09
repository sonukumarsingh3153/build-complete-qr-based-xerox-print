import fs from "node:fs/promises";
import { get, getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const row = get<{ pdf_path: string | null }>(
    "SELECT pdf_path FROM orders WHERE code = ? AND status != 'cancelled'",
    code.toUpperCase(),
  );
  if (!row?.pdf_path) return new Response("Not found", { status: 404 });
  try {
    const bytes = await fs.readFile(row.pdf_path);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${code}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("File missing", { status: 404 });
  }
}

export async function HEAD() {
  getDb();
  return new Response(null, { status: 204 });
}
