const { FuelType } = require("../models");
const { cleanText, fail } = require("../../utils/validators");

const allowedUnits = ["litre", "kg"];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET all fuel types
exports.getAllFuelTypes = async (req, res) => {
  try {
    const rows = await FuelType.find().sort({ name: 1 });
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET single fuel type
exports.getFuelTypeById = async (req, res) => {
  try {
    const fuelType = await FuelType.findById(req.params.id);
    if (!fuelType)
      return res
        .status(404)
        .json({ success: false, message: "Fuel type not found" });
    res.json({ success: true, data: fuelType });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST create fuel type
exports.createFuelType = async (req, res) => {
  const name = cleanText(req.body.name);
  const price_per_unit = Number(req.body.price_per_unit);
  const unit = cleanText(req.body.unit || "litre").toLowerCase();
  const description = cleanText(req.body.description);

  if (name.length < 2) return fail(res, "Fuel name must be at least 2 characters.");
  if (!Number.isFinite(price_per_unit) || price_per_unit <= 0) {
    return fail(res, "Fuel price must be a positive number.");
  }
  if (!allowedUnits.includes(unit)) return fail(res, "Fuel unit must be litre or kg.");

  try {
    const existing = await FuelType.findOne({
      name: new RegExp(`^${escapeRegex(name)}$`, "i"),
    });
    if (existing) return fail(res, "This fuel type already exists.", 409);

    const fuelType = await FuelType.create({
      name,
      price_per_unit,
      unit: unit || "litre",
      description: description || null,
    });
    res
      .status(201)
      .json({ success: true, fuel_type_id: fuelType._id.toString() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT update fuel type price
exports.updateFuelType = async (req, res) => {
  const price_per_unit = Number(req.body.price_per_unit);
  const description = cleanText(req.body.description);
  if (!Number.isFinite(price_per_unit) || price_per_unit <= 0) {
    return fail(res, "Fuel price must be a positive number.");
  }

  try {
    const fuelType = await FuelType.findByIdAndUpdate(
      req.params.id,
      { price_per_unit, description },
      { new: true },
    );
    if (!fuelType)
      return res
        .status(404)
        .json({ success: false, message: "Fuel type not found" });
    res.json({ success: true, message: "Fuel type updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE fuel type
exports.deleteFuelType = async (req, res) => {
  try {
    const fuelType = await FuelType.findByIdAndDelete(req.params.id);
    if (!fuelType)
      return res
        .status(404)
        .json({ success: false, message: "Fuel type not found" });
    res.json({ success: true, message: "Fuel type deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
