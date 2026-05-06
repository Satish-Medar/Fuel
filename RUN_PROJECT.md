# FuelDrop MERN Setup

FuelDrop is an emergency and scheduled fuel delivery dispatch system built with
MongoDB, Express, React, and Node.js.

## Project Idea

The application solves a practical city-service problem: customers may need fuel
at a roadside location, worksite, society, farm, generator site, or commercial
fleet yard. FuelDrop gives an operator one command center to validate the fuel
request, check pricing, record payment, assign available delivery staff, and
track delivery progress.

## Requirements

- Node.js 18 or newer
- MongoDB running locally at `mongodb://localhost:27017`, or a MongoDB Atlas URI

## First Run

From the project root:

```powershell
npm run install:all
npm run build
npm start
```

Open:

```text
http://localhost:5000
```

If port 5000 is busy, the backend tries ports 5001 through 5005.

## Environment

Create `backend/.env` when you want custom settings:

```text
MONGODB_URI=mongodb://localhost:27017/fuel_delivery
PORT=5000
JWT_SECRET=change-this-secret
```

## Development

Run the backend:

```powershell
npm run dev:backend
```

Run the React dev server in another terminal:

```powershell
npm run dev:frontend
```

React dev server:

```text
http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:5000`.

## Validated Workflows

- Register/login with JWT authentication
- Create verified customers
- Manage fuel catalog with positive price and allowed units
- Create fuel requests with address, contact number, priority, fuel quantity,
  and calculated total
- Record payments without allowing overpayment
- Assign delivery only to available delivery staff
- Prevent duplicate active delivery assignment for the same request
- Track assigned deliveries

## Seed Data

When the database is empty, the backend automatically creates:

- Petrol, Diesel, and Premium Petrol fuel options
- UPI, Card, and Cash on Delivery payment methods
- Manual payment gateway
- Two delivery persons with vehicle numbers
