"use server";

import { redirect } from "next/navigation";
import { createOrder } from "@/lib/create-order";

export async function placeOrder(
  slug: string,
  _prev: { error?: string } | null,
  formData: FormData,
): Promise<{ error?: string } | void> {
  const result = await createOrder(slug, formData);
  if (!result.ok) return { error: result.error };
  redirect(`/order/${result.code}`);
}
