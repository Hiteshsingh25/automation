# WaFlow SaaS — Multi-Tenant WhatsApp Automation Platform (Phase 1 MVP)

Configurable multi-tenant AI + workflow assistant platform with a local **Demo / Simulator** (no Meta WhatsApp Cloud API credentials required in Phase 1).

## Stack
- **Frontend & API:** Next.js 16 (App Router, TypeScript), Tailwind CSS v4
- **Database & ORM:** PostgreSQL + Prisma (`prisma/schema.prisma`)
- **Validation & Auth:** Zod + signed HTTP-only JWT session cookies (`jose`) + `bcryptjs`
- **AI Provider Abstraction:** Server-side `OpenAIProvider` and grounded `MockAIProvider` (`DEMO_MODE=true`)
- **Tests:** Vitest (`tests/tenant-isolation.test.ts`, `tests/bot-and-workflows.test.ts`)

## Local Setup

1. **Configure `.env` from `.env.example`:**
   ```bash
   cp .env.example .env
   ```
   Set `DATABASE_URL` to your local PostgreSQL database (for example `postgresql://postgres:YOUR_PASSWORD@localhost:5432/whatsapp_saas`) and set a random `AUTH_SECRET` (at least 16 characters).
   Leave `OPENAI_API_KEY=""` with `DEMO_MODE="true"` to run with the grounded mock provider, or add an `OPENAI_API_KEY` for live OpenAI completions.

2. **Create database tables & seed demo data:**
   ```bash
   pnpm db:migrate
   pnpm db:seed
   ```

3. **Run development server:**
   ```bash
   pnpm dev
   ```
   Open `http://localhost:3000`.

## Seeded Fictional Demo Accounts
- **Super Admin:** `admin@demo.local` / `DemoAdmin123!`
- **Spice Garden Bistro (Owner):** `owner.restaurant@demo.local` / `DemoOwner123!`
- **Spice Garden Bistro (Agent):** `agent.restaurant@demo.local` / `DemoAgent123!`
- **BrightCare Dental (Owner):** `owner.clinic@demo.local` / `DemoOwner123!`
- **BrightCare Dental (Agent):** `agent.clinic@demo.local` / `DemoAgent123!`
- **Horizon Realty Demo (Owner):** `owner.realty@demo.local` / `DemoOwner123!`

## Verification Commands
- `pnpm typecheck` — TypeScript check
- `pnpm lint` — ESLint check
- `pnpm test` — Vitest unit tests (tenant isolation, knowledge ranking, workflow matching)
- `pnpm build` — Production build (`next build --webpack`)
