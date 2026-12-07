# SYSTEM_STATE.md — Optik Platform

- **Status**: Production-Ready (Initial Build + `hotel-pms`/`resto-pms` Upgrade Sprint Complete)
- **Active Plan**: `plan_optik_platform.md` (All Phases Complete)
- **Tech Stack**: Next.js 16.5.0 (Turbopack), React 19, TypeScript, Tailwind CSS v4 (`#FAF8F5` / `#14532D` / `#F5EFE6`), Vitest 3.2.7, PostgreSQL + Drizzle ORM `0.45.x`, Better Auth `1.7+` (`username` plugin), Zod v4.

## Component & Code Map
| Path | Responsibility |
| :--- | :--- |
| `src/core/optical/` | Pure Rx validator (`SPH`/`CYL`/`AXIS`/`ADD`/`PD`), frame-lens compatibility, minor-unit pricing |
| `src/core/state-machines/` | `order-fsm.ts`, `rx-review-fsm.ts`, & `lab-job-fsm.ts` (fail-closed `paid` + `approved` Rx + QC checks) |
| `src/db/schema/` | 20-table PostgreSQL Drizzle schema (`lab_jobs`, `users.username`, `orders.updated_at`) + migrations `0000`–`0002` |
| `src/services/sync.ts` & `src/hooks/useServerlessLiveSync.ts` | Compact `<100B` `/api/sync/pulse`, `isInputOrModalFocused()` guard, `BroadcastChannel`, `ToastContainer` |
| `src/services/storage/` | `StorageAdapter` (`LocalFsStorageAdapter` private FS dev, bucket-ready prod) + `/api/files/[...key]` |
| `src/services/payment/` | `PaymentProvider` (`ManualTransferProvider`, `PayAtBranchProvider`, HMAC webhook verifier) |
| `src/lib/i18n.ts` & `src/components/providers/I18nProvider.tsx` | Cookie-synced `ID` default / `EN` toggle without hydration flicker |
| `src/components/ui/TopNavProgress.tsx` | `2.5px` top route navigation progress bar |
| `src/app/(storefront)/` | `/`, `/frames`, `/frames/[slug]` 4-step wizard, `/contact-lenses`, `/cart`, `/checkout`, `/orders/[code]` BOLA tracker |
| `src/app/(admin)/admin/` | `/admin/login` (username), `/admin/catalog` (CRUD + active-order guard), `/admin/rx-queue`, `/admin/orders` (`LabJobs`), `/admin/settings` |
| `scripts/` | Idempotent `seed.ts` & offline `generate-openapi.ts` (`docs/openapi.json` + `docs/postman-collection.json`) |
