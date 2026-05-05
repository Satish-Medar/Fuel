const db = require("../config/db");

// GET live location for a delivery
exports.getTracking = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT d.delivery_id, d.order_id, d.status, d.latitude, d.longitude,
              d.fuel_loaded_litres, d.fuel_delivered_litres, d.fuel_loss,
              d.scheduled_at, d.delivered_at,
              dp.full_name AS delivery_person, dp.phone, dp.vehicle_no
       FROM deliveries d
       LEFT JOIN delivery_persons dp ON dp.person_id = d.person_id
       WHERE d.order_id = ?`,
      [req.params.order_id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: "No delivery found for this order" });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH update GPS coordinates
exports.updateLocation = async (req, res) => {
  const { latitude, longitude } = req.body;
  try {
    await db.query(
      "UPDATE deliveries SET latitude = ?, longitude = ? WHERE order_id = ?",
      [latitude, longitude, req.params.order_id]
    );
    res.json({ success: true, message: "Location updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET all deliveries with status history (admin real-time view)
exports.getAllTracking = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT d.delivery_id, d.order_id, d.status, d.latitude, d.longitude,
             d.fuel_loaded_litres, d.fuel_delivered_litres, d.fuel_loss,
             d.scheduled_at, d.delivered_at,
             c.full_name AS customer_name, c.phone AS customer_phone,
             dp.full_name AS delivery_person, dp.vehicle_no
      FROM deliveries d
      JOIN orders o ON o.order_id = d.order_id
      JOIN customers c ON c.customer_id = o.customer_id
      LEFT JOIN delivery_persons dp ON dp.person_id = d.person_id
      ORDER BY d.delivery_id DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};