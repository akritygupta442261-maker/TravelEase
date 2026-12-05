# TravelEase — Premium 3D MERN Travel Platform

TravelEase is a full-stack luxury travel platform built on the MERN stack (`MongoDB`, `Express`, `React`, `Node.js`) featuring an interactive `Three.js` / `React Three Fiber` 3D hero globe, light/dark theme switcher, INR (`₹`) pricing, dedicated Traveler & Admin authentication portals, Razorpay Test Mode / Demo Mode checkout, and an operations Admin Console.

## Quickstart

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env

# Terminal 1 (Backend API - http://localhost:5000)
cd server
npm run dev

# Terminal 2 (Frontend App - http://localhost:5173)
cd client
npm run dev
```

## Seed Data & Accounts

Run `npm run seed` inside `server/` (with `MONGODB_URI` configured in `server/.env`):
- **Traveler:** `elena@travelease.demo` / `TravelEase123!`
- **Admin:** `admin@travelease.demo` / `AdminEase123!`
- **Admin Registration Access Code:** `TRAVELEASE-ADMIN-2026` (`ADMIN_REGISTRATION_KEY` in `server/.env`)
- **Demo Coupons:** `TRAVELEASE10` (10% off), `LUXURY15000` (`₹15,000` off), `WINTER15` (15% off)

## REST API Endpoints (`/api/v1`)

- `POST /auth/register`, `POST /auth/login`, `POST /auth/admin/register`, `POST /auth/admin/login`, `GET /auth/me`, `PATCH /auth/me`, `PATCH /auth/password`, `POST /auth/forgot-password`
- `GET /destinations`, `GET /destinations/:slug`, `GET /packages`, `GET /packages/:slug`
- `GET /wishlist`, `POST /wishlist/toggle`, `DELETE /wishlist/:itemType/:itemId`
- `POST /bookings`, `GET /bookings/my`, `GET /bookings/:code`, `PATCH /bookings/:id/cancel`
- `POST /payments/create-order`, `POST /payments/verify`
- `GET /reviews`, `GET /reviews/my`, `POST /reviews`, `PATCH /reviews/:id`, `DELETE /reviews/:id`
- `POST /coupons/validate`, `POST /newsletter/subscribe`
- `GET /admin/overview`, `/admin/destinations`, `/admin/packages`, `/admin/bookings`, `/admin/users`, `/admin/reviews`, `/admin/coupons`
