const db = require("../config/db");

// GET all customers
exports.getAllCustomers = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT customer_id, full_name, email, phone, created_at FROM customers");
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET single customer by ID
exports.getCustomerById = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT customer_id, full_name, email, phone, created_at FROM customers WHERE customer_id = ?",
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: "Customer not found" });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST create customer
exports.createCustomer = async (req, res) => {
  const { full_name, email, phone, password } = req.body;
  if (!full_name || !email || !password)
    return res.status(400).json({ success: false, message: "full_name, email, and password are required" });
  try {
    const [result] = await db.query(
      "INSERT INTO customers (full_name, email, phone, password) VALUES (?, ?, ?, ?)",
      [full_name, email, phone, password]
    );
    res.status(201).json({ success: true, customer_id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT update customer
exports.updateCustomer = async (req, res) => {
  const { full_name, phone } = req.body;
  try {
    await db.query(
      "UPDATE customers SET full_name = ?, phone = ? WHERE customer_id = ?",
      [full_name, phone, req.params.id]
    );
    res.json({ success: true, message: "Customer updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE customer
exports.deleteCustomer = async (req, res) => {
  try {
    await db.query("DELETE FROM customers WHERE customer_id = ?", [req.params.id]);
    res.json({ success: true, message: "Customer deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST login (simple — not JWT, for demo)
exports.loginCustomer = async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await db.query(
      "SELECT customer_id, full_name, email FROM customers WHERE email = ? AND password = ?",
      [email, password]
    );
    if (!rows.length) return res.status(401).json({ success: false, message: "Invalid credentials" });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};