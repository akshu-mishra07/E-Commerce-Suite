# ShopEase E-Commerce Platform

## Overview

Full-stack e-commerce academic project built as a pnpm monorepo with TypeScript.

## Tech Stack

- **Monorepo**: pnpm workspaces
- **Frontend**: React 19 + Vite + TailwindCSS v4 + shadcn/ui + Wouter routing
- **Backend**: Node.js + Express 5 + JWT auth + bcryptjs
- **Database**: PostgreSQL + Drizzle ORM
- **Payments**: Razorpay (with graceful demo-mode fallback)
- **API Layer**: OpenAPI spec → Orval codegen → React Query hooks
- **Validation**: Zod (server & client)
- **Build**: esbuild (API), Vite (frontend)

## Workspace Structure

```
artifacts/api-server/   — Express REST API (port 8080)
artifacts/ecommerce/    — React/Vite frontend
lib/api-client-react/   — Generated React Query hooks (from openapi.yaml)
lib/api-spec/           — OpenAPI spec (openapi.yaml)
lib/api-zod/            — Generated Zod schemas (from openapi.yaml)
lib/db/                 — Drizzle ORM schema + database client
```

## Features

- **Authentication**: JWT tokens stored in localStorage, register/login with bcrypt
- **Product Catalog**: Browse, search, filter by category/price, pagination
- **Shopping Cart**: Add/remove items, update quantities, clear cart
- **Checkout**: Shipping address form + Razorpay or Cash on Delivery payment
- **Orders**: Order history, order detail, status tracking
- **Admin Dashboard**: Revenue/orders/users stats, top products chart, sales by category pie chart
- **Admin CRUD**: Products, Categories, Orders (status update), Users management

## Database Schema

Tables: `users`, `categories`, `products`, `orders`, `order_items`, `cart_items`

## Seed Data

Run to populate the database with sample data:
```bash
cd artifacts/api-server
./node_modules/.bin/esbuild src/seed.mts --bundle --platform=node --format=cjs --outfile=dist/seed.cjs
node dist/seed.cjs
```

**Credentials after seeding:**
- Admin: `admin@shopease.com` / `admin123`
- User: `user@shopease.com` / `user123`

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection string (provisioned by Replit)
- `SESSION_SECRET` — JWT secret key
- `PORT` — server port (set by Replit)
- `RAZORPAY_KEY_ID` — Razorpay key (optional; falls back to demo mode)
- `RAZORPAY_KEY_SECRET` — Razorpay secret (optional)

## Key Commands

```bash
pnpm --filter @workspace/api-spec run codegen   # Regenerate API hooks from OpenAPI spec
pnpm --filter @workspace/db run push            # Push DB schema changes
pnpm --filter @workspace/api-server run dev     # Run API server
pnpm --filter @workspace/ecommerce run dev      # Run frontend
```

## Auth Flow

- JWT stored as `ecommerce_token` in localStorage
- User data stored as `ecommerce_user` in localStorage
- `custom-fetch.ts` automatically injects `Authorization: Bearer <token>` on all API calls
- Admin role required for `/api/admin/*` routes and `/admin` frontend routes

## Payment Flow (Razorpay)

1. User places order → backend creates DB order record
2. Frontend calls `POST /api/payments/create-order` → gets Razorpay order ID
3. Razorpay checkout opens in browser
4. On payment success → `POST /api/payments/verify` validates signature → marks order as paid
5. Cart is cleared on successful payment
6. If no Razorpay keys: demo mode returns `demo_key` and simulates payment
