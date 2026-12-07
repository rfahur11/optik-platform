# Optik Platform — Project AI Constraints

- **Stack**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Drizzle ORM, PostgreSQL (Neon / local), Better Auth, Zod v4.
- **Optical Invariants**:
  - `SPH`/`CYL`/`ADD` must be multiples of `0.25` (checked via integer hundredths).
  - `CYL !== 0` requires `AXIS` in `1..180`; `CYL === 0` forces `AXIS = null`.
  - `in_lab` transitions are blocked unless `payment_status === 'paid'` and `rx_verification_status` is `'approved'` or `'not_required'`.
- **Security & Persistence**:
  - All queries must be scoped by `tenant_id` (and `user_id` or `branch_id` per role).
  - Never use `localStorage` as the primary database for business entities.
  - Zero synthetic fallback data in catch blocks.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
