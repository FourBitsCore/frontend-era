<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Frontend ERP Agent Guide

## Project State

- This is an admin panel (back-office ERP UI), not a public-facing site. Screens are dense grids, forms, and status workflows.
- `PRD.md` in this repo is the contract for both frontend and backend. Read it before designing new screens.
- HR, attendance, leave, and payroll are out of scope (version 0.1).

## Frontend Stack (decided)

- Next.js with App Router (`app/` dir). Data-heavy admin pages are client components driven by React Query; use server components mainly for shells and static structure — do not bolt SSR onto interactive admin screens.
- shadcn/ui + Tailwind CSS. Add components by copying from shadcn/ui catalog; use its tokens/best practices, do not hand-roll a new design system.
- TanStack React Query for all server state: queries for list/detail reads, mutations for create/update/state-transition posts. Cache keys should include company scope (active-company switch must invalidate query caches).
- Hybrid SSR + React Query: initial data may come from server where easy, but all pagination, mutations, and invalidations go through React Query.
- Repo currently has no scaffolding yet. Stack conventions above apply when you set it up.

## Visual Design (premium, admin-adapted)

Apply `high-end-visual-design` skill aesthetic, but adapted for dense admin UI — never let marketing-page flourishes hurt data density or workflow speed.

- Fonts: premium only (e.g. Geist, Plus Jakarta Sans). Never Inter, Roboto, Arial, Open Sans, Helvetica.
- Icons: ultra-thin, precise lines (Phosphor Light / Remix Line). Never thick-stroked Lucide/FontAwesome defaults.
- Borders/shadows: hairline borders (`border-black/5` / `border-white/10`) and soft diffused shadows. Never generic 1px gray borders or harsh `shadow-md`-style dark shadows.
- Cards/containers: use the double-bezel pattern for prominent surfaces (outer shell + inner core with concentric radii); keep tables and data grids flat and dense.
- Motion: custom cubic-bezier transitions, never `linear`/`ease-in-out`. Animate only `transform` and `opacity`; never layout properties. Keep micro-interactions subtle (row hover, button press `active:scale-[0.98]`).
- No showboating: no hero sections, scroll-reveal-on-everything, magnetic buttons, or staggered nav reveals in admin screens. Reserve those for marketing/landing if any.
- `backdrop-blur` only on fixed/sticky surfaces (navbar, dialog overlays), never scrolling content.

## Backend API

- API lives in sibling repo `../backend-erp` (NestJS + TypeScript + PostgreSQL + Prisma). Frontend consumes it; do not reimplement business rules client-side.
- Run backend for local dev: `docker compose up` (Postgres 16 + Redis 7 on `localhost:5432` / `6379`), then `npm run start:dev` (default port `3000`). Seed admin: username/email/password from `../backend-erp/.env`.
- API docs: `../backend-erp/API_DOCS.md`. Full endpoint reference, DTO shapes, state flows, permission mapping. Consult it before building any screen.

## API Conventions (assume these)

- Base URL: `http://localhost:3000/api/v1`. Prefix all routes with `/api/v1`.
- Auth: `Authorization: Bearer <accessToken>`. Login at `/auth/login`, refresh at `/auth/refresh`. Access token expires ~15m; refresh ~7d. `/auth/login` and `/auth/me` return a `companies[]` list with `isDefault` — that is the source for the active-company selector.
- Company scoping: every company-scoped request sends `X-Company-Id: <uuid>` header. `X-Company-Id` alone drives server-side company context (`/auth/me` `activeCompany` reflects it). Switching company = change the header, no dedicated endpoint. `/auth/me` is `@SkipCompany` (works without header).
- Response envelope: `{ success, data, message }` on success; `{ success: false, error: { code, message, details } }` on error. Unwrap `data` in the API client layer.
- Pagination: `page`, `limit` (max 100), `sort` (`field:asc|desc`). Paginated responses return `{ data, meta: { page, limit, total, totalPages } }`.
- Money and quantity are JSON numeric strings (`"5999000.00"`), never JS floats. Format for display; send back as strings.
- Posting/payment/void endpoints accept static `Idempotency-Key` header to prevent duplicate postings.
- Server computes invoice/order totals. Never treat client totals as authoritative.
- Roles: `ADMIN`, `MANAGER`, `SALES`, `PURCHASING`, `WAREHOUSE`, `ACCOUNTING`, `PRODUCTION`. Hide actions the user lacks permission for (`*_approve`, `*_post`, `*_void`, etc.).

## Domain Constraints (affect UI)

- Documents follow server-enforced state transitions (`draft → confirmed → ...`, `draft → cancelled`). Only actions valid for the current state should be offered; status updates happen via dedicated endpoints (`POST /sales-orders/:id/confirm`, etc.), not generic PATCH.
- Posted/completed financial and stock records are immutable client-side too — never allow edit/delete of posted invoices, journals, or stock transactions; void/reversal only.
- All transactional data is company-scoped; cross-company references are invalid. Selectors (customer, supplier, product, warehouse) should only show active records of the active company.
- Inventory shows available/reserved/total. Respect negative-stock prevention when editing quantities.

## Backend Contract Changes

- API surface in `../backend-erp` may lag this repo's `PRD.md`. Treat the running backend (and its API docs / `erp_schema.sql`) as source of truth for what is actually implemented; the PRD is the target scope.