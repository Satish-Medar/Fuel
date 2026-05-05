-- ============================================================
-- Fuel Delivery Management System — Database Schema
-- ============================================================
CREATE DATABASE IF NOT EXISTS fuel_delivery;
USE fuel_delivery;

-- ------------------------------------------------------------
-- Fuel Types
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fuel_types (
  fuel_type_id   INT AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(50)    NOT NULL UNIQUE,
  price_per_unit DECIMAL(10,2)  NOT NULL,
  unit           VARCHAR(20)    NOT NULL DEFAULT 'litre',
  description    TEXT,
  created_at     TIMESTAMP      DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Customers
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
  customer_id  INT AUTO_INCREMENT PRIMARY KEY,
  full_name    VARCHAR(100) NOT NULL,
  email        VARCHAR(100) NOT NULL UNIQUE,
  phone        VARCHAR(20),
  password     VARCHAR(255) NOT NULL,
  created_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Customer Addresses
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customer_addresses (
  address_id   INT AUTO_INCREMENT PRIMARY KEY,
  customer_id  INT          NOT NULL,
  label        VARCHAR(50)  DEFAULT 'Home',
  street       VARCHAR(255) NOT NULL,
  city         VARCHAR(100) NOT NULL,
  state        VARCHAR(100),
  zip_code     VARCHAR(20),
  is_default   TINYINT(1)   DEFAULT 0,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
-- Payment Methods
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payment_methods (
  method_id    INT AUTO_INCREMENT PRIMARY KEY,
  method_name  VARCHAR(50) NOT NULL UNIQUE
);

-- ------------------------------------------------------------
-- Payment Gateways
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payment_gateways (
  gateway_id   INT AUTO_INCREMENT PRIMARY KEY,
  gateway_name VARCHAR(50) NOT NULL UNIQUE,
  is_active    TINYINT(1)  DEFAULT 1
);

-- ------------------------------------------------------------
-- Orders
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  order_id        INT AUTO_INCREMENT PRIMARY KEY,
  customer_id     INT            NOT NULL,
  address_id      INT,
  status          ENUM('pending','confirmed','in_transit','delivered','cancelled')
                  NOT NULL DEFAULT 'pending',
  total_amount    DECIMAL(10,2)  NOT NULL DEFAULT 0,
  notes           TEXT,
  created_at      TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
  FOREIGN KEY (address_id)  REFERENCES customer_addresses(address_id)
);

-- ------------------------------------------------------------
-- Order Items
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_items (
  item_id        INT AUTO_INCREMENT PRIMARY KEY,
  order_id       INT            NOT NULL,
  fuel_type_id   INT            NOT NULL,
  quantity        DECIMAL(10,2)  NOT NULL,
  unit_price      DECIMAL(10,2)  NOT NULL,
  subtotal        DECIMAL(10,2)  NOT NULL,
  FOREIGN KEY (order_id)     REFERENCES orders(order_id)     ON DELETE CASCADE,
  FOREIGN KEY (fuel_type_id) REFERENCES fuel_types(fuel_type_id)
);

-- ------------------------------------------------------------
-- Delivery Persons
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS delivery_persons (
  person_id    INT AUTO_INCREMENT PRIMARY KEY,
  full_name    VARCHAR(100) NOT NULL,
  phone        VARCHAR(20),
  vehicle_no   VARCHAR(30),
  is_available TINYINT(1)   DEFAULT 1,
  created_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Deliveries
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS deliveries (
  delivery_id        INT AUTO_INCREMENT PRIMARY KEY,
  order_id           INT  NOT NULL UNIQUE,
  person_id          INT,
  scheduled_at       DATETIME,
  delivered_at       DATETIME,
  fuel_loaded_litres DECIMAL(10,2),
  fuel_delivered_litres DECIMAL(10,2),
  fuel_loss          DECIMAL(10,2) GENERATED ALWAYS AS
                       (fuel_loaded_litres - fuel_delivered_litres) STORED,
  latitude           DECIMAL(10,7),
  longitude          DECIMAL(10,7),
  status             ENUM('assigned','en_route','delivered','failed')
                     NOT NULL DEFAULT 'assigned',
  FOREIGN KEY (order_id)   REFERENCES orders(order_id),
  FOREIGN KEY (person_id)  REFERENCES delivery_persons(person_id)
);

-- ------------------------------------------------------------
-- Delivery Status History
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS delivery_status_history (
  history_id   INT AUTO_INCREMENT PRIMARY KEY,
  delivery_id  INT          NOT NULL,
  status       VARCHAR(50)  NOT NULL,
  note         TEXT,
  changed_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (delivery_id) REFERENCES deliveries(delivery_id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
-- Payments
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  payment_id      INT AUTO_INCREMENT PRIMARY KEY,
  order_id        INT            NOT NULL,
  method_id       INT,
  gateway_id      INT,
  amount          DECIMAL(10,2)  NOT NULL,
  status          ENUM('pending','completed','failed','refunded')
                  NOT NULL DEFAULT 'pending',
  transaction_ref VARCHAR(100),
  paid_at         TIMESTAMP,
  FOREIGN KEY (order_id)   REFERENCES orders(order_id),
  FOREIGN KEY (method_id)  REFERENCES payment_methods(method_id),
  FOREIGN KEY (gateway_id) REFERENCES payment_gateways(gateway_id)
);

-- ------------------------------------------------------------
-- Cancellations
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cancellations (
  cancel_id    INT AUTO_INCREMENT PRIMARY KEY,
  order_id     INT          NOT NULL UNIQUE,
  reason       TEXT,
  cancelled_by ENUM('customer','admin') DEFAULT 'customer',
  cancelled_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(order_id)
);

-- ============================================================
-- Seed Data
-- ============================================================
INSERT IGNORE INTO fuel_types (name, price_per_unit, unit, description) VALUES
  ('Petrol',         105.00, 'litre', 'Regular unleaded petrol'),
  ('Diesel',          92.00, 'litre', 'High-speed diesel'),
  ('Premium Petrol', 115.00, 'litre', 'High-octane premium petrol'),
  ('CNG',             75.00, 'kg',    'Compressed Natural Gas');

INSERT IGNORE INTO payment_methods (method_name) VALUES
  ('Cash'), ('Credit Card'), ('Debit Card'), ('UPI'), ('Net Banking');

INSERT IGNORE INTO payment_gateways (gateway_name) VALUES
  ('Razorpay'), ('Stripe'), ('PayPal');

INSERT IGNORE INTO delivery_persons (full_name, phone, vehicle_no) VALUES
  ('Ravi Kumar',  '9876543210', 'MH12AB1234'),
  ('Suresh Yadav','9876543211', 'MH12CD5678'),
  ('Amit Singh',  '9876543212', 'MH12EF9012');

-- Demo customer (password: password123 — use bcrypt in production)
INSERT IGNORE INTO customers (full_name, email, phone, password) VALUES
  ('Demo User', 'demo@fueldrop.com', '9000000001', 'password123');