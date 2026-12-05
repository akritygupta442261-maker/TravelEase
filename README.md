# 🌍 TravelEase — Premium 3D MERN Travel Platform

\<p align="center">
&#x20; \<b>Explore the World. Discover Experiences. Travel Beyond Limits.\</b>
\</p>

\<p align="center">   A modern, full-stack travel and tourism platform built with the MERN stack, featuring immersive 3D visuals, smart destination discovery, travel packages and seamless booking experiences. \</p>

\<p align="center">   \<img src="client/public/images/travelease-logo.png" alt="TravelEase Logo" width="180"/> \</p>

---

## ✨ Overview

**TravelEase** is a full-stack luxury travel platform designed to make travel planning easier, smarter and more engaging.

It combines a modern React interface with a Node.js and Express backend, MongoDB database integration, interactive 3D experiences and dedicated Traveler and Admin portals.

The platform provides destination exploration, package discovery, wishlist management, booking functionality, payment integration and administrative operations through a centralized dashboard.

## 🚀 Key Features

### 🌎 Interactive Travel Experience

- Immersive 3D hero globe using Three.js and React Three Fiber.
- Modern and responsive user interface.
- Light and Dark theme switcher.
- Interactive animations and visual effects.

### 🧭 Destination & Package Discovery

- Explore travel destinations.
- Search and filter destinations.
- Browse travel packages.
- View detailed destination and package information.
- INR (₹) pricing support.

### 👤 Traveler Portal

- User registration and login.
- JWT-based authentication.
- Personal user dashboard.
- Wishlist management.
- Booking and checkout functionality.
- Reviews and ratings.

### 💳 Booking & Payments

- Booking management.
- Razorpay Test Mode / Demo Mode checkout.
- Coupon validation.
- Payment order creation and verification.

### 🛡️ Admin Console

- Dedicated Admin authentication portal.
- Admin dashboard and overview.
- Destination management.
- Package management.
- Booking management.
- User management.
- Reviews and coupon management.

## 🛠️ Technology Stack

| Category            | Technologies                |
| ------------------- | --------------------------- |
| Frontend            | React.js, Vite              |
| Styling             | Tailwind CSS                |
| Animations          | Framer Motion               |
| 3D Graphics         | Three.js, React Three Fiber |
| Backend             | Node.js, Express.js         |
| Database            | MongoDB, Mongoose           |
| Authentication      | JWT                         |
| API Communication   | Axios, REST APIs            |
| Payment Integration | Razorpay                    |
| Version Control     | Git, GitHub                 |

## 📸 Application Screenshots

Add actual screenshots of your running TravelEase website in this section.

Suggested screenshots:

- Homepage with 3D globe.
- Explore Destinations page.
- Destination Details page.
- Packages page.
- Traveler Dashboard.
- Admin Dashboard.
- Booking and Checkout page.

Example:

```markdown
![TravelEase Homepage](screenshots/homepage.png)
![Explore Destinations](screenshots/explore.png)
![Traveler Dashboard](screenshots/dashboard.png)
![Admin Dashboard](screenshots/admin.png)
```

Create a `screenshots` folder in the project root and place your screenshots inside it.

## 📁 Project Structure

```text
TravelEase/
│
├── client/
│   ├── public/
│   │   └── images/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── data/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── styles/
│   │   └── utils/
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── tests/
│   │   ├── utils/
│   │   └── validators/
│   └── package.json
│
├── .gitignore
└── README.md
```

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- MongoDB Atlas account or MongoDB database
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/akritygupta442261-maker/TravelEase.git
```

```bash
cd TravelEase
```

### 2. Configure Environment Variables

Create environment files using the provided examples:

**Backend:**

```powershell
Copy-Item server\.env.example server\.env
```

**Frontend:**

```powershell
Copy-Item client\.env.example client\.env
```

Configure the required environment variables in both files using your own credentials.

Never upload actual `.env` files, database credentials, JWT secrets or payment secrets to GitHub.

### 3. Install Backend Dependencies

```bash
cd server
npm install
```

### 4. Install Frontend Dependencies

Open another terminal:

```bash
cd client
npm install
```

### 5. Start the Backend Server

From the `server` directory:

```bash
npm run dev
```

Backend API:

`http://localhost:5000`

### 6. Start the Frontend Application

From the `client` directory:

```bash
npm run dev
```

Frontend application:

`http://localhost:5173`

## 🌱 Seed Data & Demo Accounts

To populate the database with demo data, run the following command inside the `server` directory:

```bash
npm run seed
```

Make sure `MONGODB_URI` is configured in `server/.env`.

### Demo Credentials

| Account  | Email                   | Password         |
| -------- | ----------------------- | ---------------- |
| Traveler | `elena@travelease.demo` | `TravelEase123!` |
| Admin    | `admin@travelease.demo` | `AdminEase123!`  |

**Admin Registration Access Code:**

`TRAVELEASE-ADMIN-2026`

Configured through `ADMIN_REGISTRATION_KEY` in `server/.env`.

### Demo Coupons

| Coupon         | Discount    |
| -------------- | ----------- |
| `TRAVELEASE10` | 10% OFF     |
| `LUXURY15000`  | ₹15,000 OFF |
| `WINTER15`     | 15% OFF     |

*Demo credentials, access codes and coupons are intended for academic demonstration only. Use secure credentials for production.*

## 🔗 REST API Endpoints

Base URL: `/api/v1`

### Authentication

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/admin/register`
- `POST /auth/admin/login`
- `GET /auth/me`
- `PATCH /auth/me`
- `PATCH /auth/password`
- `POST /auth/forgot-password`

### Destinations & Packages

- `GET /destinations`
- `GET /destinations/:slug`
- `GET /packages`
- `GET /packages/:slug`

### Wishlist

- `GET /wishlist`
- `POST /wishlist/toggle`
- `DELETE /wishlist/:itemType/:itemId`

### Bookings

- `POST /bookings`
- `GET /bookings/my`
- `GET /bookings/:code`
- `PATCH /bookings/:id/cancel`

### Payments

- `POST /payments/create-order`
- `POST /payments/verify`

### Reviews

- `GET /reviews`
- `GET /reviews/my`
- `POST /reviews`
- `PATCH /reviews/:id`
- `DELETE /reviews/:id`

### Coupons & Newsletter

- `POST /coupons/validate`
- `POST /newsletter/subscribe`

### Admin Operations

- `GET /admin/overview`
- `/admin/destinations`
- `/admin/packages`
- `/admin/bookings`
- `/admin/users`
- `/admin/reviews`
- `/admin/coupons`

## 🔒 Security

- Environment variables are excluded using `.gitignore`.
- JWT-based authentication.
- Dedicated Traveler and Admin authentication.
- Backend request validation.
- Protected routes for authorized operations.

## 🎯 Project Objectives

- Build a complete MERN stack web application.
- Implement REST API development and database integration.
- Understand authentication and authorization.
- Integrate payment gateway testing.
- Develop interactive and responsive user interfaces.
- Explore 3D web experiences using Three.js.

## 👩‍💻 Developer

**Akrity Gupta**

MCA Student | MERN Stack Developer

GitHub: [akritygupta442261-maker](https://github.com/akritygupta442261-maker)

## ⭐ Support

If you find this project interesting, consider giving the repository a star!

---

\<p align="center">
&#x20; \<b>TravelEase — Explore More. Experience More. Travel Better. 🌍\</b>
\</p>











<!-- # TravelEase — Premium 3D MERN Travel Platform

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
- `GET /admin/overview`, `/admin/destinations`, `/admin/packages`, `/admin/bookings`, `/admin/users`, `/admin/reviews`, `/admin/coupons` -->


