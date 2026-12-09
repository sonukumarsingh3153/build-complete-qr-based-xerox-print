import fs from "node:fs/promises";
import { getSession } from "@/lib/auth";
import { get } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user?.shop_id) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const row = get<{ stored_path: string; mime: string; original_name: string }>(
    `SELECT f.stored_path, f.mime, f.original_name
       FROM order_files f JOIN orders o ON o.id = f.order_id
      WHERE f.id = ? AND o.shop_id = ?`,
    Number(id), user.shop_id,
  );
  if (!row) return new Response("Not found", { status: 404 });
  try {
    const bytes = await fs.readFile(row.stored_path);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": row.mime || "application/octet-stream",
        "Content-Disposition": `inline; filename="${encodeURIComponent(row.original_name)}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("File missing", { status: 404 });
  }
}
