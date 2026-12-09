import fs from "node:fs/promises";
import { getSession } from "@/lib/auth";
import { get } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user?.shop_id) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const row = get<{ pdf_path: string | null; code: string }>(
    "SELECT pdf_path, code FROM orders WHERE id = ? AND shop_id = ?",
    Number(id), user.shop_id,
  );
  if (!row?.pdf_path) return new Response("Not found", { status: 404 });
  try {
    const bytes = await fs.readFile(row.pdf_path);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${row.code}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("File missing", { status: 404 });
  }
}
