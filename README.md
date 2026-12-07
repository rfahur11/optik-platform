# Optik Platform

Commercial multi-branch optical e-commerce & lab fulfillment platform built with **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **PostgreSQL + Drizzle ORM**, **Better Auth**, and **Zod v4**.

## Quickstart
1. Copy environment template:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies & push schema:
   ```bash
   npm install --legacy-peer-deps
   npm run db:migrate
   npm run seed
   ```
3. Generate offline OpenAPI 3.1 & Postman specs:
   ```bash
   npm run openapi:generate
   ```
4. Run development server:
   ```bash
   npm run dev
   ```

## White-Label Configuration
- **Theme & Commerce**: Customize store name, `--color-brand-*` tokens, currency (`IDR`/`USD`/`SGD`), tax rate, and bank transfer accounts in `/admin/settings`.
- **Storage**: `STORAGE_DRIVER="local"` in dev (`./storage/uploads`); swap to Cloudflare R2 or Supabase Storage in production.
- **Payments**: Defaults to `manual_transfer` (proof upload) and `pay_at_branch`. Plug in Midtrans, Xendit, or Stripe via `src/services/payment/payment.adapter.ts`.
