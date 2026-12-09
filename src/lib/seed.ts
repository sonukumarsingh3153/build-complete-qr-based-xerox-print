import { getDb, all, get, run, nowIso } from "./db";
import { hashPassword } from "./password";
import { calcPrice } from "./pricing";

const SERVICES = [
  { key: "id_card", label: "ID Card Copy", description: "Employee or student ID, front and back arranged on one sheet.", price_mono: 15, price_colour: 25, arrange: "pair", sort: 1 },
  { key: "document", label: "Document Print", description: "Notes, forms and letters from photos or PDFs, auto straightened.", price_mono: 4, price_colour: 12, arrange: "page", sort: 2 },
  { key: "aadhaar", label: "Aadhaar", description: "Aadhaar front and back, cropped and laid out at 100%.", price_mono: 15, price_colour: 25, arrange: "pair", sort: 3 },
  { key: "pan", label: "PAN Card", description: "PAN card copy, cropped to the card edge.", price_mono: 15, price_colour: 25, arrange: "pair", sort: 4 },
  { key: "voter", label: "Voter ID", description: "Voter ID front and back on a single A4 sheet.", price_mono: 15, price_colour: 25, arrange: "pair", sort: 5 },
  { key: "photo", label: "Photo Print", description: "Passport and stamp size photos, 4 per A4 sheet.", price_mono: 20, price_colour: 30, arrange: "photo", sort: 6 },
];

const PRINTERS = [
  { name: "Counter HP", brand: "HP", model: "LaserJet Pro M404dn", connection: "USB", status: "idle", is_default: 1 },
  { name: "Back Canon", brand: "Canon", model: "imageCLASS MF242dw", connection: "Network", status: "printing", is_default: 0 },
  { name: "Colour Epson", brand: "Epson", model: "L3250", connection: "Wi-Fi", status: "offline", is_default: 0 },
];

const CUSTOMERS = [
  ["Aarav Mehta", "9811023456", "id_card", "colour", "single", 1, 1, "collected", "upi"],
  ["Priya Nair", "9820045678", "document", "mono", "double", 2, 4, "collected", "counter"],
  ["Rohit Kumar", "9873456789", "aadhaar", "mono", "single", 1, 1, "collected", "counter"],
  ["Sana Sheikh", "9911022334", "pan", "mono", "single", 2, 2, "ready", "upi"],
  ["Vikram Singh", "9955667788", "document", "mono", "double", 1, 6, "printing", "counter"],
  ["Neha Gupta", "9818976543", "photo", "colour", "single", 1, 1, "ready", "upi"],
  ["Imran Ali", "9899123450", "id_card", "mono", "single", 1, 1, "queued", "counter"],
  ["Kavya Reddy", "9765432109", "voter", "colour", "single", 1, 1, "printing", "upi"],
  ["Deepak Yadav", "9887654321", "document", "mono", "single", 3, 3, "queued", "counter"],
  ["Farhan Khan", "9933445566", "aadhaar", "colour", "single", 1, 1, "collected", "upi"],
  ["Meera Joshi", "9871234509", "pan", "mono", "single", 1, 1, "cancelled", "counter"],
  ["Ankit Sharma", "9812340987", "document", "mono", "double", 1, 8, "collected", "upi"],
  ["Pooja Bhatt", "9955223344", "photo", "colour", "single", 2, 2, "collected", "counter"],
  ["Suresh Rao", "9845001122", "id_card", "colour", "single", 1, 1, "collected", "upi"],
] as const;

function code(n: number) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  let x = n * 7919 + 104729;
  for (let i = 0; i < 5; i++) {
    s += alphabet[x % alphabet.length];
    x = Math.floor(x / 3) + 97;
  }
  return `PD-${s}`;
}

export function ensureSeeded() {
  const db = getDb();
  const existing = get<{ n: number }>("SELECT COUNT(*) AS n FROM shops");
  if (existing && existing.n > 0) return;

  const shop = run(
    `INSERT INTO shops (name, slug, owner_name, phone, address, upi_id, plan, plan_status, plan_renews_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    "Sharma Xerox & Digital",
    "sharma-xerox",
    "Rakesh Sharma",
    "+91 98765 43210",
    "Shop 14, Sector 18 Market, Noida",
    "sonusinghbihar@ybl",
    "Shop Pro",
    "active",
    new Date(Date.now() + 21 * 864e5).toISOString().slice(0, 10),
  );
  const shopId = Number(shop.lastInsertRowid);

  run(
    `INSERT INTO users (shop_id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)`,
    shopId,
    "Rakesh Sharma",
    "admin@printdesk.in",
    hashPassword("printdesk123"),
    "owner",
  );
  run(
    `INSERT INTO users (shop_id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)`,
    shopId,
    "Pooja Verma",
    "pooja@printdesk.in",
    hashPassword("staff1234"),
    "staff",
  );
  run(
    `INSERT INTO users (shop_id, name, email, password_hash, role) VALUES (NULL, ?, ?, ?, ?)`,
    "Platform Admin",
    "super@printdesk.in",
    hashPassword("super1234"),
    "super",
  );

  for (const s of SERVICES) {
    run(
      `INSERT INTO services (shop_id, key, label, description, price_mono, price_colour, arrange, sort)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      shopId, s.key, s.label, s.description, s.price_mono, s.price_colour, s.arrange, s.sort,
    );
  }

  for (const p of PRINTERS) {
    run(
      `INSERT INTO printers (shop_id, name, brand, model, connection, status, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      shopId, p.name, p.brand, p.model, p.connection, p.status, p.is_default,
    );
  }

  const printers = all<{ id: number }>("SELECT id FROM printers WHERE shop_id = ? ORDER BY id", shopId);
  const rates = new Map(SERVICES.map((s) => [s.key, s]));

  CUSTOMERS.forEach((c, i) => {
    const [name, phone, serviceKey, mode, sides, copies, pages, status, payMethod] = c;
    const svc = rates.get(serviceKey)!;
    const price = calcPrice(svc, { mode: mode as "mono" | "colour", sides: sides as "single" | "double", copies, pages });
    const created = new Date(Date.now() - (CUSTOMERS.length - i) * 5.5 * 36e5);
    const stamp = created.toISOString().replace("T", " ").slice(0, 19);
    const paid = status === "collected" || (status === "ready" && i % 2 === 0);
    const order = run(
      `INSERT INTO orders (shop_id, code, queue_no, service_key, service_label, customer_name, customer_phone,
        mode, sides, copies, pages, sheets, amount, payment_method, payment_status, status, printer_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      shopId, code(i + 1), i + 1, serviceKey, svc.label, name, phone,
      mode, sides, copies, pages, price.sheets, price.amount, payMethod,
      paid ? "paid" : "unpaid", status,
      status === "queued" || status === "cancelled" ? null : printers[i % printers.length].id,
      stamp, stamp,
    );
    const orderId = Number(order.lastInsertRowid);
    run(
      `INSERT INTO payments (shop_id, order_id, amount, method, status, reference, collected_by, created_at, settled_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      shopId, orderId, price.amount, payMethod, paid ? "paid" : "unpaid",
      payMethod === "upi" && paid ? "UPI ref " + code(i + 30) : "",
      paid ? "Rakesh Sharma" : "", stamp, paid ? stamp : null,
    );
    run(
      `INSERT INTO order_events (order_id, from_status, to_status, by_user, created_at) VALUES (?, ?, ?, ?, ?)`,
      orderId, null, "queued", "Customer", stamp,
    );
    if (status !== "queued") {
      run(
        `INSERT INTO order_events (order_id, from_status, to_status, by_user, created_at) VALUES (?, ?, ?, ?, ?)`,
        orderId, "queued", status, "Pooja Verma", stamp,
      );
    }
  });

  db.exec("PRAGMA optimize");
}

if (process.argv[1] && process.argv[1].endsWith("seed.ts")) {
  ensureSeeded();
  const count = get<{ n: number }>("SELECT COUNT(*) AS n FROM orders");
  console.log(`Seeded. Orders in database: ${count?.n ?? 0} · ${nowIso()}`);
}
