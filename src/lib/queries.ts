import { all, get, run, nowIso } from "./db";
import { ensureSeeded } from "./seed";

ensureSeeded();

export type Shop = {
  id: number;
  name: string;
  slug: string;
  owner_name: string;
  phone: string;
  address: string;
  upi_id: string;
  plan: string;
  plan_status: string;
  plan_renews_at: string | null;
  created_at: string;
};

export type Service = {
  id: number;
  shop_id: number;
  key: string;
  label: string;
  description: string;
  price_mono: number;
  price_colour: number;
  arrange: string;
  sort: number;
  active: number;
};

export type Order = {
  id: number;
  shop_id: number;
  code: string;
  queue_no: number;
  service_key: string;
  service_label: string;
  customer_name: string;
  customer_phone: string;
  mode: "mono" | "colour";
  sides: "single" | "double";
  copies: number;
  pages: number;
  sheets: number;
  amount: number;
  payment_method: "upi" | "counter";
  payment_status: "paid" | "unpaid";
  status: OrderStatus;
  printer_id: number | null;
  pdf_path: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
  printer_name?: string | null;
};

export type OrderStatus = "queued" | "printing" | "ready" | "collected" | "cancelled";

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: string; next?: OrderStatus }> = {
  queued: { label: "Queued", tone: "warn", next: "printing" },
  printing: { label: "Printing", tone: "live", next: "ready" },
  ready: { label: "Ready", tone: "good", next: "collected" },
  collected: { label: "Collected", tone: "muted" },
  cancelled: { label: "Cancelled", tone: "bad" },
};

export function getShopBySlug(slug: string): Shop | undefined {
  return get<Shop>("SELECT * FROM shops WHERE slug = ? AND plan_status != 'suspended'", slug);
}

export function getShopById(id: number): Shop | undefined {
  return get<Shop>("SELECT * FROM shops WHERE id = ?", id);
}

export function listServices(shopId: number): Service[] {
  return all<Service>(
    "SELECT * FROM services WHERE shop_id = ? AND active = 1 ORDER BY sort, id",
    shopId,
  );
}

export function getService(shopId: number, key: string): Service | undefined {
  return get<Service>("SELECT * FROM services WHERE shop_id = ? AND key = ?", shopId, key);
}

const ORDER_SELECT = `SELECT o.*, p.name AS printer_name
  FROM orders o LEFT JOIN printers p ON p.id = o.printer_id`;

export function listOrders(
  shopId: number,
  opts: { status?: OrderStatus | "active"; q?: string; limit?: number } = {},
): Order[] {
  const where = ["o.shop_id = ?"];
  const params: any[] = [shopId];
  if (opts.status === "active") {
    where.push("o.status IN ('queued','printing','ready')");
  } else if (opts.status) {
    where.push("o.status = ?");
    params.push(opts.status);
  }
  if (opts.q) {
    where.push("(o.code LIKE ? OR o.customer_name LIKE ? OR o.customer_phone LIKE ?)");
    const like = `%${opts.q}%`;
    params.push(like, like, like);
  }
  const limit = Math.min(opts.limit ?? 100, 500);
  return all<Order>(
    `${ORDER_SELECT} WHERE ${where.join(" AND ")} ORDER BY o.created_at DESC, o.id DESC LIMIT ${limit}`,
    ...params,
  );
}

export function getOrder(shopId: number, id: number): Order | undefined {
  return get<Order>(`${ORDER_SELECT} WHERE o.shop_id = ? AND o.id = ?`, shopId, id);
}

export function getOrderByCode(code: string): Order | undefined {
  return get<Order>(`${ORDER_SELECT} WHERE o.code = ?`, code);
}

export type OrderFileRow = {
  id: number;
  order_id: number;
  kind: string;
  original_name: string;
  mime: string;
  size_bytes: number;
  stored_path: string;
  sort: number;
};

export function listOrderFiles(orderId: number): OrderFileRow[] {
  return all<OrderFileRow>("SELECT * FROM order_files WHERE order_id = ? ORDER BY sort, id", orderId);
}

export function listOrderEvents(orderId: number) {
  return all<{ id: number; from_status: string | null; to_status: string; by_user: string; created_at: string }>(
    "SELECT * FROM order_events WHERE order_id = ? ORDER BY created_at, id",
    orderId,
  );
}

export type ShopStats = {
  todayOrders: number;
  todayRevenue: number;
  todaySheets: number;
  activeQueue: number;
  needsAction: number;
  unpaidAmount: number;
  unpaidCount: number;
  weekRevenue: number;
  printerOnline: number;
  printerTotal: number;
};

export function getStats(shopId: number): ShopStats {
  const today = get<{ n: number; revenue: number; sheets: number }>(
    `SELECT COUNT(*) AS n,
            COALESCE(SUM(CASE WHEN payment_status = 'paid' AND status != 'cancelled' THEN amount ELSE 0 END), 0) AS revenue,
            COALESCE(SUM(CASE WHEN status != 'cancelled' THEN sheets ELSE 0 END), 0) AS sheets
       FROM orders WHERE shop_id = ? AND date(created_at) = date('now','localtime')`,
    shopId,
  );
  const active = get<{ n: number }>(
    "SELECT COUNT(*) AS n FROM orders WHERE shop_id = ? AND status IN ('queued','printing','ready')",
    shopId,
  );
  const unpaid = get<{ n: number; amount: number }>(
    `SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS amount FROM orders
      WHERE shop_id = ? AND payment_status = 'unpaid' AND status != 'cancelled'`,
    shopId,
  );
  const week = get<{ revenue: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS revenue FROM orders
      WHERE shop_id = ? AND payment_status = 'paid' AND status != 'cancelled'
        AND date(created_at) >= date('now','localtime','-6 days')`,
    shopId,
  );
  const printers = get<{ total: number; online: number }>(
    `SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status != 'offline' THEN 1 ELSE 0 END), 0) AS online
       FROM printers WHERE shop_id = ?`,
    shopId,
  );
  return {
    todayOrders: today?.n ?? 0,
    todayRevenue: today?.revenue ?? 0,
    todaySheets: today?.sheets ?? 0,
    activeQueue: active?.n ?? 0,
    needsAction: active?.n ?? 0,
    unpaidAmount: unpaid?.amount ?? 0,
    unpaidCount: unpaid?.n ?? 0,
    weekRevenue: week?.revenue ?? 0,
    printerOnline: printers?.online ?? 0,
    printerTotal: printers?.total ?? 0,
  };
}

export function effortTotals(shopId: number) {
  return all<{ service_label: string; service_key: string; n: number; amount: number; sheets: number }>(
    `SELECT service_key, service_label, COUNT(*) AS n, SUM(amount) AS amount, SUM(sheets) AS sheets
       FROM orders WHERE shop_id = ? AND status != 'cancelled'
      GROUP BY service_key, service_label ORDER BY n DESC`,
    shopId,
  );
}

export type CustomerRow = {
  name: string;
  phone: string;
  orders: number;
  spend: number;
  last_order: string;
  visits_30d: number;
};

export function listCustomers(shopId: number, q?: string): CustomerRow[] {
  const where = ["shop_id = ?", "status != 'cancelled'"];
  const params: any[] = [shopId];
  if (q) {
    where.push("(customer_name LIKE ? OR customer_phone LIKE ?)");
    params.push(`%${q}%`, `%${q}%`);
  }
  return all<CustomerRow>(
    `SELECT customer_name AS name, customer_phone AS phone, COUNT(*) AS orders,
            SUM(amount) AS spend, MAX(created_at) AS last_order,
            SUM(CASE WHEN date(created_at) >= date('now','localtime','-30 days') THEN 1 ELSE 0 END) AS visits_30d
       FROM orders WHERE ${where.join(" AND ")}
      GROUP BY customer_phone, customer_name
      ORDER BY last_order DESC
      LIMIT 200`,
    ...params,
  );
}

export type PaymentRow = {
  id: number;
  order_id: number;
  amount: number;
  method: string;
  status: string;
  reference: string;
  collected_by: string;
  created_at: string;
  code: string;
  service_label: string;
  customer_name: string;
};

export function listPayments(shopId: number, opts: { status?: string } = {}): PaymentRow[] {
  const where = ["p.shop_id = ?"];
  const params: any[] = [shopId];
  if (opts.status === "paid" || opts.status === "unpaid") {
    where.push("p.status = ?");
    params.push(opts.status);
  }
  return all<PaymentRow>(
    `SELECT p.*, o.code, o.service_label, o.customer_name
       FROM payments p JOIN orders o ON o.id = p.order_id
      WHERE ${where.join(" AND ")}
      ORDER BY p.created_at DESC, p.id DESC LIMIT 300`,
    ...params,
  );
}

export function paymentTotals(shopId: number) {
  return get<{ paid: number; unpaid: number; upi: number; counter: number }>(
    `SELECT
        COALESCE(SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END), 0) AS paid,
        COALESCE(SUM(CASE WHEN p.status = 'unpaid' AND o.status != 'cancelled' THEN p.amount ELSE 0 END), 0) AS unpaid,
        COALESCE(SUM(CASE WHEN p.status = 'paid' AND p.method = 'upi' THEN p.amount ELSE 0 END), 0) AS upi,
        COALESCE(SUM(CASE WHEN p.status = 'paid' AND p.method = 'counter' THEN p.amount ELSE 0 END), 0) AS counter
       FROM payments p JOIN orders o ON o.id = p.order_id
      WHERE p.shop_id = ?`,
    shopId,
  ) ?? { paid: 0, unpaid: 0, upi: 0, counter: 0 };
}

export type DaySeries = { day: string; orders: number; revenue: number; sheets: number };

export function dailySeries(shopId: number, days = 14): DaySeries[] {
  const rows = all<DaySeries>(
    `SELECT date(created_at) AS day, COUNT(*) AS orders,
            COALESCE(SUM(CASE WHEN payment_status = 'paid' AND status != 'cancelled' THEN amount ELSE 0 END), 0) AS revenue,
            COALESCE(SUM(CASE WHEN status != 'cancelled' THEN sheets ELSE 0 END), 0) AS sheets
       FROM orders
      WHERE shop_id = ? AND date(created_at) >= date('now','localtime', ?)
      GROUP BY date(created_at) ORDER BY day`,
    shopId, `-${days - 1} days`,
  );
  const map = new Map(rows.map((r) => [r.day, r]));
  const out: DaySeries[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
    out.push(map.get(d) ?? { day: d, orders: 0, revenue: 0, sheets: 0 });
  }
  return out;
}

export function modeSplit(shopId: number) {
  return all<{ mode: string; n: number }>(
    `SELECT mode, COUNT(*) AS n FROM orders WHERE shop_id = ? AND status != 'cancelled' GROUP BY mode`,
    shopId,
  );
}

export type Printer = {
  id: number;
  shop_id: number;
  name: string;
  brand: string;
  model: string;
  connection: string;
  status: string;
  agent_token: string;
  auto_print: number;
  is_default: number;
  last_seen_at: string | null;
};

export function listPrinters(shopId: number): Printer[] {
  return all<Printer>("SELECT * FROM printers WHERE shop_id = ? ORDER BY is_default DESC, id", shopId);
}

export function printerLoad(shopId: number) {
  return all<{ printer_id: number; n: number }>(
    `SELECT printer_id, COUNT(*) AS n FROM orders
      WHERE shop_id = ? AND status IN ('queued','printing') AND printer_id IS NOT NULL
      GROUP BY printer_id`,
    shopId,
  );
}

export function listStaff(shopId: number) {
  return all<{ id: number; name: string; email: string; role: string; active: number; created_at: string }>(
    "SELECT id, name, email, role, active, created_at FROM users WHERE shop_id = ? ORDER BY id",
    shopId,
  );
}

export function nextQueueNo(shopId: number): number {
  const row = get<{ n: number }>("SELECT COALESCE(MAX(queue_no), 0) AS n FROM orders WHERE shop_id = ?", shopId);
  return (row?.n ?? 0) + 1;
}

export function recentCustomer(shopId: number, phone: string) {
  return get<{ n: number; last_order: string }>(
    `SELECT COUNT(*) AS n, MAX(created_at) AS last_order FROM orders WHERE shop_id = ? AND customer_phone = ?`,
    shopId, phone,
  );
}

export { run, nowIso };
