import { get, run } from "./db";
import type { OrderStatus } from "./queries";

export function logEvent(orderId: number, from: string | null, to: string, by: string) {
  run(
    "INSERT INTO order_events (order_id, from_status, to_status, by_user) VALUES (?, ?, ?, ?)",
    orderId, from, to, by,
  );
}

export function setOrderStatus(shopId: number, orderId: number, next: OrderStatus, by: string) {
  const order = get<{ status: OrderStatus }>("SELECT status FROM orders WHERE id = ? AND shop_id = ?", orderId, shopId);
  if (!order) return { ok: false as const, error: "Order not found." };
  if (order.status === next) return { ok: true as const };
  run(
    "UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ? AND shop_id = ?",
    next, orderId, shopId,
  );
  logEvent(orderId, order.status, next, by);
  return { ok: true as const };
}

export function markOrderPaid(shopId: number, orderId: number, by: string, reference = "") {
  const order = get<{ amount: number; payment_status: string; payment_method: string }>(
    "SELECT amount, payment_status, payment_method FROM orders WHERE id = ? AND shop_id = ?", orderId, shopId,
  );
  if (!order) return { ok: false as const, error: "Order not found." };
  if (order.payment_status === "paid") return { ok: true as const };
  run(
    "UPDATE orders SET payment_status = 'paid', updated_at = datetime('now') WHERE id = ? AND shop_id = ?",
    orderId, shopId,
  );
  run(
    `UPDATE payments SET status = 'paid', settled_at = datetime('now'), collected_by = ?, reference = ?
      WHERE order_id = ? AND shop_id = ?`,
    by, reference, orderId, shopId,
  );
  logEvent(orderId, null, "payment:paid", by);
  return { ok: true as const };
}

export function assignPrinter(shopId: number, orderId: number, printerId: number | null) {
  run(
    "UPDATE orders SET printer_id = ?, updated_at = datetime('now') WHERE id = ? AND shop_id = ?",
    printerId, orderId, shopId,
  );
}

export function releaseOldSessions() {
  run("DELETE FROM sessions WHERE expires_at < datetime('now')");
}
