const db = require("../config/db");

// GET all payments
exports.getAllPayments = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT p.*, o.total_amount AS order_total, c.full_name AS customer_name,
             pm.method_name, pg.gateway_name
      FROM payments p
      JOIN orders o ON o.order_id = p.order_id
      JOIN customers c ON c.customer_id = o.customer_id
      LEFT JOIN payment_methods pm ON pm.method_id = p.method_id
      LEFT JOIN payment_gateways pg ON pg.gateway_id = p.gateway_id
      ORDER BY p.payment_id DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET payment by order ID
exports.getPaymentByOrder = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM payments WHERE order_id = ?", [req.params.order_id]);
    res.json({ success: true, data: rows[0] || null });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST create payment
exports.createPayment = async (req, res) => {
  const { order_id, method_id, gateway_id, amount, transaction_ref } = req.body;
  if (!order_id || !amount)
    return res.status(400).json({ success: false, message: "order_id and amount are required" });
  try {
    const [result] = await db.query(
      "INSERT INTO payments (order_id, method_id, gateway_id, amount, transaction_ref, status, paid_at) VALUES (?, ?, ?, ?, ?, 'completed', NOW())",
      [order_id, method_id || null, gateway_id || null, amount, transaction_ref || null]
    );
    // Mark order as confirmed after payment
    await db.query("UPDATE orders SET status = 'confirmed' WHERE order_id = ?", [order_id]);
    res.status(201).json({ success: true, payment_id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET payment methods list
exports.getPaymentMethods = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM payment_methods");
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};