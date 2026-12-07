# API Specification — Optik Platform

All endpoints are validated by Zod v4 DTOs in `src/schemas/`. Generate `docs/openapi.json` and `docs/postman-collection.json` offline via:
```bash
npm run openapi:generate
```
*(No public `/api-docs` web UI is exposed.)*

| Method & Route | Auth Scope | Primary Purpose |
| :--- | :--- | :--- |
| `GET /api/sync/pulse` | Public / Tenant | Compact `<100B` Smart Delta-Sync fingerprint |
| `GET /api/files/[...key]` | Owner / Staff / Tracker Cookie | Serve private Rx scans & payment proofs (`RX_VIEWED` audited) |
| `GET /api/v1/catalog/branches` | Public | Active tenant branches & bank transfer accounts |
| `POST /api/v1/optical/validate-configuration` | Public / Customer | Validate frame, lens, coatings, and Rx compatibility |
| `POST /api/v1/prescriptions` | Customer | Save optical prescription to wallet |
| `POST /api/v1/checkout` | Customer (`Idempotency-Key`) | Atomic `FOR UPDATE` reservation, order snapshot & `lab_jobs` creation |
| `POST /api/v1/orders/[id]/verify` | Public | Verify email/phone & issue `optik_tracker` HTTP-only cookie |
| `GET /api/v1/orders/[id]` | Owner / Staff / Tracker Cookie | BOLA-safe order, Rx & lab progress lookup |
| `POST /api/v1/orders/[id]/payment-proof` | Owner / Tracker Cookie | Attach manual transfer proof (`multipart` or `proofFileKey`) |
| `POST /api/v1/orders/[id]/rx-clarify` | Owner / Tracker Cookie | Resubmit clarified OD/OS Rx & file |
| `POST /api/v1/admin/auth/login` | Staff | Username/email Better Auth sign-in |
| `GET/POST /api/v1/admin/catalog/frames` | Staff / Admin | List & create frames + branch stock |
| `PATCH/DELETE /api/v1/admin/catalog/frames/[id]` | Admin / Staff | Adjust stock or safely archive/delete (blocked on active orders) |
| `PATCH /api/v1/admin/order-items/[id]/rx-verify` | Optometrist / Admin | Approve, request clarification, or reject Rx |
| `GET /api/v1/admin/lab-jobs` | Staff / Lab / Optometrist | List optical lab queue |
| `PATCH /api/v1/admin/lab-jobs/[id]/transition` | Lab / Staff / Admin | Advance lab stage (`lab_edging -> qc_passed -> ready_for_pickup_or_shipped -> completed`) |
