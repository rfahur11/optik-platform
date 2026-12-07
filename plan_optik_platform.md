# 📋 Master Plan: Optik Commercial E-Commerce & Lab Platform
> **Project Target**: optik-platform (`d:\porto\optik-platform`)
> **Status**: 🟢 COMPLETED

## 📌 Tech Stack Baseline & Version Lock
- **Primary Runtime/Framework**: Next.js 16 (App Router, Turbopack) + React 19 + TypeScript 5.x (Verified 2026-12-06; Host Node `v24.21.0`, npm `11.19.0`, pnpm `12.16.1`)
- **Database & ORM**: PostgreSQL 16/17 (Neon free-tier / local Postgres) + Drizzle ORM `0.45.x`
- **Auth, Validation & API Docs**: Better Auth `1.7+`, Zod `v4` (single-source DTOs), offline CLI OpenAPI 3.1 generator (`scripts/generate-openapi.ts` -> `docs/openapi.json` + Bruno/Postman export; no runtime `/api-docs` or `/api/openapi.json`)
- **Styling & Storage**: Tailwind CSS `v4` (`@theme` CSS-first tokens), Lucide Icons, `StorageAdapter` (local filesystem in dev -> free-tier Supabase Storage / Cloudflare R2 in prod)
- **Realtime & Localization**: Serverless-safe `Smart Delta-Sync` fingerprint polling + `BroadcastChannel` + `revalidatePath` (zero WebSockets/SSE); `ID` default with `EN` toggle
- **Payment Architecture**: `PaymentProvider` adapter interface defaulting to `manual_transfer` (proof upload) & `pay_at_branch` (staff-confirmed); Midtrans/Xendit/Stripe deferred behind adapter
- **Anti-Drift Guard**: Active (Next.js 16 async `params`/`searchParams`, React 19 `useActionState`, zero `getServerSideProps`, zero synthetic fallbacks)

---

## 🧭 Pre-Flight Scenario & Lifecycle Gate (5 Questions)
1. **Mutation & Lifecycle**: Customers can create/edit/archive saved prescriptions, update draft carts, upload payment proofs, and resubmit clarified prescriptions; staff/admins can CRUD frames/lenses/coatings, adjust branch inventory, confirm/reject manual payments, verify prescriptions, and advance lab/fulfillment states.
2. **Mode & State Transition**: Multi-tenant white-label isolation uses `tenant_id` on all domain rows and `branch_id` on inventory/fulfillment. Guest cart drafts in `localStorage` merge into PostgreSQL `carts` upon login/checkout via server validation; `orders` lock immutable JSONB price/Rx snapshots so catalog/Rx edits never mutate past orders.
3. **Boundary & Zero States**: Catalog, Rx queue, and order views render explicit **Loading** (skeletons), **Empty** (actionable reset/CTA), and **Error** (retry button) states. Optical inputs enforce integer-hundredth diopter checks (`val * 100 % 25 === 0`), conditional `CYL != 0 => AXIS 1..180`, and zero-stock prevention (`qty_on_hand - qty_reserved >= qty`).
4. **Interruption & Failure**: Checkout requires `Idempotency-Key` and wraps inventory reservation in `SELECT ... FOR UPDATE` transactions. Manual payment proof & Rx uploads use `StorageAdapter` (local FS in dev, signed bucket URLs in prod) via real `<input type="file">` with fail-closed MIME/size checks; expired/cancelled unpaid orders release `qty_reserved` cleanly. Admin/order status updates sync via serverless-safe `Smart Delta-Sync` + `BroadcastChannel` + `revalidatePath`.
5. **Predictive Next-Step**: Bundling manual bank-transfer proof upload, staff payment verification queue, branch pickup workflow, and white-label theme/bank-account settings ensures the platform is immediately demoable and operationally complete without a live payment gateway.

---

## ⚡ Concurrency & Failure Mode Mitigation (Mode 3: Cloud SaaS / PostgreSQL)
- **Inventory Race Condition Defense**: Checkout executes inside `db.transaction`: locks `branch_inventory` rows in deterministic `variant_id` order (`FOR UPDATE`) to prevent deadlocks, asserts `qty_on_hand - qty_reserved >= requested_qty`, and atomically increments `qty_reserved`.
- **Double-Submit & Replay Protection**: `POST /api/v1/checkout` enforces unique `(tenant_id, idempotency_key)` in `orders`; duplicate retries return the existing order idempotently. Future gateway webhooks reserve HMAC-SHA256 + 5-min timestamp replay window + `provider_tx_id` unique constraint.
- **Fail-Closed Payment & Lab Gate**: Lab state `in_lab` is blocked at FSM & service layer unless `payment_status === 'paid'` AND all Rx items have `rx_verification_status === 'approved' | 'not_required'`.
- **BOLA/IDOR Isolation**: All repositories require `{ tenantId, actorUserId, actorRole }` and enforce ownership (`user_id = actorUserId`) for customer endpoints and `assigned_branch_id` / role checks for staff endpoints.

---

## 🏛️ Component & Code Accountability Map
| Target File / Module | Single Responsibility (SRP) | Decoupled Contract | Destruction / Cascading Invariant | 12-Factor Parity |
| :--- | :--- | :--- | :--- | :--- |
| `src/core/optical/*` | Pure optical validation, frame-lens compatibility, pricing math | Pure TypeScript + Zod v4 (`RxInput -> ValidationResult \| PriceBreakdown`) | Zero DB/IO side effects; deterministic across client & server | Identical in local/CI/prod |
| `src/core/state-machines/*` | Order, manual payment, and Rx verification legal state transitions | Pure `assertTransition(from, to, context)` functions | Rejects illegal jumps (e.g., `pending_payment -> in_lab`) fail-closed | Stateless pure module |
| `src/db/schema/*` | PostgreSQL schema, enums, constraints, indexes | Drizzle `pgTable` definitions + SQL migrations | `RESTRICT` delete on referenced frames/Rx; immutable JSONB snapshots on `order_items` | `DATABASE_URL` env-driven |
| `src/db/repositories/*` | Tenant- & role-scoped database reads/writes | Explicit `{ tenantId, actor }` parameter objects | Transactional rollback leaves zero partial orders or dangling stock locks | Pooled `pg` client |
| `src/services/payment/*` | `PaymentProvider` interface + `ManualTransferProvider` / `PayAtBranchProvider` | `initiatePayment()`, `submitProof()`, `confirmPayment()`, `handleWebhook()` | Manual confirmation & expiry cleanly adjust `qty_reserved` atomically | Provider selected via `tenant` config / `.env` |
| `src/services/storage/*` | `StorageAdapter` interface + `LocalFsStorageAdapter` (dev) & `BucketStorageAdapter` (R2/Supabase prod) | `(tenantId, kind, file/mime, size) -> { url/putUrl, key }` & `getSignedReadUrl(key)` | Private access only; fail-closed MIME/size bounds; view audit logged | `STORAGE_DRIVER` + `S3_*` / `SUPABASE_*` env vars |
| `src/app/api/v1/*` | HTTP DTO validation, auth/RBAC enforcement, JSON error envelopes | Compiled Zod v4 DTO schemas (reused offline by `scripts/generate-openapi.ts`) | Rejects unknown fields upfront (`400`/`401`/`403`) before touching services | Stateless Next.js Route Handlers |

---

## 🛡️ Domain Expert Lifecycle Checklists (Backend B1–B8 & Frontend M1–M8)
*(Scope Tier: 🔴 Greenfield / Core — Full Backend & Web Frontend Checklists; AI/ML N/A)*

- [ ] **B1 Concurrency & Race Condition Defense**: `SELECT ... FOR UPDATE` in deterministic order on `branch_inventory` during checkout; atomic `qty_reserved` release on cancel/expiry.
- [ ] **B2 Idempotency & Deduplication**: `Idempotency-Key` enforcement on `POST /api/v1/checkout` and `provider_tx_id` uniqueness on `payments`.
- [ ] **B3 Failure Modes & Circuit Breakers**: Fail-closed `PaymentProvider` & `StorageService` checks; explicit error envelopes without synthetic fallbacks; payment-proof upload rollback handling.
- [ ] **B4 Telemetry & Audit Logging**: `audit_logs` records all Rx document views, Rx verification decisions, and manual payment confirmations with actor ID and timestamp.
- [ ] **B5 Schema Migration & Rollback Strategy**: Versioned Drizzle SQL migrations (`drizzle/`) + idempotent `scripts/seed.ts`.
- [ ] **B6 Auth & Entity Access Guard**: Better Auth session + RBAC (`customer`, `optometrist`, `branch_staff`, `tenant_admin`, `super_admin`) + strict `(tenant_id, user_id)` BOLA scoping.
- [ ] **B7 API Data Contracts & Validation**: Zod v4 strict DTO schemas as single source of truth + offline CLI `npm run openapi:generate` outputting `docs/openapi.json` and Bruno/Postman collection (zero runtime `/api-docs` surface).
- [ ] **B8 Connection Pool & Resource Exhaustion**: Singleton pooled `pg` client (`max` pool bounds), S3 upload size/MIME limits (10MB, image/PDF only).
- [x] **M1 Offline-First & Cache Synchronization**: N/A - Web SaaS storefront/admin architecture; guest cart drafts only held in `localStorage` until authenticated DB merge (strictly no offline business entity DB).
- [x] **M2 Tactile Merchant Modernism UX**: N/A - Dedicated `tactile-merchant-design-system` is scoped to `weboz`; this project uses `ui-ux-pro-max` clean optical commerce tokens with zero emojis and Lucide vector icons.
- [ ] **M3 Reactive State Management**: URL-synced catalog filters, deterministic wizard state reducer, Server Actions / typed fetch mutations, and serverless-safe `Smart Delta-Sync` + `BroadcastChannel` + `revalidatePath` for near-real-time order/lab/Rx updates.
- [ ] **M4 Frame Rate Budget & Rendering**: RSC catalog pagination, Next.js `Image` optimization (`remotePatterns`) with zero-CLS explicit aspect ratios, lazy-loaded admin Rx viewer.
- [ ] **M5 Zero, Empty, & Error Boundary States**: Explicit Loading skeletons, Empty states with recovery CTAs, Error retry banners, `ID` default with `EN` toggle, and human-friendly labels (zero raw enums or internal dev terms on guest pages).
- [ ] **M6 Input Validation & Sanitization**: Real-time optical bounds (`SPH`, `CYL`, `AXIS`, `ADD`, `PD`) synced with `core/optical/rx-validator.ts`.
- [ ] **M7 Adaptive & Responsive Layout**: Responsive mobile-first storefront, lens wizard drawer/stepper, and desktop split-pane optometrist Rx verification view.
- [ ] **M8 Local Storage & State Persistence**: `localStorage` restricted strictly to guest cart draft & UI preferences; all saved Rx, orders, and staff configs persist in PostgreSQL.

---

## 🚀 Vertical Slicing Implementation Phases

### Phase 1: Foundation, Database Schema, Auth & API Docs
- [x] **1.1 Bootstrap Project & Local Infrastructure**: Initialize Next.js 16 + React 19 + TypeScript + Tailwind CSS v4 + Vitest + lightweight local Postgres/Neon `.env.example` (zero heavy MinIO/Redis setup), `AGENTS.md`, `SYSTEM_STATE.md`, and `docs/architecture.md`. *(Verify: `npm run typecheck && npm run build`)*
- [x] **1.2 Multi-Tenant Schema, Migrations & Seed**: Implement Drizzle PostgreSQL schema (`tenants`, `branches`, `users`, `products`, `frame_specs`, `product_variants`, `branch_inventory`, `lens_packages`, `lens_coatings`, `contact_lens_specs`, `prescriptions`, `carts`, `orders`, `payments`, `order_status_events`, `audit_logs`, `appointments`), generate initial migration, and create `scripts/seed.ts`. *(Verify: `npx drizzle-kit migrate && npm run seed`)*
- [x] **1.3 Auth, RBAC, Tenant Resolver & Offline OpenAPI CLI**: Configure Better Auth (`v1.7+`) with PostgreSQL + role/branch session context, BOLA helper middleware, `src/schemas/` Zod v4 DTO registry, `scripts/generate-openapi.ts` (`npm run openapi:generate` -> `docs/openapi.json` + `docs/postman-collection.json` / Bruno export), and `docs/api_specification.md`. *(Verify: `npm run openapi:generate` emits valid OpenAPI 3.1 `docs/openapi.json` with zero runtime `/api-docs` or `/api/openapi.json` routes)*

### Phase 2: Pure Optical Engine & Storefront Catalog
- [x] **2.1 Optical Validation, Compatibility & Pricing Engine**: Implement `src/core/optical/` (`rx-validator.ts`, `compatibility.ts`, `pricing.ts`) and `src/core/state-machines/` (`order-fsm.ts`, `rx-review-fsm.ts`) with full boundary unit tests. *(Verify: `npx vitest run tests/unit/optical.test.ts`)*
- [x] **2.2 Faceted Storefront Catalog (`/frames`)**: Implement `GET /api/v1/catalog/frames` with PostgreSQL filtering (face shape, material, rim type, gender, width, price, branch stock) and responsive RSC storefront with URL-synced filters and Tri-State Loading/Empty/Error UI. *(Verify: `npx vitest run tests/integration/catalog.test.ts`)*
- [x] **2.3 Frame Detail Page & 4-Step Lens/Rx Wizard (`/frames/[slug]`)**: Implement `POST /api/v1/optical/validate-configuration`, millimeter frame dimension diagram (`lens_width - bridge - temple`, `lens_height`), and interactive 4-step wizard (Usage -> Index -> Coatings -> Rx Entry/Upload/Later). *(Verify: Playwright or Vitest component + API contract check passes)*

### Phase 3: Private Rx Storage, Cart & Manual-First Checkout
- [x] **3.1 Private `StorageAdapter` & Prescription Wallet API**: Implement `StorageAdapter` (`LocalFsStorageAdapter` for dev, R2/Supabase-ready interface for prod, MIME/size bounds), `POST /api/v1/prescriptions/upload`, and `/api/v1/prescriptions` CRUD with real `<input type="file">` picker and strict user/tenant BOLA checks. *(Verify: `npx vitest run tests/integration/prescriptions.test.ts`)*
- [x] **3.2 Cart Persistence & Contact Lens Configurator**: Implement DB-backed `/api/v1/cart` + guest draft merge, `/contact-lenses` product configurator (OD/OS boxes, BC/DIA/SPH/CYL/AXIS), and `/cart` summary view. *(Verify: `npx vitest run tests/integration/cart.test.ts`)*
- [x] **3.3 Payment Adapter Interface & Atomic Manual Checkout**: Implement `PaymentProvider` interface with `ManualTransferProvider` (bank instructions + proof upload `POST /api/v1/orders/[id]/payment-proof`) and `PayAtBranchProvider`, `POST /api/v1/checkout` (`FOR UPDATE` inventory reservation + `Idempotency-Key` + immutable snapshots), and future gateway webhook scaffold (`/api/webhooks/payment/[provider]`). *(Verify: `npx vitest run tests/integration/checkout-concurrency.test.ts`)*

### Phase 4: Customer Portal, Optometrist Verification & Lab Fulfillment
- [x] **4.1 Customer Account & Tracking Portal (`/account`)**: Build saved Prescription Wallet, Order Status Tracker (with `Smart Delta-Sync` + `BroadcastChannel` updates and human-friendly `ID`/`EN` labels), Rx Clarification Re-submit flow, and optional Branch Eye-Exam Appointment booking (`/api/v1/appointments`). *(Verify: `npx vitest run tests/integration/account.test.ts`)*
- [x] **4.2 Optometrist Rx Verification Queue (`/admin/rx-queue`)**: Build role-guarded split-pane verifier (signed Rx document viewer + entered OD/OS values + compatibility alerts), `Approve` / `Needs Clarification` / `Reject` actions, `Smart Delta-Sync` + `revalidatePath`, and `audit_logs` recording. *(Verify: `npx vitest run tests/integration/rx-verification.test.ts`)*
- [x] **4.3 Staff Payment Confirmation & Lab Pipeline (`/admin/orders`)**: Build manual payment review (view proof -> confirm/reject), lab progression (`in_lab -> qc_passed -> ready_for_pickup | shipped -> completed`) with `Smart Delta-Sync` + `BroadcastChannel` + `revalidatePath`, branch inventory deduction/release, and `ShippingProvider` adapter hook. *(Verify: `npx vitest run tests/integration/fulfillment.test.ts`)*

### Phase 5: White-Label Packaging, Security Hardening & E2E QA
- [x] **5.1 White-Label Storefront & Catalog Admin (`/admin/settings`, `/admin/catalog`)**: Build tenant theme token editor (`--color-brand-*`), store currency/tax/bank-account config, branch & inventory CRUD, and dynamic CSS variable injection in root layout. *(Verify: `npx vitest run tests/integration/tenant-config.test.ts`)*
- [x] **5.2 End-to-End QA, Security Audit & Commercial Packaging**: Run Playwright E2E suite (browse -> lens wizard -> manual checkout -> payment proof -> staff confirm -> optometrist approve -> lab complete), BOLA/security tests, production `Dockerfile`, update `SYSTEM_STATE.md` & `docs/api_specification.md`, and author buyer onboarding `README.md`. *(Verify: `npm run test && npm run build` exits 0)*

---

## 🔄 Upgrade Sprint: `hotel-pms` & `resto-pms` Pattern Integration
- [x] **U1.1 Design System, TopNavProgress & Cookie-Synced Bilingual Context (`ID`/`EN`)**: Port `#FAF8F5`/`#14532D`/`#F5EFE6` editorial palette, `2.5px` `TopNavProgress` (`<Suspense>`-wrapped), and cookie-synced `ID`/`EN` `I18nProvider` across `layout.tsx`, `SiteHeader.tsx`, and `page.tsx` with zero raw DB enums or hydration flicker. *(Verify: `npm run typecheck && npm run build`)*
- [x] **U2.1 Serverless `Smart Delta-Sync` & `LabJobs` Schema**: Add `lab_jobs` table + Drizzle migration, `src/services/sync.ts` (`getSyncPulse()` `<100B`), `GET /api/sync/pulse`, `useServerlessLiveSync` (`isInputOrModalFocused()`), `ToastContainer`, and `lab-job-fsm.ts`. *(Verify: `npx drizzle-kit migrate && npm run test`)*
- [x] **U3.1 Storefront Polish, Lens Wizard & BOLA `/orders/[code]` Tracker**: Align `/frames`, `/frames/[slug]` wizard, `/cart`, `/checkout`, and build BOLA-guarded `/orders/[code]` tracker with WebP proof upload and Rx clarification re-submit. *(Verify: `npm run test`)*
- [x] **U4.1 Staff Username Auth, `/admin/catalog` CRUD & Lab Pipeline**: Add username-based staff sign-in (`ADMIN`, `OPTOMETRIST`, `LAB_STAFF`, `SALES_STAFF`), `/admin/catalog` CRUD with active-order delete guard, and `/admin/orders` `LabJobs` edging/QC workflow. *(Verify: `npm run test`)*
- [x] **U5.1 Commercial Seed, OpenAPI 3.1 CLI & Full Verification**: Expand idempotent `scripts/seed.ts` (multi-branch frames/lenses/coatings/contact lenses/active lab jobs), regenerate `docs/openapi.json` via `npm run openapi:generate`, and run full `npm run typecheck && npm run test && npm run build`. *(Verify: all checks exit 0)*
