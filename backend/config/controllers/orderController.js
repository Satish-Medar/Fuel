const db = require("../config/db");

// GET all orders (with customer info)
exports.getAllOrders = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT o.*, c.full_name, c.email
      FROM orders o
      JOIN customers c ON c.customer_id = o.customer_id
      ORDER BY o.created_at DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET orders for a specific customer
exports.getOrdersByCustomer = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC",
      [req.params.customer_id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET single order with items
exports.getOrderById = async (req, res) => {
  try {
    const [order] = await db.query("SELECT * FROM orders WHERE order_id = ?", [req.params.id]);
    if (!order.length) return res.status(404).json({ success: false, message: "Order not found" });
    const [items] = await db.query(
      `SELECT oi.*, ft.name AS fuel_name, ft.unit
       FROM order_items oi
       JOIN fuel_types ft ON ft.fuel_type_id = oi.fuel_type_id
       WHERE oi.order_id = ?`,
      [req.params.id]
    );
    res.json({ success: true, data: { ...order[0], items } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST create order
exports.createOrder = async (req, res) => {
  const { customer_id, address_id, items, notes } = req.body;
  if (!customer_id || !items || !items.length)
    return res.status(400).json({ success: false, message: "customer_id and items are required" });
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    let total = 0;
    const enrichedItems = [];
    for (const item of items) {
      const [[ft]] = await conn.query("SELECT price_per_unit FROM fuel_types WHERE fuel_type_id = ?", [item.fuel_type_id]);
      if (!ft) throw new Error(`Fuel type ${item.fuel_type_id} not found`);
      const subtotal = ft.price_per_unit * item.quantity;
      total += subtotal;
      enrichedItems.push({ ...item, unit_price: ft.price_per_unit, subtotal });
    }
    const [orderResult] = await conn.query(
      "INSERT INTO orders (customer_id, address_id, total_amount, notes) VALUES (?, ?, ?, ?)",
      [customer_id, address_id || null, total, notes || null]
    );
    const order_id = orderResult.insertId;
    for (const item of enrichedItems) {
      await conn.query(
        "INSERT INTO order_items (order_id, fuel_type_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)",
        [order_id, item.fuel_type_id, item.quantity, item.unit_price, item.subtotal]
      );
    }
    await conn.commit();
    res.status(201).json({ success: true, order_id, total_amount: total });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// PATCH update order status
exports.updateOrderStatus = async (req, res) => {
  const { status } = req.body;
  try {
    await db.query("UPDATE orders SET status = ? WHERE order_id = ?", [status, req.params.id]);
    res.json({ success: true, message: "Order status updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET dashboard summary stats
exports.getSummaryStats = async (req, res) => {
  try {
    const [[{ total_orders }]] = await db.query("SELECT COUNT(*) AS total_orders FROM orders");
    const [[{ total_revenue }]] = await db.query("SELECT COALESCE(SUM(total_amount),0) AS total_revenue FROM orders WHERE status != 'cancelled'");
    const [[{ pending_orders }]] = await db.query("SELECT COUNT(*) AS pending_orders FROM orders WHERE status = 'pending'");
    const [[{ delivered_orders }]] = await db.query("SELECT COUNT(*) AS delivered_orders FROM orders WHERE status = 'delivered'");
    const [[{ total_customers }]] = await db.query("SELECT COUNT(*) AS total_customers FROM customers");
    res.json({ success: true, data: { total_orders, total_revenue, pending_orders, delivered_orders, total_customers } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};