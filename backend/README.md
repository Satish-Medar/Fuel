# FuelDrop Backend

Express + MongoDB API for the FuelDrop emergency and scheduled fuel delivery
dispatch system.

## Run

```powershell
npm install
npm start
```

The API defaults to:

```text
http://localhost:5000/api
```

## Environment

Copy `.env.example` to `.env` and edit as needed:

```text
MONGODB_URI=mongodb://localhost:27017/fuel_delivery
PORT=5000
JWT_SECRET=change-this-secret
```

## Backend Responsibilities

- JWT authentication and bcrypt password hashing
- Customer validation
- Fuel catalog validation
- Server-side fuel total calculation
- Payment due validation
- Delivery assignment rules
- Delivery status tracking
- MongoDB seed data for first-time use

## Important Routes

```text
POST /api/customers/auth/register
POST /api/customers/auth/login
GET  /api/orders
POST /api/orders
GET  /api/orders/stats
GET  /api/fuel
POST /api/fuel
GET  /api/payments
POST /api/payments
GET  /api/delivery
POST /api/delivery
GET  /api/tracking/:order_id
```

## Notes

- The server serves `../frontend/dist` when the React client has been built.
- If the React build is missing, it falls back to legacy static files in
  `backend/public`.
- Empty databases are seeded with fuel types, payment methods, one gateway, and
  delivery persons.
