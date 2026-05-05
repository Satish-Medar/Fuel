const db = require("../config/db");

// GET all fuel types
exports.getAllFuelTypes = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM fuel_types ORDER BY name");
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET single fuel type
exports.getFuelTypeById = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM fuel_types WHERE fuel_type_id = ?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: "Fuel type not found" });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST create fuel type
exports.createFuelType = async (req, res) => {
  const { name, price_per_unit, unit, description } = req.body;
  if (!name || !price_per_unit)
    return res.status(400).json({ success: false, message: "name and price_per_unit are required" });
  try {
    const [result] = await db.query(
      "INSERT INTO fuel_types (name, price_per_unit, unit, description) VALUES (?, ?, ?, ?)",
      [name, price_per_unit, unit || "litre", description || null]
    );
    res.status(201).json({ success: true, fuel_type_id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT update fuel type price
exports.updateFuelType = async (req, res) => {
  const { price_per_unit, description } = req.body;
  try {
    await db.query(
      "UPDATE fuel_types SET price_per_unit = ?, description = ? WHERE fuel_type_id = ?",
      [price_per_unit, description, req.params.id]
    );
    res.json({ success: true, message: "Fuel type updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE fuel type
exports.deleteFuelType = async (req, res) => {
  try {
    await db.query("DELETE FROM fuel_types WHERE fuel_type_id = ?", [req.params.id]);
    res.json({ success: true, message: "Fuel type deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};