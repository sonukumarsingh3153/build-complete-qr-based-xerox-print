# PrintDesk — QR Xerox print automation

## Goal and users
A QR-first print ordering system for Indian Xerox / DTP shops. Customers scan the shop QR, pick a
service (ID card, Aadhaar, PAN, Voter ID, document, photo), upload photos or PDFs, and get an
auto-cropped A4 print-ready PDF with a live price. Shop owners and staff run everything from a dark
"Queue Desk" console: live queue, payments, customers, reports, printers.

"Working" means: a customer can place a real order from a phone in the browser and it appears in the
shop's queue with a generated A4 PDF; the shop can advance it from queued → printing → ready →
collected, and the payment, customer record and report numbers all come from the database.

## Scope
In scope for Phase 1: multi-tenant data model (shop, users, services, orders, files, payments,
printers), shop login with tenant isolation, customer QR ordering with upload + auto-processing
(crop, B&W, front/back arrangement, A4 PDF), UPI/counter payment choice, order tracking, shop admin
dashboard (live queue, orders, customers, payments, reports, printers, QR poster, staff).

Out of scope until later phases: Windows print agent binary, super-admin multi-shop console,
subscription billing, WhatsApp/SMS notifications, cPanel deployment guide.

## Architecture
- Next.js 16 App Router + React 19 + Tailwind 4. Server Components for reads, server actions and
  route handlers for writes; one design system in `globals.css`.
- SQLite through Node's built-in `node:sqlite` (`data/printdesk.db`). WAL mode, parameterised SQL,
  every tenant-scoped query filters on `shop_id`. Swappable for Postgres later because all access
  goes through `src/lib/db.ts` and the query modules.
- Uploads and generated PDFs: `data/uploads/<order-id>/`, served only through authenticated route
  handlers or a customer's order code.
- Processing: `sharp` (EXIF rotate, auto-trim crop, grayscale, JPEG re-encode) + `pdf-lib` (A4
  sheets, 2-up ID-card arrangement, duplex pairing). Runs synchronously on order submit.
- Auth: scrypt password hash + HMAC-signed httpOnly session cookie; role (`owner` / `staff`) and
  `shopId` inside the session; a middleware-free guard in `src/lib/auth.ts`.
- Pricing rule lives on the server (`src/lib/pricing.ts`); the client only displays what the server
  computed for the chosen options.
- Printers: records + queue assignment; a print agent will poll `/api/agent/queue` with a shop token
  in Phase 2 (token column already present).

## Risks and assumptions
- Shared cPanel hosting has no Node runtime for the processing step; Phase 3 splits processing into
  an external service. The PDF generator is isolated in `src/lib/pdf.ts` for that reason.
- Real printers (HP/Canon/Epson/Brother) cannot be exercised here; printer health is derived from
  agent heartbeats and is shown honestly as "No agent" until one connects.
- No card/UPI collection gateway is wired; UPI shows the shop's UPI ID and the payment stays
  `unpaid` until staff mark it received (counter) or a gateway is added.
- Single currency (INR), single language (English), one page size (A4).

## Phase 1: Order desk vertical slice
Goal: a real order from the customer QR page to the shop's live queue, with a printed-ready PDF.

- [x] Design system: Queue Desk tokens (dark console, green accent), type scale, components
- [x] SQLite schema + seed (one shop, six services, three printers, staff, sample orders)
- [x] Shop login, signed session, tenant-scoped queries
- [x] Customer flow `/s/[slug]`: service, upload, auto-process preview, mode/sides/copies, live price, payment, confirm
- [x] Auto-processing to A4 PDF (crop, grayscale, front/back 2-up) and customer tracking page
- [x] Admin: dashboard, live queue, order detail with status actions, customers, payments, reports, printers, QR poster
- [x] Verified: `npm run build`, API end-to-end order check, browser check at 390 px and 1280 px

Acceptance: scanning the shop QR (or opening `/s/sharma-xerox`) places an order that appears in
`/admin` with a downloadable A4 PDF, correct price and payment state, and can be moved through the
queue.

## Phase 2: Print agent and printer automation
Goal: orders print without a human in the middle.

- [ ] Signed agent token per shop + `/api/agent/queue`, `/api/agent/ack`, heartbeat endpoints
- [ ] Node print agent (`agent/print-agent.mjs`) with Windows PowerShell `Start-Process -Verb PrintTo`
      adapters for HP/Canon/Epson/Brother, retries, and local spool folder
- [ ] Printer health panel fed by real heartbeats; assign printer per order; auto-print toggle
- [ ] Order PDFs watermarked/optimised for duplex and colour modes

Acceptance: run the agent on a Windows machine with the shop token and a queued order leaves the
spooler without anyone pressing Print in the dashboard.

## Phase 3: Multi-shop, staff roles and subscriptions
Goal: run several shops from one account.

- [ ] Super-admin console: shops, plan, usage, suspend, impersonate support view
- [ ] Staff invites, per-role permissions (queue only, reports only, pricing)
- [ ] Subscription plans and invoices; trial expiry gates printing, not record keeping
- [ ] Analytics per shop (orders/day, revenue, service mix, colour share)

Acceptance: a super admin sees every shop's live counters and can suspend a shop; a staff login can
advance the queue but cannot change prices.

## Phase 4: Production hardening and cPanel
Goal: deployable to shared hosting with an external print service.

- [ ] Postgres adapter + migrations for cPanel MySQL/Postgres; storage abstraction (local/S3)
- [ ] External processing service contract (upload → PDF URL) and retry queue
- [ ] Rate limiting, upload validation, document retention policy (auto-delete after 7 days)
- [ ] Backups, audit log of status changes, uptime checks

Acceptance: the same app runs with `DATABASE_URL` set to Postgres, and uploaded documents disappear
after the retention window.
