import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getShopBySlug, listServices } from "@/lib/queries";
import OrderWizard from "@/components/OrderWizard";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const shop = getShopBySlug(slug);
  return {
    title: shop ? `Print at ${shop.name}` : "Shop not found",
    description: shop ? `Scan, upload and print at ${shop.name}. Auto-cropped A4 sheets, B&W or colour.` : undefined,
  };
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = getShopBySlug(slug);
  if (!shop) notFound();
  const services = listServices(shop.id);

  return (
    <main className="min-h-dvh">
      <div className="border-b border-line-soft bg-bg/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-2.5 sm:px-6">
          <Link href="/" className="flex items-center gap-1.5 text-[12px] text-faint hover:text-text">
            <ArrowLeft size={13} /> PrintDesk
          </Link>
          <span className="text-[11px] text-faint">{shop.address}</span>
        </div>
      </div>
      <OrderWizard slug={shop.slug} shopName={shop.name} services={services} />
    </main>
  );
}
