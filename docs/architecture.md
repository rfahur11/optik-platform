# Architecture — Optik Platform

## High-Level Flow
```mermaid
flowchart LR
    UI["Next.js 16 Storefront & /admin (#FAF8F5 / #14532D)"] --> API["Route Handlers + Zod v4 DTOs"]
    UI <--> Sync["Smart Delta-Sync (/api/sync/pulse + BroadcastChannel)"]
    API --> Core["Pure Optical Engine & FSMs (Order, Rx, LabJob)"]
    API --> Repo["Tenant/Branch-Scoped Drizzle Repositories"]
    Repo --> PG["PostgreSQL (Neon / Local)"]
    API --> Storage["StorageAdapter (Local Private FS / R2 / Supabase + WebP)"]
    API --> Pay["PaymentProvider (Manual Transfer / Pay at Branch / Gateway Stubs)"]
```

## Key Failure Modes & Guards
- **Inventory Race**: `SELECT ... FOR UPDATE` in deterministic `variant_id` order during checkout (`branch_inventory`).
- **Double Submit**: Unique `(tenant_id, idempotency_key)` on `orders`.
- **Fail-Closed Lab Gate**: `lab_jobs` cannot enter `lab_edging` unless `paymentStatus === "paid"` and `rxVerificationStatus` is `"approved"` or `"not_required"`.
- **BOLA/IDOR & Health Data Privacy**: Explicit `{ tenantId, userId, role }` on repositories; guest `/orders/[code]` gated by HMAC-signed `optik_tracker` cookie; private Rx scans served via `/api/files/[...key]` with `RX_VIEWED` audit logging.
- **Serverless Sync**: `<100B` `GET /api/sync/pulse` fingerprint check + `visibilitychange` + `isInputOrModalFocused()` guard + `BroadcastChannel` (`zero WebSockets`).
