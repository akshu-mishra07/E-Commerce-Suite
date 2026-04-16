# ShopEase E-Commerce Platform

## Overview

Full-stack large-scale e-commerce academic project built as a pnpm monorepo with TypeScript.

## Tech Stack

- **Monorepo**: pnpm workspaces
- **Frontend**: React 19 + Vite + TailwindCSS v4 + shadcn/ui + Wouter routing
- **Backend**: Node.js + Express 5 + JWT auth + bcryptjs
- **Database**: PostgreSQL + Drizzle ORM
- **Payments**: Razorpay (with graceful demo-mode fallback)
- **API Layer**: OpenAPI spec → Orval codegen → React Query hooks + custom `api.ts` utility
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

### Customer Features
- **Authentication**: JWT register/login, profile management, password change
- **Product Catalog**: Browse, search with autocomplete, filter by category/price
- **Product Detail**: Images, specs, star ratings, discount badge, reviews & ratings
- **Shopping Cart**: Add/remove/update, quantity controls
- **Wishlist**: Save products, view wishlist page, one-click add-to-cart
- **Price Compare**: Side-by-side comparison of up to 4 products
- **Checkout**: Shipping address, coupon code input, Razorpay or Cash on Delivery
- **Orders**: History, detail, status tracking
- **Returns/Refunds**: Submit return requests, view status
- **Notifications**: Bell icon in navbar, mark read, auto-refresh every 30s
- **Flash Deals**: Dedicated /deals page with on-sale products and active coupon codes

### Admin Features
- **Dashboard**: Revenue/orders/users stats, **revenue time-series area chart** (7d/14d/30d/90d), top products bar chart, sales by category pie chart, recent orders
- **Orders Management**: View all orders with tracking column, filter by status/search, quick status update, **Manage** button per order
- **Order Detail** (`/admin/orders/:id`): Full order view with customer info, items, payment details; **Tracking & Shipping tab** — set tracking number, carrier, estimated delivery; add tracking events with status/location/description; live timeline preview
- **Coupons Management**: Create/activate/deactivate/delete coupons (percent or fixed discount)
- **Returns Management**: Review and update return request statuses with admin notes
- **Reviews Management** (`/admin/reviews`): List all reviews with star ratings, product/user info; verify reviews; delete reviews; filter by rating, search
- **Products CRUD**: Add/edit/delete products with images, pricing, categories
- **Categories CRUD**: Manage product categories
- **Users Management**: View and manage user accounts

## Database Schema

Tables: `users`, `categories`, `products`, `orders`, `order_items`, `cart_items`, `reviews`, `wishlists`, `wishlist_items`, `coupons`, `coupon_uses`, `notifications`, `returns`

**Orders table tracking fields**: `tracking_number`, `tracking_carrier`, `estimated_delivery` (timestamp), `tracking_events` (JSONB array of `{timestamp, status, location, description}`)

## API Utility

Custom `artifacts/ecommerce/src/lib/api.ts` provides typed `api.get/post/patch/delete` helpers that:
- Auto-prepend `/api` prefix
- Inject JWT auth token from localStorage
- Throw typed errors with `.data` for toast display

New endpoints (not in OpenAPI spec / orval):
- `GET /api/reviews/product/:id` — product reviews
- `POST /api/reviews` — submit review
- `GET /api/wishlist`, `POST /api/wishlist/items`, `DELETE /api/wishlist/items/:id`
- `GET /api/coupons` — active coupons (public)
- `GET /api/admin/coupons` — all coupons (admin only)
- `POST /api/coupons`, `PATCH /api/coupons/:id`, `DELETE /api/coupons/:id` (admin)
- `POST /api/coupons/validate` — validate coupon + compute discount
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- `GET /api/returns/my`, `POST /api/returns` — user returns
- `GET /api/returns`, `PATCH /api/returns/:id` — admin returns
- `GET /api/search/autocomplete?q=` — search suggestions
- `GET /api/compare?ids=` — compare products by IDs
- `GET /api/dashboard/revenue-timeseries?days=` — time-series revenue data

## Seed Data

```bash
# Initial seed (products, categories, users, orders)
cd artifacts/api-server
./node_modules/.bin/esbuild src/seed.mts --bundle --platform=node --format=cjs --outfile=dist/seed.cjs && node dist/seed.cjs

# Extra seed (coupons + reviews)
./node_modules/.bin/esbuild src/seed-extras.mts --bundle --platform=node --format=cjs --external:pg-native --outfile=dist/seed-extras.cjs && node dist/seed-extras.cjs
```

**Credentials:**
- Admin: `admin@shopease.com` / `admin123`
- User: `user@shopease.com` / `user123`

**Seeded coupons:** WELCOME10 (10% off), SAVE200 (₹200 fixed), FLASH50 (50% flash), FREE100 (₹100 off)

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection string (provisioned by Replit)
- `SESSION_SECRET` — JWT secret key
- `PORT` — server port (set by Replit)
- `RAZORPAY_KEY_ID` — Razorpay key (optional; falls back to demo mode)
- `RAZORPAY_KEY_SECRET` — Razorpay secret (optional)

## Auth Flow

- JWT stored as `ecommerce_token` in localStorage
- User data stored as `ecommerce_user` in localStorage
- `custom-fetch.ts` automatically injects `Authorization: Bearer <token>` on orval-generated hooks
- `api.ts` also injects token for custom endpoint calls
- Admin role required for `/api/admin/*` routes and `/admin` frontend routes

## Payment Flow (Razorpay)

1. User places order → backend creates DB order record
2. Frontend calls `POST /api/payments/create-order` → gets Razorpay order ID
3. Razorpay checkout opens in browser
4. On payment success → `POST /api/payments/verify` validates signature → marks order as paid
5. Cart is cleared, notifications fired (order placed + order confirmed)
6. If no Razorpay keys: demo mode returns `demo_key` and simulates payment

## Key Commands

```bash
pnpm --filter @workspace/api-spec run codegen   # Regenerate API hooks from OpenAPI spec
pnpm --filter @workspace/db run push            # Push DB schema changes
pnpm --filter @workspace/api-server run dev     # Run API server
pnpm --filter @workspace/ecommerce run dev      # Run frontend
```
