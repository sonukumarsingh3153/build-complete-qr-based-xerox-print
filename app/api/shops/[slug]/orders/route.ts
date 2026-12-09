import { createOrder } from "@/lib/create-order";
import { getShopBySlug } from "@/lib/queries";

export const dynamic = "force-dynamic";

/** Place an order from any client (kiosk, WhatsApp bot, mobile app). Same rules as the QR page. */
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const shop = getShopBySlug(slug);
  if (!shop) return Response.json({ error: "Shop not found" }, { status: 404 });

  const form = await req.formData();
  const result = await createOrder(slug, form);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });

  return Response.json(
    {
      code: result.code,
      orderId: result.orderId,
      amount: result.amount,
      pages: result.pages,
      sheets: result.sheets,
      trackUrl: `/order/${result.code}`,
      pdfUrl: `/api/orders/${result.code}/pdf`,
    },
    { status: 201 },
  );
}
