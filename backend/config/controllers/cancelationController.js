const db = require("../config/db");

// POST cancel an order
exports.cancelOrder = async (req, res) => {
  const { order_id, reason, cancelled_by } = req.body;
  if (!order_id) return res.status(400).json({ success: false, message: "order_id is required" });
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    // Check current status
    const [[order]] = await conn.query("SELECT status FROM orders WHERE order_id = ?", [order_id]);
    if (!order) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    if (["delivered", "cancelled"].includes(order.status)) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: `Cannot cancel an order with status: ${order.status}` });
    }
    await conn.query("UPDATE orders SET status = 'cancelled' WHERE order_id = ?", [order_id]);
    await conn.query(
      "INSERT INTO cancellations (order_id, reason, cancelled_by) VALUES (?, ?, ?)",
      [order_id, reason || null, cancelled_by || "customer"]
    );
    await conn.commit();
    res.json({ success: true, message: "Order cancelled successfully" });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// GET all cancellations
exports.getAllCancellations = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT cn.*, o.total_amount, c.full_name AS customer_name
      FROM cancellations cn
      JOIN orders o    ON o.order_id    = cn.order_id
      JOIN customers c ON c.customer_id = o.customer_id
      ORDER BY cn.cancelled_at DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};