const db = require("../config/db");

// GET all deliveries
exports.getAllDeliveries = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT d.*, o.status AS order_status, c.full_name AS customer_name,
             dp.full_name AS delivery_person, dp.phone AS dp_phone, dp.vehicle_no
      FROM deliveries d
      JOIN orders o   ON o.order_id   = d.order_id
      JOIN customers c ON c.customer_id = o.customer_id
      LEFT JOIN delivery_persons dp ON dp.person_id = d.person_id
      ORDER BY d.delivery_id DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET delivery by order ID
exports.getDeliveryByOrder = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT d.*, dp.full_name AS delivery_person, dp.phone, dp.vehicle_no
       FROM deliveries d
       LEFT JOIN delivery_persons dp ON dp.person_id = d.person_id
       WHERE d.order_id = ?`,
      [req.params.order_id]
    );
    res.json({ success: true, data: rows[0] || null });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST assign delivery
exports.assignDelivery = async (req, res) => {
  const { order_id, person_id, scheduled_at, fuel_loaded_litres } = req.body;
  if (!order_id) return res.status(400).json({ success: false, message: "order_id is required" });
  try {
    const [result] = await db.query(
      "INSERT INTO deliveries (order_id, person_id, scheduled_at, fuel_loaded_litres, status) VALUES (?, ?, ?, ?, 'assigned')",
      [order_id, person_id || null, scheduled_at || null, fuel_loaded_litres || null]
    );
    await db.query("UPDATE orders SET status = 'confirmed' WHERE order_id = ?", [order_id]);
    // Log status history
    await db.query("INSERT INTO delivery_status_history (delivery_id, status, note) VALUES (?, 'assigned', 'Delivery assigned')", [result.insertId]);
    res.status(201).json({ success: true, delivery_id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH update delivery status
exports.updateDeliveryStatus = async (req, res) => {
  const { status, fuel_delivered_litres, latitude, longitude, note } = req.body;
  const { id } = req.params;
  try {
    let sql = "UPDATE deliveries SET status = ?";
    const params = [status];
    if (status === "en_route") {
      await db.query("UPDATE orders o JOIN deliveries d ON d.order_id = o.order_id SET o.status = 'in_transit' WHERE d.delivery_id = ?", [id]);
    }
    if (status === "delivered") {
      sql += ", delivered_at = NOW(), fuel_delivered_litres = ?";
      params.push(fuel_delivered_litres || null);
      await db.query("UPDATE orders o JOIN deliveries d ON d.order_id = o.order_id SET o.status = 'delivered' WHERE d.delivery_id = ?", [id]);
    }
    if (latitude)  { sql += ", latitude = ?";  params.push(latitude); }
    if (longitude) { sql += ", longitude = ?"; params.push(longitude); }
    sql += " WHERE delivery_id = ?";
    params.push(id);
    await db.query(sql, params);
    await db.query("INSERT INTO delivery_status_history (delivery_id, status, note) VALUES (?, ?, ?)", [id, status, note || null]);
    res.json({ success: true, message: "Delivery status updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET delivery persons
exports.getDeliveryPersons = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM delivery_persons ORDER BY is_available DESC");
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET status history for a delivery
exports.getStatusHistory = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM delivery_status_history WHERE delivery_id = ? ORDER BY changed_at ASC",
      [req.params.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};