"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireShop } from "@/lib/auth";
import { run, get } from "@/lib/db";
import { ORDER_STATUS, type OrderStatus } from "@/lib/queries";
import { setOrderStatus, markOrderPaid, assignPrinter } from "@/lib/orders";
import { hashPassword } from "@/lib/password";

function refresh() {
  for (const p of ["/admin", "/admin/queue", "/admin/orders", "/admin/payments", "/admin/customers", "/admin/reports"]) {
    revalidatePath(p);
  }
}

export async function advanceOrder(formData: FormData) {
  const user = await requireShop();
  const id = Number(formData.get("orderId"));
  const next = String(formData.get("next") ?? "") as OrderStatus;
  if (!id || !(next in ORDER_STATUS)) return;
  setOrderStatus(user.shop_id, id, next, user.name);
  refresh();
  revalidatePath(`/admin/orders/${id}`);
}

export async function collectAndSettle(formData: FormData) {
  const user = await requireShop();
  const id = Number(formData.get("orderId"));
  if (!id) return;
  setOrderStatus(user.shop_id, id, "collected", user.name);
  markOrderPaid(user.shop_id, id, user.name);
  refresh();
  revalidatePath(`/admin/orders/${id}`);
}

export async function markPaid(formData: FormData) {
  const user = await requireShop();
  const id = Number(formData.get("orderId"));
  if (!id) return;
  markOrderPaid(user.shop_id, id, user.name, String(formData.get("reference") ?? ""));
  refresh();
  revalidatePath(`/admin/orders/${id}`);
}

export async function cancelOrder(formData: FormData) {
  const user = await requireShop();
  const id = Number(formData.get("orderId"));
  if (!id) return;
  setOrderStatus(user.shop_id, id, "cancelled", user.name);
  refresh();
  revalidatePath(`/admin/orders/${id}`);
}

export async function setOrderPrinter(formData: FormData) {
  const user = await requireShop();
  const id = Number(formData.get("orderId"));
  const raw = String(formData.get("printerId") ?? "");
  if (!id) return;
  const printerId = raw ? Number(raw) : null;
  if (printerId) {
    const owns = get("SELECT id FROM printers WHERE id = ? AND shop_id = ?", printerId, user.shop_id);
    if (!owns) return;
  }
  assignPrinter(user.shop_id, id, printerId);
  refresh();
  revalidatePath(`/admin/orders/${id}`);
}

const printerSchema = z.object({
  printerId: z.coerce.number().int(),
  name: z.string().trim().min(1).max(40),
  model: z.string().trim().max(60),
  connection: z.string().trim().max(20),
  status: z.enum(["idle", "printing", "offline"]),
  autoPrint: z.string().optional(),
});

export async function savePrinter(formData: FormData) {
  const user = await requireShop();
  const parsed = printerSchema.safeParse({
    printerId: formData.get("printerId"),
    name: formData.get("name"),
    model: formData.get("model") ?? "",
    connection: formData.get("connection") ?? "USB",
    status: formData.get("status") ?? "idle",
    autoPrint: formData.get("autoPrint") ?? undefined,
  });
  if (!parsed.success) return;
  const p = parsed.data;
  run(
    `UPDATE printers SET name = ?, model = ?, connection = ?, status = ?, auto_print = ?
      WHERE id = ? AND shop_id = ?`,
    p.name, p.model, p.connection, p.status, formData.get("autoPrint") ? 1 : 0, p.printerId, user.shop_id,
  );
  revalidatePath("/admin/printers");
  revalidatePath("/admin");
}

export async function makeDefaultPrinter(formData: FormData) {
  const user = await requireShop();
  const printerId = Number(formData.get("printerId"));
  if (!printerId) return;
  run("UPDATE printers SET is_default = 0 WHERE shop_id = ?", user.shop_id);
  run("UPDATE printers SET is_default = 1 WHERE id = ? AND shop_id = ?", printerId, user.shop_id);
  revalidatePath("/admin/printers");
}

const serviceSchema = z.object({
  serviceId: z.coerce.number().int(),
  priceMono: z.coerce.number().min(0).max(10000),
  priceColour: z.coerce.number().min(0).max(10000),
  active: z.string().optional(),
});

export async function saveServicePricing(formData: FormData) {
  const user = await requireShop();
  if (user.role !== "owner") return;
  const parsed = serviceSchema.safeParse({
    serviceId: formData.get("serviceId"),
    priceMono: formData.get("priceMono"),
    priceColour: formData.get("priceColour"),
    active: formData.get("active") ?? undefined,
  });
  if (!parsed.success) return;
  const s = parsed.data;
  run(
    "UPDATE services SET price_mono = ?, price_colour = ?, active = ? WHERE id = ? AND shop_id = ?",
    s.priceMono, s.priceColour, formData.get("active") ? 1 : 0, s.serviceId, user.shop_id,
  );
  revalidatePath("/admin/printers");
}

const staffSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email(),
  password: z.string().min(8, "Use at least 8 characters."),
  role: z.enum(["owner", "staff"]),
});

export async function addStaff(_prev: { error?: string } | null, formData: FormData) {
  const user = await requireShop();
  if (user.role !== "owner") return { error: "Only the owner can add staff." };
  const parsed = staffSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role") ?? "staff",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the details." };
  const exists = get("SELECT id FROM users WHERE lower(email) = lower(?)", parsed.data.email);
  if (exists) return { error: "That email already has an account." };
  run(
    "INSERT INTO users (shop_id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)",
    user.shop_id, parsed.data.name, parsed.data.email, hashPassword(parsed.data.password), parsed.data.role,
  );
  revalidatePath("/admin/staff");
  return { error: undefined };
}

export async function toggleStaff(formData: FormData) {
  const user = await requireShop();
  if (user.role !== "owner") return;
  const staffId = Number(formData.get("staffId"));
  if (!staffId || staffId === user.id) return;
  run("UPDATE users SET active = 1 - active WHERE id = ? AND shop_id = ?", staffId, user.shop_id);
  revalidatePath("/admin/staff");
}

export async function signOut() {
  const { destroySession } = await import("@/lib/auth");
  await destroySession();
  redirect("/admin/login");
}
