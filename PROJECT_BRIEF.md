# FuelDrop Project Brief

## Title

FuelDrop: Emergency and Scheduled Fuel Delivery Dispatch System

## Problem Statement

Fuel availability is critical for roadside emergencies, commercial fleets,
generators, construction sites, farms, and housing societies. Manual phone-based
fuel delivery handling can lead to wrong addresses, unverified quantities,
unclear payment status, duplicate dispatches, and poor visibility once the
delivery person leaves.

FuelDrop provides a digital dispatch workflow that makes the process traceable
from request creation to payment, assignment, and delivery tracking.

## Objectives

- Provide authenticated access for operators and customers.
- Maintain a validated fuel catalog with real pricing units.
- Capture complete fuel request details including address, contact number,
  priority, quantity, and delivery window.
- Calculate request totals server-side to avoid client-side tampering.
- Record payments with due-amount validation.
- Assign only available delivery persons and avoid duplicate active dispatches.
- Track delivery status and location.
- Present a clean command center suitable for operations monitoring.

## Main Modules

- Authentication and customer registry
- Fuel catalog management
- Fuel request management
- Payment ledger
- Dispatch assignment
- Live tracking
- Operational dashboard

## Business Rules Added

- Customer email must be valid and unique.
- Phone number must be a valid 10 digit Indian mobile number.
- Password must be at least 6 characters.
- Fuel price must be positive.
- Fuel unit must be litre or kg.
- Fuel request requires delivery address and contact number.
- Fuel quantity must be between 1 and 5000 units.
- Duplicate fuel lines in the same request are rejected.
- Payment cannot exceed the remaining order amount.
- Cancelled orders cannot be paid.
- A request cannot have two active deliveries.
- Delivery person availability is updated after assignment/completion.
- Delivery status follows controlled transitions.

## Technology Stack

- Frontend: React, Vite, CSS
- Backend: Node.js, Express.js
- Database: MongoDB with Mongoose
- Authentication: JWT and bcrypt password hashing

## Future Scope

- Map integration for route optimization
- Role-based admin/customer dashboards
- Delivery person mobile view
- Invoice PDF generation
- OTP-based delivery confirmation
- Inventory tank capacity management
- Safety compliance checklist before dispatch
